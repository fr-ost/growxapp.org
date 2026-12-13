/**
 * Shared by the comparison data (alternatives.ts) and the comparison table component. Kept apart from the big content
 * file so client components can import it without bundling every comparison page.
 */

/** Table text for a fact the other product's own site does not confirm. Shown muted; never a guess. */
export const notListed = (domain: string) => `Not listed on ${domain}`;

/** True for a cell made with notListed(). */
export const isNotListed = (text: string) => text.startsWith("Not listed on ");
