import { IntentLink } from "@/components/ui/intent-link";
import { IconArrowRight, IconChevronDown } from "@/components/icons";
import { RichText } from "@/components/rich-text";

/**
 * Native <details>/<summary> accordion (works without JS). Colour changes are instant; the only
 * motion is the chevron turn, a short body fade-in and the left accent rule (scale only), all
 * behind the motion guard.
 */
export function Faq({ items }: { items: readonly { q: string; a: string; more?: { href: string; label: string } }[] }) {
  return (
    <div className="faq-list">
      {items.map((f) => (
        <details
          key={f.q}
          className="group faq-item"
        >
          <summary className="faq-q">
            <h3 className="font-sans text-base font-semibold tracking-normal">{f.q}</h3>
            <span aria-hidden="true" className="faq-icon">
              <IconChevronDown size={18} className="faq-chevron" />
            </span>
          </summary>
          <div className="faq-body px-5 pb-5 text-text-2 sm:px-6">
            <p className="max-w-[66ch] leading-relaxed [text-wrap:pretty]"><RichText text={f.a} /></p>
            {f.more ? (
              <IntentLink href={f.more.href} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent-ink hover:underline">
                {f.more.label} <IconArrowRight size={15} className="nudge" />
              </IntentLink>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
