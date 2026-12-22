/**
 * Where Google requires consent before advertising and analytics cookies (its EU user consent policy): the EEA, the UK
 * and Switzerland, plus the EU territories that have a country code of their own. ISO 3166-1 codes.
 */
export const CONSENT_REGIONS: readonly string[] = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL",
  "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
  "AX", "GF", "GP", "MF", "MQ", "RE", "YT",
];

/** An unknown country counts as one that needs consent. */
export const consentRequiredIn = (country: string | null | undefined): boolean => !/^[A-Z]{2}$/.test(country ?? "") || CONSENT_REGIONS.includes(country!);

/** The visitor's choice: a1m0 = advertising yes, measurement (analytics) no. Kept for 6 months. */
export const CONSENT_COOKIE = "gx_consent";
export const CONSENT_DAYS = 182;
