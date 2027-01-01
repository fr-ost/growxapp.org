/**
 * Shared by the comparison data (alternatives.ts) and the comparison table component. Kept apart from the big content
 * file so client components can import it without bundling every comparison page.
 */

/** Table text for a fact the other product's own site does not confirm. Shown muted; never a guess. */
export const notListed = (domain: string) => `Not listed on ${domain}`;

/** True for a cell made with notListed(). */
export const isNotListed = (text: string) => text.startsWith("Not listed on ");

/** "1 January 2027": how the copy writes the day we read a fact on another product's site. */
export const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
