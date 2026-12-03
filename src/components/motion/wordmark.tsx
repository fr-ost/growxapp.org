/**
 * The giant footer wordmark: the logo pack's white wordmark file (never typed text), faded into the ink background.
 * Decorative, so it is a CSS background (globals.css, .wordmark__art), not an img: nothing for screen readers or image
 * search, and the footer's lockup already names GrowX. Never a heading. The footer must be overflow-clip.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`wordmark ${className}`} aria-hidden="true" data-decor="">
      <span className="wordmark__art" />
    </div>
  );
}
