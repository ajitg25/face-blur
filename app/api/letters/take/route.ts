import { areLettersEnabled } from "@/lib/chat/flag";
import { getLettersAdmin, rateLimited } from "@/lib/chat/letters-server";

const noStore = { "Cache-Control": "private, no-store" };
const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Open the oldest waiting letter. It's deleted in the same step, so each
 * letter is read by exactly one person. `exclude` skips your own letters.
 */
export async function POST(request: Request) {
  if (!areLettersEnabled()) return new Response(null, { status: 404 });
  const db = getLettersAdmin();
  if (!db) {
    return Response.json({ error: "letters aren't set up yet." }, { status: 503, headers: noStore });
  }
  if (rateLimited(request, "letter-take", 5_000)) {
    return Response.json({ error: "slow down a sec." }, { status: 429, headers: noStore });
  }

  let exclude: string[] = [];
  try {
    const input = (await request.json()) as { exclude?: unknown };
    if (Array.isArray(input.exclude)) {
      exclude = input.exclude
        .filter((x): x is string => typeof x === "string" && UUID.test(x))
        .slice(0, 50);
    }
  } catch {
    // No body is fine.
  }

  const { data, error } = await db.rpc("maskit_take_letter", { p_exclude: exclude });
  if (error) {
    return Response.json({ error: "couldn't open the mailbox." }, { status: 500, headers: noStore });
  }
  const row = Array.isArray(data) ? data[0] : null;
  return Response.json(
    {
      letter: row
        ? { body: row.body, country: row.country, createdAt: row.created_at }
        : null,
    },
    { headers: noStore }
  );
}
