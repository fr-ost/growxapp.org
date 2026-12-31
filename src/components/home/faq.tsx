import { IntentLink } from "@/components/ui/intent-link";
import { IconChevronDown } from "@/components/icons";
import { RichText } from "@/components/rich-text";

/** Native <details>/<summary> list (works without JS). What moves answers the click: the chevron turns, the answer slides in. */
export function Faq({ items }: { items: readonly { q: string; a: string; more?: { href: string; label: string } }[] }) {
  return (
    <div className="faq-list">
      {items.map((f) => (
        <details key={f.q}>
          <summary className="faq-q">
            <h3 className="font-sans text-[1.0625rem] font-semibold tracking-normal">{f.q}</h3>
            <span aria-hidden="true" className="faq-icon">
              <IconChevronDown size={18} className="faq-chevron" />
            </span>
          </summary>
          <div className="faq-body pb-6 pr-8 text-text-2">
            <p className="max-w-[66ch] leading-relaxed [text-wrap:pretty]"><RichText text={f.a} /></p>
            {f.more ? (
              <IntentLink href={f.more.href} className="text-link mt-3 inline-block text-[0.9375rem]">
                {f.more.label}
              </IntentLink>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
