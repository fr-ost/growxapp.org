import { RichText } from "@/components/rich-text";
import type { ComparisonRow } from "@/content/alternatives";
import { isNotListed } from "@/content/compare-shared";

/**
 * A side-by-side table: the other tool (or doing it by hand) and GrowX. "Check their site" cells are muted, never guessed.
 * On a phone each row becomes a small block (label, then the two answers, each named), so the GrowX column is never
 * off-screen.
 */
export function ComparisonTable({
  name,
  rows,
  caption,
  firstColumn = "Feature",
}: {
  name: string;
  rows: readonly ComparisonRow[];
  caption: string;
  /** Header of the row-label column. */
  firstColumn?: string;
}) {
  return (
    <div className="overflow-clip rounded-3xl border border-hairline-strong">
      <table className="vs-table vs-stack">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[24%]">
              {firstColumn}
            </th>
            <th scope="col" className="w-[35%]">
              {name}
            </th>
            <th scope="col">GrowX</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td className={isNotListed(r.them) ? "text-muted" : undefined}>
                <span className="font-semibold text-text md:hidden">{name}: </span>
                {r.them}
              </td>
              <td>
                <span className="font-semibold text-accent-ink md:hidden">GrowX: </span>
                <RichText text={r.growx} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
