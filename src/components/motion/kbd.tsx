import type { ReactNode } from "react";

/** A keyboard key. */
export function Kbd({ children, tone = "light" }: { children: ReactNode; tone?: "light" | "ink" }) {
  return <kbd className={`kbd ${tone === "ink" ? "border-white/25 bg-white/10 text-white" : "border-hairline-strong bg-white text-text"}`}>{children}</kbd>;
}
