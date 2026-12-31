import { IntentLink } from "@/components/ui/intent-link";
import type { UseCase } from "@/content/use-cases";

/** Cards that link to use-case pages (/use-cases/<slug>). Used on feature pages and on the blog posts a use case cites. */
export function UseCaseLinks({ cases }: { cases: readonly Pick<UseCase, "slug" | "nav" | "blurb">[] }) {
  return (
    <ul className="mt-6 grid gap-4 md:grid-cols-3">
      {cases.map((u) => (
        <li key={u.slug}>
          <IntentLink href={`/use-cases/${u.slug}`} className="tool-card">
            <span className="font-bold">{u.nav}</span>
            <span className="mt-1 text-[0.9375rem] text-text-2">{u.blurb}</span>
          </IntentLink>
        </li>
      ))}
    </ul>
  );
}
