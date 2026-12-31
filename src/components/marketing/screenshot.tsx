/** Every product picture and the size it was drawn for, in CSS px (the "-280" files hold twice as many pixels). */
export const PRODUCT_PICTURES: Record<string, readonly [width: number, height: number]> = {
  // GrowX 2.8.0
  "/screens/overview-280.webp": [1280, 800],
  "/screens/grow-280.webp": [898, 600],
  "/screens/studio-280.webp": [898, 622],
  "/screens/calendar-280.webp": [898, 594],
  "/screens/analytics-280.webp": [898, 600],
  "/screens/followers-280.webp": [898, 600],
  "/screens/cleanup-280.webp": [898, 626],
  "/screens/growth-280.webp": [984, 600],
  "/screens/tools-280.webp": [938, 293],
  // Older versions; these parts of GrowX still look the same
  "/screens/ai-writer-264.webp": [1280, 707],
  "/screens/ai-reply-264.webp": [1280, 560],
  "/screens/newdm-263.webp": [1280, 560],
  "/screens/followback-263.webp": [1280, 560],
  "/screens/audience-260.webp": [1280, 560],
  "/screens/bookmarks-260.webp": [1280, 560],
  "/screens/bulk-csv-260.webp": [1280, 560],
  "/screens/circle-260.webp": [1280, 560],
  "/screens/delete-260.webp": [1280, 560],
  "/screens/exports-260.webp": [1280, 560],
  "/screens/fcleanup-260.webp": [1280, 560],
  "/screens/giveaway-260.webp": [1280, 560],
  "/screens/listfollow-260.webp": [1280, 560],
  "/screens/monitor-260.webp": [1280, 560],
  "/screens/watcher-260.webp": [1280, 560],
  "/screens/xlists-260.webp": [1280, 560],
  "/screens/promo-260.webp": [1400, 560],
};

/** The widths the image service makes: images.deviceSizes in next.config.ts. */
const WIDTHS = [640, 828, 1080, 1280, 1920];
const made = (src: string, width: number) => `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

interface Props {
  src: string;
  alt: string;
  /** The first picture of a page: fetched at once. The others wait until the reader comes near. */
  priority?: boolean;
  sizes?: string;
  className?: string;
  /** The picture comes in from the right edge of the screen (.run-off) instead of standing in a frame of its own. */
  edge?: boolean;
}

/**
 * A product picture with demo data: the plain picture in a thin border, never cropped and never faded in. A replaced
 * picture needs a new file name (browsers keep /screens for a year). A plain <img> with the sizes of Next.js's image
 * service: the next/image component does the same with 6 KB of code in every visitor's browser.
 */
export function Screenshot({ src, alt, priority = false, sizes = "(min-width: 1024px) 640px, 100vw", className = "", edge = false }: Props) {
  const [width, height] = PRODUCT_PICTURES[src] ?? [1280, 560];
  return (
    // eslint-disable-next-line @next/next/no-img-element -- see above
    <img
      alt={alt}
      width={width}
      height={height}
      loading={priority ? undefined : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      sizes={sizes}
      srcSet={WIDTHS.map((w) => `${made(src, w)} ${w}w`).join(", ")}
      src={made(src, 1280)}
      className={`${edge ? "run-off" : "block h-auto w-full rounded-3xl border border-hairline-strong bg-surface-2"} ${className}`}
    />
  );
}
