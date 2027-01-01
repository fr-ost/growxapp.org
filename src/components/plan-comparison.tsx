"use client";

import { IconCheck } from "@/components/icons";
import { TierBadge } from "@/components/tier-badge";
import type { Feature } from "@/config/features";

export type PlanComparisonGroup = { id: string; title: string; features: Feature[] };

/**
 * Free vs Premium, feature by feature, on /pricing. A client component with plain-data props (like FeaturesHubView): the
 * HTML is the same, but the inline hydration data carries each feature's text once instead of a second copy of the table.
 */
export function PlanComparison({ groups }: { groups: PlanComparisonGroup[] }) {
  return (
    <table className="vs-table mt-10 rounded-3xl border border-hairline-strong">
      <caption className="sr-only">Free and Premium feature comparison</caption>
      <thead className="max-sm:sr-only lg:sticky lg:top-16 lg:z-10">
        <tr>
          <th scope="col" className="rounded-tl-3xl bg-white">Feature</th>
          <th scope="col" className="hidden w-32 bg-white text-center sm:table-cell">Free</th>
          <th scope="col" className="hidden w-32 rounded-tr-3xl text-center sm:table-cell">Premium</th>
        </tr>
      </thead>
      {groups.map((g) => (
        <tbody key={g.id} className="last:[&>tr:last-child>*:first-child]:rounded-bl-3xl last:[&>tr:last-child>*:last-child]:rounded-br-3xl">
          <tr>
            <th colSpan={3} scope="colgroup" className="border-t border-hairline-strong pb-3 pt-9 text-xl">
              {g.title}
            </th>
          </tr>
          {g.features.map((f) => (
            <tr key={f.id}>
              <th scope="row">
                <span className="flex flex-wrap items-center gap-2">
                  {f.title} <span className="sm:hidden"><TierBadge tier={f.tier} /></span>
                </span>
                <span className="mt-1 block max-w-[72ch] text-sm font-normal leading-relaxed text-text-2">{f.description}</span>
              </th>
              <td className="hidden text-center sm:table-cell">
                {f.tier === "free" ? (
                  <>
                    <IconCheck size={20} className="mx-auto text-text-2" />
                    <span className="sr-only">Included</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden="true" className="text-muted">-</span>
                    <span className="sr-only">Not included</span>
                  </>
                )}
              </td>
              <td className="hidden text-center sm:table-cell">
                <IconCheck size={20} className="mx-auto text-accent" />
                <span className="sr-only">Included</span>
              </td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}
