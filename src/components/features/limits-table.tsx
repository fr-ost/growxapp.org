import type { FeaturePage } from "@/content/feature-types";

/** Free vs Premium for one feature, with the real limits. "-" means not included. On a phone each row is a small block. */
export function LimitsTable({ name, rows }: { name: string; rows: FeaturePage["limits"] }) {
  const cell = (v: string) =>
    v === "-" ? (
      <>
        <span aria-hidden="true" className="text-muted max-md:hidden">
          -
        </span>
        <span className="md:sr-only">Not included</span>
      </>
    ) : (
      v
    );
  return (
    <div className="overflow-clip rounded-3xl border border-hairline-strong">
      <table className="vs-table vs-stack">
        <caption className="sr-only">{name}: Free and Premium limits</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[34%]">
              {name}
            </th>
            <th scope="col" className="w-[30%]">
              Free
            </th>
            <th scope="col">Premium</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>
                <span className="font-semibold text-text md:hidden">Free: </span>
                {cell(r.free)}
              </td>
              <td>
                <span className="font-semibold text-accent-ink md:hidden">Premium: </span>
                {cell(r.premium)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
