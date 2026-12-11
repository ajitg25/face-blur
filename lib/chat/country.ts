/** Two capital letters, as sent by Vercel (ISO 3166-1 alpha-2). */
export function isCountryCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z]{2}$/.test(value);
}

/** "IN" -> 🇮🇳 (regional indicator symbols). */
export function countryFlag(code: string): string {
  return String.fromCodePoint(
    ...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)
  );
}

let names: Intl.DisplayNames | null = null;

/** "IN" -> "India", falling back to the code itself. */
export function countryName(code: string): string {
  try {
    names ??= new Intl.DisplayNames(["en"], { type: "region" });
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}
