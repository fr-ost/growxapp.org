/**
 * Drawing kit for the blog cover art (server side: cover-art.tsx and cover-motifs.tsx). Covers sit in a 320x140 viewBox
 * over the red and ink mesh of .post-cover-bg: white shapes, pink accents and a little ink, never words, letters or
 * numbers (text is only ever a skeleton bar). Stick to SVG attributes React writes the same way the file serializer
 * does (tests/post-cover.test.ts compares the two).
 */
import type { ReactNode } from "react";

export type Rng = () => number;
export type Layers = { back: ReactNode; front: ReactNode };
export type Motif = (r: Rng) => Layers;
export type Pt = [number, number];

/** Round to one decimal so the SVG markup stays short and stable. */
export const n = (v: number) => Math.round(v * 10) / 10;
export const between = (r: Rng, min: number, max: number) => n(min + r() * (max - min));

export const WHITE = "#fff";
export const PINK = "#ff5a68";
export const INK = "#160d12";

/** A point on a circle: 0 degrees points right and angles turn clockwise, as on screen. */
export function polar(cx: number, cy: number, r: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  return [n(cx + Math.cos(a) * r), n(cy + Math.sin(a) * r)];
}
/** A point as path data ("x y"). */
export const at = ([x, y]: Pt) => `${x} ${y}`;

/** An arc from angle a to angle b (degrees, clockwise). */
export const arcD = (cx: number, cy: number, r: number, a: number, b: number) =>
  `M${at(polar(cx, cy, r, a))}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(polar(cx, cy, r, b))}`;

/** An open arrowhead (two strokes) with its tip at (x, y), pointing along deg. */
export const tipD = (x: number, y: number, deg: number, s = 9) => `M${at(polar(x, y, s, deg + 142))}L${x} ${y}L${at(polar(x, y, s, deg - 142))}`;

/** A heart centred on (x, y): d is half the diagonal of its square core (the heart is about 2.4d wide). */
export function heartD(x: number, y: number, d: number) {
  const y0 = n(y + d * 0.1);
  const r = n(d * 0.7071);
  return `M${x} ${n(y0 + d)}L${n(x - d)} ${y0}A${r} ${r} 0 0 1 ${x} ${n(y0 - d)}A${r} ${r} 0 0 1 ${n(x + d)} ${y0}Z`;
}

/** A five point star. */
export const starD = (x: number, y: number, R: number, inner = 0.45) =>
  `M${Array.from({ length: 10 }, (_, i) => at(polar(x, y, i % 2 ? R * inner : R, i * 36 - 90))).join("L")}Z`;

/** A four point sparkle. */
export function sparkleD(x: number, y: number, s: number) {
  const c = `${x} ${y}`;
  return `M${x} ${n(y - s)}Q${c} ${n(x + s)} ${y}Q${c} ${x} ${n(y + s)}Q${c} ${n(x - s)} ${y}Q${c} ${x} ${n(y - s)}Z`;
}

/** A gear with `teeth` teeth between radius r (valleys) and R (tips). */
export function gearD(cx: number, cy: number, R: number, r: number, teeth: number) {
  const step = 360 / teeth;
  const pts = Array.from({ length: teeth }, (_, i) => {
    const a = i * step;
    return [polar(cx, cy, r, a - step * 0.3), polar(cx, cy, R, a - step * 0.17), polar(cx, cy, R, a + step * 0.17), polar(cx, cy, r, a + step * 0.3)].map(at).join("L");
  });
  return `M${pts.join("L")}Z`;
}

export const plusD = (x: number, y: number, s: number) => `M${n(x - s)} ${y}H${n(x + s)}M${x} ${n(y - s)}V${n(y + s)}`;
export const minusD = (x: number, y: number, s: number) => `M${n(x - s)} ${y}H${n(x + s)}`;
export const checkD = (x: number, y: number, s: number) => `M${n(x - s)} ${n(y + s * 0.05)}L${n(x - s * 0.3)} ${n(y + s * 0.7)}L${n(x + s)} ${n(y - s * 0.6)}`;
const GLYPHS = { plus: plusD, minus: minusD, check: checkD };

/** A rounded rectangle with only its top corners rounded (calendar headers, banners). */
export const topD = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x} ${y + h}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h}Z`;

/** A speech bubble outline with its tail under the bottom edge, `tail` units from the left (lean: -1 left, 1 right). */
export function bubbleD(x: number, y: number, w: number, h: number, tail: number, lean = 1, r = 12) {
  const [b, t] = [y + h, x + tail];
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${b - r}A${r} ${r} 0 0 1 ${x + w - r} ${b}H${t + 7}L${t + lean * 7} ${b + 10}L${t - 7} ${b}H${x + r}A${r} ${r} 0 0 1 ${x} ${b - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

/** Round strokes in one colour; the shared attributes keep the markup short. */
export function Strokes({ c = WHITE, w = 3, o, dash, children }: { c?: string; w?: number; o?: number; dash?: string; children: ReactNode }) {
  return (
    <g fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </g>
  );
}

/** A skeleton text bar (never real text: covers carry no words or numbers). */
export function Bar({ x, y, w, h = 6, fill = INK, o = 0.14 }: { x: number; y: number; w: number; h?: number; fill?: string; o?: number }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} fillOpacity={o} />;
}

/** The GrowX arrowhead (from the logo), placed so its tip sits up-right of (x, y): end a 45 degree line there. */
export function Arrowhead({ x, y, s = 1, fill = WHITE }: { x: number; y: number; s?: number; fill?: string }) {
  const p = (dx: number, dy: number) => `${n(x + dx * s)} ${n(y + dy * s)}`;
  return <path d={`M${p(-16, -3.5)} L${p(4.6, -5.8)} L${p(2.3, 15)} Z`} fill={fill} stroke={fill} strokeWidth={3} strokeLinejoin="round" />;
}

/** A speech bubble with a tail on one side, filled with skeleton bars. */
export function Bubble({ x, y, w, h, side, fill, o = 1, bars }: { x: number; y: number; w: number; h: number; side: "l" | "r"; fill: string; o?: number; bars: number[] }) {
  const tx = side === "l" ? x + 14 : x + w - 14;
  const tail = side === "l" ? `M${tx} ${y + h - 1} l-10 11 l18 -11 Z` : `M${tx} ${y + h - 1} l10 11 l-18 -11 Z`;
  const barFill = fill === WHITE ? INK : WHITE;
  return (
    <g fillOpacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2.4} fill={fill} />
      <path d={tail} fill={fill} />
      {bars.map((bw, i) => (
        <Bar key={i} x={x + 14} y={y + 10 + i * 10} w={bw} fill={barFill} o={barFill === INK ? 0.14 : 0.55} />
      ))}
    </g>
  );
}

/**
 * A profile picture: a disc with a head-and-shoulders figure. White discs carry a pink figure (`dim`: a faint ink one),
 * pink discs a white one; `ring` outlines the disc so overlapping avatars stay apart.
 */
export function Avatar({ x, y, r, tone = "white", ring, o }: { x: number; y: number; r: number; tone?: "white" | "pink" | "dim"; ring?: string; o?: number }) {
  const [sx, sy] = [n(r * 0.77), n(y + r * 0.64)];
  return (
    <g opacity={o}>
      <circle cx={x} cy={y} r={r} fill={tone === "pink" ? PINK : WHITE} stroke={ring} strokeWidth={ring ? 2.5 : undefined} />
      <g fill={tone === "pink" ? WHITE : tone === "dim" ? INK : PINK} fillOpacity={tone === "dim" ? 0.2 : undefined}>
        <circle cx={x} cy={n(y - r * 0.2)} r={n(r * 0.32)} />
        <path d={`M${n(x - sx)} ${sy}A${sx} ${n(r * 0.46)} 0 0 1 ${n(x + sx)} ${sy}A${r} ${r} 0 0 1 ${n(x - sx)} ${sy}Z`} />
      </g>
    </g>
  );
}

/** A post card: avatar dot, name bar and `lines` text lines (skeleton bars only). */
export function PostCard({ x, y, w, h, dot = PINK, lines = 2, o }: { x: number; y: number; w: number; h: number; dot?: string; lines?: number; o?: number }) {
  return (
    <g opacity={o}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={WHITE} />
      <circle cx={x + 13} cy={y + 13} r={6} fill={dot} />
      <Bar x={x + 24} y={y + 10} w={n(w * 0.34)} o={0.22} />
      {Array.from({ length: lines }, (_, i) => (
        <Bar key={i} x={x + 12} y={y + 25 + i * 10} w={n((w - 24) * [0.86, 0.6, 0.74][i % 3])} o={0.12} />
      ))}
    </g>
  );
}

/** A round badge with a white ring and a glyph (or children for any other mark). */
export function Badge({ x, y, r = 11, fill = PINK, glyph, mark = WHITE, children }: { x: number; y: number; r?: number; fill?: string; glyph?: keyof typeof GLYPHS; mark?: string; children?: ReactNode }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={fill} stroke={WHITE} strokeWidth={2.5} />
      {glyph ? <path d={GLYPHS[glyph](x, y, n(r * 0.46))} fill="none" stroke={mark} strokeWidth={n(Math.max(2.5, r * 0.22))} strokeLinecap="round" strokeLinejoin="round" /> : null}
      {children}
    </g>
  );
}

/** Faint concentric rings for back layers. */
export function Rings({ x, y, rs, o = 0.12, w = 1.5 }: { x: number; y: number; rs: number[]; o?: number; w?: number }) {
  return (
    <g fill="none" stroke={WHITE} strokeWidth={w}>
      {rs.map((r, i) => (
        <circle key={r} cx={x} cy={y} r={r} strokeOpacity={n(o / (1 + i * 0.6))} />
      ))}
    </g>
  );
}

/** Faint dots for back layers: [x, y, r] each. */
export function Dots({ pts, o = 0.3, fill = WHITE }: { pts: [number, number, number][]; o?: number; fill?: string }) {
  return (
    <g fill={fill} fillOpacity={o}>
      {pts.map(([x, y, r]) => (
        <circle key={`${x} ${y}`} cx={x} cy={y} r={r} />
      ))}
    </g>
  );
}

/** A clock: ink face, white ring and hour hand, pink minute hand (angles in degrees, 0 is twelve o'clock). */
export function Clock({ x, y, r, hour, minute }: { x: number; y: number; r: number; hour: number; minute: number }) {
  const hand = (deg: number, len: number) => {
    const [x2, y2] = polar(x, y, len, deg - 90);
    return { x2, y2 };
  };
  const ticks = [0, 90, 180, 270].map((a) => `M${at(polar(x, y, r * 0.72, a))}L${at(polar(x, y, r * 0.86, a))}`).join("");
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={INK} stroke={WHITE} strokeWidth={3.5} />
      <g fill="none" strokeLinecap="round">
        <path d={ticks} stroke={WHITE} strokeOpacity={0.45} strokeWidth={2.5} />
        <line x1={x} y1={y} {...hand(hour, r * 0.45)} stroke={WHITE} strokeWidth={4} />
        <line x1={x} y1={y} {...hand(minute, r * 0.66)} stroke={PINK} strokeWidth={3} />
      </g>
      <circle cx={x} cy={y} r={3} fill={WHITE} />
    </g>
  );
}

/** A calendar page: white card, pink header band and binder rings at the given x offsets (cells drawn by the caller). */
export function CalendarPage({ x, y, w, h, band = 20, rings }: { x: number; y: number; w: number; h: number; band?: number; rings: number[] }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={12} fill={WHITE} />
      <path d={topD(x + 3, y + 3, w - 6, band, 9)} fill={PINK} />
      {rings.map((dx) => (
        <rect key={dx} x={x + dx - 3} y={y - 7} width={6} height={15} rx={3} fill={INK} stroke={WHITE} strokeWidth={2} />
      ))}
    </g>
  );
}
