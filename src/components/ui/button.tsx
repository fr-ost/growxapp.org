import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost" | "white" | "dark";
type Size = "sm" | "md" | "lg";

/**
 * Only translate/scale transition, so colour and shadow changes are instant (no transition-all).
 * Hover lifts 2px, press scales to .98, and the focus ring keeps the pill radius.
 * Magnetic pull (fine pointers only): add data-magnetic="6" (hero primary + CTA band primary only);
 * MotionRuntime writes a translate3d transform that composes with the translate/scale utilities.
 * Trailing arrow icons can take className="nudge" to slide 3px on hover.
 */
/** The class names; the styles live in globals.css (.btn and friends), so each button costs a few bytes per page. */
const base = "btn";
const variants: Record<Variant, string> = {
  primary: "btn-shine btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  white: "btn-shine btn-white",
  dark: "btn-dark",
};
const sizes: Record<Size, string> = { sm: "btn-sm", md: "btn-md", lg: "btn-lg" };

export function buttonClasses(variant: Variant = "primary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClasses(variant, size, className)} {...props} />;
}

export function LinkButton({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

/** External link styled as a button (opens in a new tab safely). */
export function ExternalButton({
  variant = "primary",
  size = "md",
  className = "",
  children,
  ...props
}: ComponentProps<"a"> & { variant?: Variant; size?: Size }) {
  return (
    <a target="_blank" rel="noopener noreferrer" className={buttonClasses(variant, size, className)} {...props}>
      {children}
    </a>
  );
}
