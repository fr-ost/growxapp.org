/** Two-letter country codes (ISO 3166-1 alpha-2) as names and flags, for the admin console. Safe in any runtime. */

const CODE = /^[A-Z]{2}$/;

let names: Intl.DisplayNames | null | undefined;
const displayNames = () => {
  if (names === undefined) {
    try {
      names = new Intl.DisplayNames(["en"], { type: "region" });
    } catch {
      names = null;
    }
  }
  return names;
};

/** "BD" → "Bangladesh". Unknown but well-formed codes come back as the code itself; anything else is null. */
export function countryName(code: string | null | undefined): string | null {
  if (!code || !CODE.test(code)) return null;
  try {
    return displayNames()?.of(code) ?? code;
  } catch {
    return code;
  }
}

/** "BD" → the flag emoji (regional indicator pair); "" for anything that is not a two-letter code. */
export function countryFlag(code: string | null | undefined): string {
  if (!code || !CODE.test(code)) return "";
  return String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
