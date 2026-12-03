/**
 * The giant footer wordmark: the logo pack's white wordmark file (never typed text), faded into the ink background.
 * Decorative; never a heading. The footer must be overflow-clip.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`wordmark ${className}`} aria-hidden="true" data-decor="">
      {/* eslint-disable-next-line @next/next/no-img-element -- a decorative SVG file shown as is */}
      <img src="/brand/growx-wordmark-white.svg" alt="" width={335} height={77} loading="lazy" decoding="async" />
    </div>
  );
}
