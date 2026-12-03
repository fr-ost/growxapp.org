import Image from "next/image";
import Link from "next/link";

/**
 * The horizontal GrowX lockup from the logo pack (public/brand). The pack's rules: use the files as drawn (never type the
 * wordmark), no stretching, rotating, outlines, shadows or glows; "onlight" on light backgrounds, "ondark" on dark ones.
 */
export function Logo({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <Link href="/" className={`inline-flex items-center ${className}`} aria-label="GrowX home">
      <Image
        src={tone === "light" ? "/brand/growx-logo-horizontal-ondark.svg" : "/brand/growx-logo-horizontal-onlight.svg"}
        alt="GrowX"
        // 488.5 x 125 artwork shown 32px tall.
        width={125}
        height={32}
        // Above the fold but tiny: load it eagerly without a preload, so only the hero screenshot is preloaded (A8).
        loading="eager"
        className="h-8 w-auto"
      />
    </Link>
  );
}
