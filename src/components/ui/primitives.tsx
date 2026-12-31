import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { IconAlert, IconCheck, IconInfo, IconX } from "@/components/icons";

export function Container({ className = "", ...props }: ComponentProps<"div">) {
  // A caller-supplied max-w-* replaces the default width (both classes would otherwise fight on CSS order).
  const width = /(^|\s)max-w-/.test(className) ? "" : "max-w-6xl";
  return <div className={`wrap-x ${width} ${className}`} {...props} />;
}

/** An element's usual content height in px on a phone, a tablet and a desktop. About right is enough. */
export type FarHeight = [phone: number, tablet: number, desktop: number];

/**
 * For an element far down a long page, together with the class `cv-auto`: the browser skips it until it comes near, and
 * these heights stand in for it. Never on something visible on arrival, or whose shadows reach outside its own box.
 */
export const farHeight = ([phone, tablet, desktop]: FarHeight) =>
  ({ "--far": `${phone}px`, "--far-md": `${tablet}px`, "--far-lg": `${desktop}px` }) as CSSProperties;

/** A full-width page section. `far` skips it until the reader comes near (see farHeight). */
export function Section({ className = "", far, ...props }: Omit<ComponentProps<"section">, "style"> & { far?: FarHeight }) {
  return <section className={`sec ${far ? "cv-auto " : ""}${className}`} style={far && farHeight(far)} {...props} />;
}

type BadgeTone = "neutral" | "accent" | "ok" | "warn" | "solid";
const tones: Record<BadgeTone, string> = {
  neutral: "bg-surface-2 text-text-2 ring-1 ring-border",
  accent: "bg-accent-soft text-accent-ink ring-1 ring-accent/15",
  ok: "bg-ok-soft text-ok ring-1 ring-ok/15",
  warn: "bg-warn-soft text-warn ring-1 ring-warn/15",
  solid: "bg-accent text-white",
};
export function Badge({ tone = "neutral", children, className = "" }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}

/**
 * One short line above a page's headline, only where it says something the headline does not: what kind of page this is,
 * what it costs, which version it is about.
 */
export function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="mb-3 text-[0.9375rem] font-semibold text-accent-ink">{children}</p>;
}

/** Section intro: a heading and, if it needs one, a short paragraph. */
export function SectionHeading({
  title,
  children,
  center = false,
  as: Tag = "h2",
  className = "",
}: {
  title: ReactNode;
  children?: ReactNode;
  center?: boolean;
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <div className={`max-w-2xl ${center ? "mx-auto text-center" : ""} ${className}`}>
      <Tag className="text-section font-extrabold">{title}</Tag>
      {children ? <p className="mt-4 text-lg leading-relaxed text-text-2">{children}</p> : null}
    </div>
  );
}

/**
 * The first part of an inner page: the headline on white, with the running track along the bottom edge (.track-edge in
 * globals.css). Nothing fades or slides in, so the headline is there with the first paint.
 * With `aside`: two columns on a computer (text left, aside right); smaller screens leave the aside out.
 */
export function PageHero({
  eyebrow,
  title,
  children,
  actions,
  aside,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  aside?: ReactNode;
}) {
  const text = (
    <div className="max-w-3xl">
      {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
      <h1 className="text-page font-extrabold">{title}</h1>
      {children ? <div className="mt-5 max-w-2xl text-lg leading-relaxed text-text-2">{children}</div> : null}
      {actions ? <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">{actions}</div> : null}
    </div>
  );
  return (
    <section className="track-edge">
      <Container className="py-12 sm:py-20">
        {aside ? (
          <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
            {text}
            <div className="hidden lg:block">{aside}</div>
          </div>
        ) : (
          text
        )}
      </Container>
    </section>
  );
}

type NoticeTone = "info" | "success" | "error" | "warn";
const noticeTones: Record<NoticeTone, string> = {
  info: "border-border bg-surface-2 text-text-2",
  success: "border-ok/25 bg-ok-soft text-ok",
  error: "border-danger/25 bg-danger-soft text-danger",
  warn: "border-warn/25 bg-warn-soft text-warn",
};
const noticeIcons = { info: IconInfo, success: IconCheck, error: IconX, warn: IconAlert };

export function Notice({ tone = "info", title, children }: { tone?: NoticeTone; title?: string; children: ReactNode }) {
  const Icon = noticeIcons[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`animate-fade-in flex gap-3 rounded-xl border px-4 py-3 text-sm ${noticeTones[tone]}`}>
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className={title ? "mt-0.5 opacity-90" : ""}>{children}</div>
      </div>
    </div>
  );
}
