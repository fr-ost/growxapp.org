"use client";

import { useState } from "react";
import { IconCheck, IconCopy } from "@/components/icons";

export { parseCount } from "@/lib/x-math";

/** Inputs never transition: colour and ring changes are instant. */
export const inputClass =
  "h-12 w-full rounded-xl border border-border-strong bg-white px-4 text-base font-semibold tabular-nums focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10";

/** Items that appear in place (template cards, thread posts) fade in once; the text inside never animates later. */
export const entryClass = "motion-ok:transition-[opacity] motion-ok:duration-200 motion-ok:starting:opacity-0";

/** Pill button base for copy actions: instant colours, press feedback only. */
export const copyButtonClass =
  "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border-strong bg-white font-semibold hover:border-accent hover:text-accent-ink active:scale-[.97] disabled:opacity-50 disabled:active:scale-100 motion-ok:transition-[scale] motion-ok:duration-[120ms] motion-ok:ease-glide";

/** IconCopy and IconCheck stacked in one cell, cross-fading by opacity + scale over 160ms. */
export function CopyGlyph({ copied, size = 14 }: { copied: boolean; size?: number }) {
  const layer = "[grid-area:1/1] motion-ok:transition-[opacity,scale] motion-ok:duration-[160ms] motion-ok:ease-glide";
  return (
    <span aria-hidden="true" className="inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <IconCopy size={size} className={`${layer} ${copied ? "scale-50 opacity-0" : ""}`} />
      <IconCheck size={size} className={`${layer} text-ok ${copied ? "" : "scale-50 opacity-0"}`} />
    </span>
  );
}

/** A labelled number field that accepts "1,200" and "1.2k". */
export function NumberField({ id, label, value, onChange, hint }: { id: string; label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
      <input id={id} inputMode="decimal" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} placeholder="0" className={`mt-1.5 ${inputClass}`} />
      {hint ? <p className="mt-1 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}

/** A result tile: the answer in the big type, on red for the one that matters most. Values never tween. */
export function Stat({ label, value, sub, tone = "default" }: { label: string; value: string; sub?: string; tone?: "default" | "accent" }) {
  const accent = tone === "accent";
  return (
    <div className={`rounded-2xl px-5 py-4 ${accent ? "bg-accent text-white" : "bg-tint"}`}>
      <p className={`text-sm font-semibold ${accent ? "" : "text-text-2"}`}>{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold">{value}</p>
      {sub ? <p className={`mt-0.5 text-sm ${accent ? "" : "text-text-2"}`}>{sub}</p> : null}
    </div>
  );
}

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      disabled={!value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          /* clipboard blocked */
        }
      }}
      className={`${copyButtonClass} px-3.5 py-1.5 text-sm`}
    >
      <CopyGlyph copied={copied} /> {copied ? "Copied" : label}
    </button>
  );
}

export const fmtPct = (v: number | null) => (v === null ? "-" : `${v < 10 ? v.toFixed(2) : v.toFixed(1)}%`);
export const fmtNum = (v: number) => v.toLocaleString("en");
