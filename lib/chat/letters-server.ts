import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only Supabase client for the letters table. Uses the secret key,
 * which must never reach the browser: only import this from route handlers.
 */
let client: SupabaseClient | null = null;

export function getLettersAdmin(): SupabaseClient | null {
  if (client) return client;
  const url =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.SUPABASE_SECRET_KEY || "";
  if (!url || !key) return null;
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** Best-effort per-IP rate limit (per server instance, resets on deploy). */
const hits = new Map<string, number>();

export function rateLimited(
  request: Request,
  bucket: string,
  minIntervalMs: number
): boolean {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const last = hits.get(key) ?? 0;
  if (now - last < minIntervalMs) return true;
  hits.set(key, now);
  if (hits.size > 5000) {
    for (const [k, t] of hits) if (now - t > 10 * 60_000) hits.delete(k);
  }
  return false;
}

export function countryFromRequest(request: Request): string | null {
  const raw = request.headers.get("x-vercel-ip-country")?.toUpperCase();
  return raw && /^[A-Z]{2}$/.test(raw) ? raw : null;
}
