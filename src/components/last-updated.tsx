import { lastModifiedFor } from "@/app/sitemap";
import { formatPostDate } from "@/components/blog/format-date";

/**
 * The visible "Last updated" line under a page hero. The date is the page's own last content change
 * (src/content/page-dates.json, the same date as the sitemap's lastmod and the page's dateModified).
 */
export function LastUpdated({ path, className = "mt-3 text-sm text-muted" }: { path: string; className?: string }) {
  const date = lastModifiedFor(path);
  if (!date) return null;
  return (
    <p className={className}>
      Last updated <time dateTime={date}>{formatPostDate(date)}</time>
    </p>
  );
}

/** dateModified for a page's WebPage JSON-LD, from the same date. */
export const dateModifiedFor = (path: string): { dateModified: string } | Record<string, never> => {
  const date = lastModifiedFor(path);
  return date ? { dateModified: date } : {};
};
