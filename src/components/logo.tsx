import Link from "next/link";

/**
 * The horizontal GrowX lockup from the logo pack (public/brand). The pack's rules: use the files as drawn, no stretching,
 * rotating, recoloring, outlines, shadows or glows; "onlight" on light backgrounds, "ondark" on dark ones; clear space of
 * half the icon's height around it; at least 100px wide on screens.
 */
export function Logo({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link href="/" className={`inline-flex items-center ${className}`} aria-label="GrowX home">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small drawing: nothing to make smaller, no code needed */}
      <img
        src={tone === "light" ? "/brand/growx-logo-horizontal-ondark.svg" : "/brand/growx-logo-horizontal-onlight.svg"}
        alt="GrowX"
        // 473 x 125 artwork (logo pack v1.1) shown 32px tall: 121px wide, above the pack's 100px minimum.
        width={121}
        height={32}
        // The light one stands in the footer: nobody needs it before they get there.
        loading={tone === "light" ? "lazy" : undefined}
        className="h-8 w-auto"
      />
    </Link>
  );
}
