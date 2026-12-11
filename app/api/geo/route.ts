import { isCountryCode } from "@/lib/chat/country";

/**
 * Returns only the visitor's country code (e.g. "IN"), taken from the
 * header Vercel adds to every request. The IP address itself is never
 * returned or stored. Used by stranger chat for the optional flag.
 */
export function GET(request: Request) {
  const raw = request.headers.get("x-vercel-ip-country")?.toUpperCase();
  const country = raw && isCountryCode(raw) ? raw : null;
  return Response.json(
    { country },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
