/** A cover as PostCover needs it, made on the server by postCover() in cover-art.ts. */
export interface PostCoverData {
  src: string;
  /** The scene's background colour, shown while the file loads. */
  bg: string;
  alt: string;
}

/**
 * A post's cover illustration: one small SVG file that fills the frame at any shape. Loaded lazily, so a page listing
 * many posts stays light; `eager` is for a cover at the top of its page, which the browser should fetch right away.
 * With a fine pointer, hovering the parent `.group` zooms the picture a little.
 */
export function PostCover({ cover, className = "aspect-[16/7]", eager = false }: { cover: PostCoverData; className?: string; eager?: boolean }) {
  return (
    <div data-decor="" className={`relative overflow-clip ${className}`} style={{ background: cover.bg }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- static SVG illustration; next/image adds nothing here */}
      <img
        src={cover.src}
        alt={cover.alt}
        width={320}
        height={320}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        className="absolute inset-0 size-full fx:transition-[scale] fx:duration-[var(--dur-3)] fx:ease-glide fx:group-hover:scale-[1.04]"
      />
    </div>
  );
}
