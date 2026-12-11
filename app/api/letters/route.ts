import { areLettersEnabled } from "@/lib/chat/flag";
import { letterProblem } from "@/lib/chat/letters";
import {
  countryFromRequest,
  getLettersAdmin,
  rateLimited,
} from "@/lib/chat/letters-server";

const noStore = { "Cache-Control": "private, no-store" };

/** How many letters have been left in total, for the "letters passed" counter. */
export async function GET() {
  if (!areLettersEnabled()) return new Response(null, { status: 404 });
  const db = getLettersAdmin();
  if (!db) return Response.json({ count: null }, { headers: noStore });
  const { count, error } = await db
    .from("maskit_letters")
    .select("id", { count: "exact", head: true });
  return Response.json(
    { count: error ? null : (count ?? 0) },
    // Shared by everyone, so let the CDN serve it for a minute.
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
  );
}

/** Leave a letter for the next stranger. */
export async function POST(request: Request) {
  if (!areLettersEnabled()) return new Response(null, { status: 404 });
  const db = getLettersAdmin();
  if (!db) {
    return Response.json({ error: "letters aren't set up yet." }, { status: 503, headers: noStore });
  }

  let input: { body?: unknown; showCountry?: unknown };
  try {
    input = await request.json();
  } catch {
    return Response.json({ error: "bad request." }, { status: 400, headers: noStore });
  }
  const body = typeof input.body === "string" ? input.body.trim() : "";
  const problem = letterProblem(body);
  if (problem) return Response.json({ error: problem }, { status: 400, headers: noStore });

  if (rateLimited(request, "letter-write", 60_000)) {
    return Response.json(
      { error: "one letter a minute. take a breath." },
      { status: 429, headers: noStore }
    );
  }

  const { data, error } = await db
    .from("maskit_letters")
    .insert({
      body,
      country: input.showCountry === true ? countryFromRequest(request) : null,
    })
    .select("id")
    .single();
  if (error || !data) {
    return Response.json({ error: "couldn't send it. try again." }, { status: 500, headers: noStore });
  }
  return Response.json({ id: data.id }, { headers: noStore });
}
