import { FeatureIcon } from "@/components/feature-icon";
import { IntentLink } from "@/components/ui/intent-link";
import type { FeatureIcon as IconName } from "@/content/feature-types";

/** A feature link: icon, name and one line about it (features page, "More from GrowX", related features). */
export function FeatureLinkCard({ href, icon, label, blurb, badge }: { href: string; icon: IconName; label: string; blurb: string; badge?: string }) {
  return (
    <IntentLink href={href} className="fcard">
      <span className="ftile">
        <FeatureIcon name={icon} size={19} />
      </span>
      <span className="min-w-0">
        <span className="font-bold">
          {label}
          {badge ? <span className="ml-1.5 rounded-full bg-accent px-2 py-0.5 text-xs text-white">{badge}</span> : null}
        </span>
        <span className="mt-0.5 block text-[0.9375rem] leading-snug text-text-2">{blurb}</span>
      </span>
    </IntentLink>
  );
}
