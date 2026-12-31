import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { laneDots } from "@/components/home/track";
import { toolNav as TOOLS } from "@/config/nav";
import { PACE_PRESETS } from "@/config/paces";
import { LOCKUP_RATIO, LOCKUP_SVG } from "@/lib/brand-svg";

/** The size of the picture shown when a link is shared (Open Graph and X large card). */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

/** The site's own two fonts, as plain files (src/fonts/README.md). */
const FONTS = [
  { name: "Plus Jakarta Sans", weight: 800 as const, data: readFileSync(join(process.cwd(), "src/fonts/jakarta-800.ttf")) },
  { name: "Inter", weight: 500 as const, data: readFileSync(join(process.cwd(), "src/fonts/inter-500.ttf")) },
  { name: "Inter", weight: 700 as const, data: readFileSync(join(process.cwd(), "src/fonts/inter-700.ttf")) },
];

/** The site's colours (src/app/globals.css): the four lanes, and the text. */
const LANES = ["#e11d2e", "#c8152b", "#ab0f25", "#8a0a1d"];
const [TEXT, TEXT_2] = ["#1c0a0e", "#57404a"];

const PAD = 72;
const LOGO_H = 56;
/** Side of the square picture on a card that has one. */
const ART = 384;
/** The track: width of a lane and of the line between two, and the white left outside it. */
const LINE = 3;
const THIN = { lane: 22, out: 40, bend: 196 };
const WIDE = { lane: 42, out: 34 };

export interface OgCard {
  /** Says beside the logo what kind of page it is, e.g. "Features". The logo itself is always drawn. */
  kicker?: string;
  title: string;
  subtitle?: string;
  /** Short facts on one line under the text (about 60 letters in all), drawn when the title leaves room for them. */
  chips?: readonly string[];
  /** An SVG picture shown as a square on the right, beside the title. */
  art?: string;
  /** The home page's card: wide lanes with the four paces on them. */
  paces?: boolean;
}

const svg = (body: string) => `data:image/svg+xml;base64,${btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OG_SIZE.width} ${OG_SIZE.height}" fill="none">${body}</svg>`)}`;

/** The thin track of the inner pages: along the bottom, and up on the right unless a picture stands there. */
function track(straight: boolean) {
  const { lane, out, bend } = THIN;
  const lanes = LANES.map((color, i) => {
    const o = out + (3 - i) * (lane + LINE) + lane / 2;
    const [x, y, r] = [OG_SIZE.width - o, OG_SIZE.height - o, bend + out - o];
    return `<path d="M-9 ${y}${straight ? `H${OG_SIZE.width + 9}` : `H${x - r}A${r} ${r} 0 0 0 ${x} ${y - r}V-9`}" stroke="${color}" stroke-width="${lane}"/>`;
  });
  return svg(lanes.join(""));
}

/** The wide track of the home page: one dot per follow, as far apart as the follows are in time. */
function paceTrack() {
  const { lane, out } = WIDE;
  const lanes = PACE_PRESETS.map((p, i) => {
    const y = OG_SIZE.height - out - (3 - i) * (lane + LINE) - lane / 2;
    return `<path d="M-9 ${y}H${OG_SIZE.width + 9}" stroke="${LANES[i]}" stroke-width="${lane}"/><path d="M470 ${y}H${OG_SIZE.width + 9}" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-dasharray="${laneDots(p).replace(/^0 | 0 /g, (m) => m.replace("0", "0.01"))}"/>`;
  });
  return svg(lanes.join(""));
}

/** The largest size at which the title keeps to about three lines beside what else is on the card. */
function titleSize(title: string, narrow: boolean): number {
  if (narrow) return title.length > 64 ? 50 : title.length > 40 ? 56 : 64;
  return title.length > 70 ? 58 : title.length > 40 ? 66 : title.length > 24 ? 76 : 84;
}

/** The picture shown when a link to the site is shared: white, with the logo, a large title and the running track. */
export function ogImage({ kicker, title, subtitle, chips, art, paces }: OgCard) {
  const size = titleSize(title, !!art);
  const trackWidth = 4 * THIN.lane + 3 * LINE + THIN.out;
  const paceWidth = 4 * WIDE.lane + 3 * LINE + WIDE.out;
  const width = art ? OG_SIZE.width - 2 * PAD - ART - 56 : paces ? OG_SIZE.width - 2 * PAD : OG_SIZE.width - PAD - trackWidth - 48;
  const full = { position: "absolute", left: 0, top: 0 } as const;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#fff", color: TEXT, fontFamily: "Inter", fontWeight: 500 }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- next/og renders plain img elements into the PNG */}
        <img src={paces ? paceTrack() : track(!!art)} width={OG_SIZE.width} height={OG_SIZE.height} style={full} />
        {paces ? (
          <div style={{ ...full, top: OG_SIZE.height - paceWidth, display: "flex", flexDirection: "column", gap: LINE, color: "#fff", fontSize: 25 }}>
            {PACE_PRESETS.map((p) => (
              <div key={p.id} style={{ display: "flex", alignItems: "center", height: WIDE.lane, paddingLeft: PAD }}>
                <div style={{ display: "flex", width: 160, fontWeight: 700 }}>{p.name}</div>
                <div style={{ display: "flex" }}>{`about ${p.perDay} a day`}</div>
              </div>
            ))}
          </div>
        ) : null}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: PAD + width,
            height: OG_SIZE.height - (paces ? paceWidth : trackWidth),
            padding: `54px 0 40px ${PAD}px`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 26 }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain img elements */}
            <img src={`data:image/svg+xml;base64,${btoa(LOCKUP_SVG)}`} width={Math.round(LOGO_H * LOCKUP_RATIO)} height={LOGO_H} alt="GrowX" />
            {kicker ? <div style={{ display: "flex", paddingLeft: 26, borderLeft: "2px solid #e3c8cd", fontSize: 30, lineHeight: 1.3, color: TEXT_2 }}>{kicker}</div> : null}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontFamily: "Plus Jakarta Sans", fontWeight: 800, fontSize: size, lineHeight: 1.06, letterSpacing: -0.025 * size, textWrap: "balance" }}>{title}</div>
            {subtitle ? <div style={{ display: "flex", marginTop: 20, fontSize: 28, lineHeight: 1.36, color: TEXT_2, textWrap: "balance" }}>{subtitle}</div> : null}
            {chips?.length && size >= 76 ? (
              <div style={{ display: "flex", gap: 26, marginTop: 24, fontSize: 23, fontWeight: 700 }}>
                {chips.map((c) => (
                  <div key={c} style={{ display: "flex", alignItems: "center", gap: 9 }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={LANES[0]} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12.5l5.2 5.2L20 7" />
                    </svg>
                    {c}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {art ? (
          <div style={{ position: "absolute", right: PAD, top: (OG_SIZE.height - trackWidth - ART) / 2, display: "flex", borderRadius: 36, overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- next/og renders plain img elements into the PNG */}
            <img src={`data:image/svg+xml;base64,${btoa(art)}`} width={ART} height={ART} />
          </div>
        ) : null}
      </div>
    ),
    { ...OG_SIZE, fonts: FONTS },
  );
}

/** Card for one free tool page, from the tool menu (label and blurb). */
export function toolOg(href: string) {
  const tool = TOOLS.find((t) => t.href === href);
  return {
    alt: tool ? `${tool.label}: free X (Twitter) tool from GrowX` : "Free X (Twitter) tool from GrowX",
    render: () => ogImage({ kicker: "Free tool", title: tool?.label ?? "Free X tool", subtitle: tool ? `${tool.blurb}. Free, no sign-up, runs in your browser.` : undefined }),
  };
}
