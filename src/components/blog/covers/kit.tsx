/**
 * Drawing kit for the blog covers (server side only: no page ships it to the browser).
 *
 * Every post has its own flat scene: its own subject, its own background colour and its own layout, so two posts never
 * look alike. The canvas is 320 wide with y from -90 to 230. Cards show only the band from y 0 to 140 and the square
 * cover on a post page shows all of it, so the subject stays inside x 40 to 280, y 8 to 132, and the scenery (ground,
 * sky, patterns) runs to the edges. Never words, letters or numbers. Stick to SVG attributes React writes the same way
 * the file serializer does (tests/post-cover.test.ts compares the two).
 */
import type { ReactNode } from "react";

/** One post's cover: its background colour (also shown while the file loads), what it shows, and the drawing. */
export interface Cover {
  bg: string;
  /** What the picture shows, for the alt text: a plain phrase without dashes or hyphens. */
  alt: string;
  art: ReactNode;
}
export type Covers = Record<string, Cover>;
export type Pt = [number, number];

export const C = {
  white: "#fff", cream: "#fff3e0", sand: "#f3d8b1", tan: "#d49a5e", brown: "#8a4b2a", grey: "#c4bdcb", steel: "#93a5bf",
  ink: "#1f1526", night: "#2b1640", plum: "#4a2068", violet: "#7a4be0", lilac: "#d6c8ff",
  wine: "#6b1030", red: "#e8283a", coral: "#ff5c6a", rose: "#ffb0ba", blush: "#ffdfe0",
  orange: "#ff7f3f", peach: "#ffc7a0", amber: "#ffad1f", sun: "#ffd45e",
  forest: "#17603a", green: "#2fa35f", leaf: "#8dd694", lime: "#e4f4bd", mint: "#bdeed9",
  deep: "#0b4149", teal: "#0e6f6c", aqua: "#37b7a5", pool: "#84d9dc",
  navy: "#17255a", blue: "#3567e0", sky: "#8cc4ff", ice: "#dcedff",
} as const;

/** Round to one decimal so the markup stays short. */
export const n = (v: number) => Math.round(v * 10) / 10;

/** A point on a circle: 0 degrees points right and angles turn clockwise, as on screen. */
export function polar(cx: number, cy: number, r: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180;
  return [n(cx + Math.cos(a) * r), n(cy + Math.sin(a) * r)];
}
const at = ([x, y]: Pt) => `${x} ${y}`;

/* ------------------------------------------------------------------ marks */

export const Fill = ({ d, c, o, t }: { d: string; c: string; o?: number; t?: string }) => <path d={d} fill={c} fillOpacity={o} transform={t} />;

export const Line = ({ d, c, w = 3, o, dash, t }: { d: string; c: string; w?: number; o?: number; dash?: string; t?: string }) => (
  <path d={d} fill="none" stroke={c} strokeWidth={w} strokeOpacity={o} strokeDasharray={dash} strokeLinecap="round" strokeLinejoin="round" transform={t} />
);

export const Box = ({ x, y, w, h, r, c, o, t }: { x: number; y: number; w: number; h: number; r?: number; c: string; o?: number; t?: string }) => (
  <rect x={x} y={y} width={w} height={h} rx={r} fill={c} fillOpacity={o} transform={t} />
);

export const Dot = ({ x, y, r, c, o }: { x: number; y: number; r: number; c: string; o?: number }) => <circle cx={x} cy={y} r={r} fill={c} fillOpacity={o} />;

export const Oval = ({ x, y, rx, ry, c, o, t }: { x: number; y: number; rx: number; ry: number; c: string; o?: number; t?: string }) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={c} fillOpacity={o} transform={t} />
);

/** Moves its children so that their (0, 0) sits at (x, y), turned by `deg` and scaled by `s`. */
export const At = ({ x, y, deg, s, children }: { x: number; y: number; deg?: number; s?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y})${deg ? ` rotate(${deg})` : ""}${s ? ` scale(${s})` : ""}`}>{children}</g>
);

/** A person as a round token: a disc with head and shoulders. */
export function Person({ x, y, r, c, on = C.white }: { x: number; y: number; r: number; c: string; on?: string }) {
  const [sx, sy] = [n(r * 0.77), n(y + r * 0.64)];
  return (
    <g fill={on}>
      <circle cx={x} cy={y} r={r} fill={c} />
      <circle cx={x} cy={n(y - r * 0.2)} r={n(r * 0.33)} />
      <path d={`M${n(x - sx)} ${sy}A${sx} ${n(r * 0.48)} 0 0 1 ${n(x + sx)} ${sy}A${r} ${r} 0 0 1 ${n(x - sx)} ${sy}Z`} />
    </g>
  );
}

/** Two eyes and a smile for a round character of radius r. */
export function Smile({ x, y, r, c = C.ink }: { x: number; y: number; r: number; c?: string }) {
  return (
    <g fill={c}>
      <circle cx={n(x - r * 0.34)} cy={n(y - r * 0.12)} r={n(r * 0.12)} />
      <circle cx={n(x + r * 0.34)} cy={n(y - r * 0.12)} r={n(r * 0.12)} />
      <path d={`M${n(x - r * 0.32)} ${n(y + r * 0.2)}Q${x} ${n(y + r * 0.62)} ${n(x + r * 0.32)} ${n(y + r * 0.2)}`} fill="none" stroke={c} strokeWidth={n(r * 0.13)} strokeLinecap="round" />
    </g>
  );
}

/* ------------------------------------------------------------------ shapes, as path data */

/** An arc from angle a to angle b (degrees, clockwise). */
export const arcD = (cx: number, cy: number, r: number, a: number, b: number) =>
  `M${at(polar(cx, cy, r, a))}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${at(polar(cx, cy, r, b))}`;

/** A slice of a ring from angle a to angle b, between radius r and R. */
export const sliceD = (cx: number, cy: number, r: number, R: number, a: number, b: number) => {
  const big = b - a > 180 ? 1 : 0;
  return `M${at(polar(cx, cy, R, a))}A${R} ${R} 0 ${big} 1 ${at(polar(cx, cy, R, b))}L${at(polar(cx, cy, r, b))}A${r} ${r} 0 ${big} 0 ${at(polar(cx, cy, r, a))}Z`;
};

/** Short strokes pointing out of (cx, cy), from radius r to R, at the given angles. */
export const spokesD = (cx: number, cy: number, r: number, R: number, angles: number[]) =>
  angles.map((a) => `M${at(polar(cx, cy, r, a))}L${at(polar(cx, cy, R, a))}`).join("");

/** `count` angles spread evenly round a circle. */
export const around = (count: number, from = 0) => Array.from({ length: count }, (_, i) => from + (i * 360) / count);

/** Sunburst: `count` wedges out of (cx, cy), past the edges of the canvas. */
export const raysD = (cx: number, cy: number, count: number) =>
  around(count).map((a) => `M${cx} ${cy}L${polar(cx, cy, 420, a).map(Math.round).join(" ")}L${polar(cx, cy, 420, a + 180 / count).map(Math.round).join(" ")}Z`).join("");

/** An open arrowhead with its tip at (x, y), pointing along deg. */
export const tipD = (x: number, y: number, deg: number, s = 9) => `M${at(polar(x, y, s, deg + 142))}L${x} ${y}L${at(polar(x, y, s, deg - 142))}`;

/** A heart centred on (x, y), about 2.4d wide. */
export function heartD(x: number, y: number, d: number) {
  const y0 = n(y + d * 0.1);
  const r = n(d * 0.7071);
  return `M${x} ${n(y0 + d)}L${n(x - d)} ${y0}A${r} ${r} 0 0 1 ${x} ${n(y0 - d)}A${r} ${r} 0 0 1 ${n(x + d)} ${y0}Z`;
}

export const starD = (x: number, y: number, R: number, inner = 0.45) =>
  `M${Array.from({ length: 10 }, (_, i) => at(polar(x, y, i % 2 ? R * inner : R, i * 36 - 90))).join("L")}Z`;

/** A four point sparkle. */
export function sparkleD(x: number, y: number, s: number) {
  const c = `${x} ${y}`;
  return `M${x} ${n(y - s)}Q${c} ${n(x + s)} ${y}Q${c} ${x} ${n(y + s)}Q${c} ${n(x - s)} ${y}Q${c} ${x} ${n(y - s)}Z`;
}

export const checkD = (x: number, y: number, s: number) => `M${n(x - s)} ${n(y + s * 0.05)}L${n(x - s * 0.3)} ${n(y + s * 0.7)}L${n(x + s)} ${n(y - s * 0.6)}`;

/** A cloud with its flat base from (x, y), about 46s wide and 26s high. */
export const cloudD = (x: number, y: number, s: number) =>
  `M${x} ${y}a${n(9 * s)} ${n(9 * s)} 0 0 1 ${n(3 * s)} ${n(-17 * s)}a${n(13 * s)} ${n(13 * s)} 0 0 1 ${n(24 * s)} ${n(-3 * s)}a${n(10 * s)} ${n(10 * s)} 0 0 1 ${n(11 * s)} ${n(20 * s)}Z`;

/** Water: a wavy top edge at height y, filled down to the bottom of the canvas. */
export const waterD = (y: number, amp: number, len: number, from = -20) =>
  `M${from} ${y}q${len / 4} ${-amp} ${len / 2} 0${`t${len / 2} 0`.repeat(Math.ceil((680 - 2 * from) / len))}V230H${from}Z`;

/** A leaf from (x, y), `len` long, pointing along deg. */
export const leafD = (x: number, y: number, len: number, deg: number) =>
  `M${x} ${y}Q${at(polar(x, y, len * 0.62, deg - 42))} ${at(polar(x, y, len, deg))}Q${at(polar(x, y, len * 0.62, deg + 42))} ${x} ${y}Z`;

/** A map pin with its point at (x, y), 30s high. */
export const pinD = (x: number, y: number, s: number) =>
  `M${x} ${y}C${n(x - 5 * s)} ${n(y - 9 * s)} ${n(x - 11 * s)} ${n(y - 12 * s)} ${n(x - 11 * s)} ${n(y - 19 * s)}a${n(11 * s)} ${n(11 * s)} 0 0 1 ${n(22 * s)} 0C${n(x + 11 * s)} ${n(y - 12 * s)} ${n(x + 5 * s)} ${n(y - 9 * s)} ${x} ${y}Z`;

/** A speech bubble with its tail under the bottom edge, `tail` units from the left (lean: -1 left, 1 right). */
export function bubbleD(x: number, y: number, w: number, h: number, tail: number, lean = 1, r = 10) {
  const [b, t] = [y + h, x + tail];
  return `M${x + r} ${y}H${x + w - r}a${r} ${r} 0 0 1 ${r} ${r}V${b - r}a${r} ${r} 0 0 1 ${-r} ${r}H${t + 6}L${t + lean * 7} ${b + 10}L${t - 6} ${b}H${x + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${y + r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
}

/** A gear with `teeth` teeth between radius r (valleys) and R (tips). */
export function gearD(cx: number, cy: number, R: number, r: number, teeth: number) {
  const step = 360 / teeth;
  const pts = around(teeth).map((a) => [polar(cx, cy, r, a - step * 0.3), polar(cx, cy, R, a - step * 0.17), polar(cx, cy, R, a + step * 0.17), polar(cx, cy, r, a + step * 0.3)].map(at).join("L"));
  return `M${pts.join("L")}Z`;
}

/** A scalloped disc (a rosette or seal). */
export function scallopD(cx: number, cy: number, R: number, bumps: number) {
  const pts = around(bumps, -90).map((a) => polar(cx, cy, R, a));
  const r = n(R * Math.sin(Math.PI / bumps) * 1.12);
  return `M${at(pts[0])}${pts.map((_, i) => `A${r} ${r} 0 0 1 ${at(pts[(i + 1) % bumps])}`).join("")}Z`;
}

/** A jigsaw piece of side s from (x, y). Each edge (top, right, bottom, left): 1 knob out, -1 knob in, 0 flat. */
export function pieceD(x: number, y: number, s: number, [top, right, bottom, left]: number[]) {
  const [a, r] = [n(s * 0.35), n(s * 0.17)];
  const k = n(s - 2 * a);
  const knob = (edge: number, dx: number, dy: number) => (edge ? `a${r} ${r} 0 1 ${edge > 0 ? 1 : 0} ${n(dx * k)} ${n(dy * k)}` : `l${n(dx * k)} ${n(dy * k)}`);
  return `M${x} ${y}h${a}${knob(top, 1, 0)}h${a}v${a}${knob(right, 0, 1)}v${a}h${-a}${knob(bottom, -1, 0)}h${-a}v${-a}${knob(left, 0, -1)}Z`;
}
