/**
 * The plain text of authored inline markup (the syntax RichText renders: **bold**, `code`, [label](href)).
 * Used where markup cannot render, such as JSON-LD answers and search.
 */
export function plainText(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}
