import { IntentLink } from "@/components/ui/intent-link";
import { Fragment, type ReactNode } from "react";

const TOKEN = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;

/** Tiny inline formatter for authored content: **bold**, `code`, [label](href). Readable on dark panels too (.on-ink). */
export function RichText({ text }: { text: string }) {
  const parts = text.split(TOKEN).filter(Boolean);
  return (
    <>
      {parts.map((part, i): ReactNode => {
        if (part.startsWith("**")) return <strong key={i} className="rt-b">{part.slice(2, -2)}</strong>;
        if (part.startsWith("`")) return <code key={i} className="rt-code">{part.slice(1, -1)}</code>;
        const m = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (m) {
          const [, label, href] = m;
          return href.startsWith("/") ? (
            <IntentLink key={i} href={href} className="text-link">{label}</IntentLink>
          ) : (
            <a key={i} href={href} className="text-link" target="_blank" rel="noopener noreferrer">{label}</a>
          );
        }
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}
