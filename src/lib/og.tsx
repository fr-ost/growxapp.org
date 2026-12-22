import { ImageResponse } from "next/og";
import { toolNav as TOOLS } from "@/config/nav";
import { LOCKUP_RATIO, LOCKUP_WHITE_SVG } from "@/lib/brand-svg";

/** Social card size (Open Graph and X large card). */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

/** The logo pack's white lockup, the version for brand-color backgrounds, drawn from the file (never typed). */
const LOCKUP_SRC = `data:image/svg+xml;base64,${btoa(LOCKUP_WHITE_SVG)}`;
const LOCKUP_H = 56;

/** The logo pack's Ember gradient, top left to bottom right. */
const EMBER = "linear-gradient(135deg, #FF5C8A 0%, #F43F5E 55%, #FF7A3D 100%)";

export interface OgCard {
  /** Small label beside the logo, e.g. "Features". The logo itself is always drawn. */
  kicker?: string;
  title: string;
  subtitle?: string;
  chips?: readonly string[];
  /** An SVG picture shown as a square on the right, beside the title. */
  art?: string;
}

/** Side of the square picture on a card that has one. */
const ART = 400;

/**
 * The site's social card: the Ember gradient, the white logo with a label, a large title, an optional subtitle and
 * chips, and for a blog post its own cover picture.
 */
export function ogImage({ kicker, title, subtitle, chips, art }: OgCard) {
  const titleSize = art ? (title.length > 70 ? 50 : 58) : title.length > 70 ? 54 : title.length > 44 ? 64 : 80;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: EMBER,
          color: "white",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- next/og renders plain img elements */}
          <img src={LOCKUP_SRC} width={Math.round(LOCKUP_H * LOCKUP_RATIO)} height={LOCKUP_H} alt="GrowX" />
          {kicker ? <div style={{ display: "flex", width: 2, height: 40, background: "rgba(255,255,255,0.5)" }} /> : null}
          {kicker ? <div style={{ display: "flex", fontSize: 32, fontWeight: 700, letterSpacing: -0.5 }}>{kicker}</div> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: titleSize, fontWeight: 800, lineHeight: 1.06, letterSpacing: -2, maxWidth: art ? 1056 - ART - 48 : 1040 }}>{title}</div>
          {subtitle ? <div style={{ display: "flex", fontSize: 30, marginTop: 22, opacity: 0.92, maxWidth: 1040 }}>{subtitle}</div> : null}
        </div>
        {chips?.length ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {chips.map((c) => (
              <div
                key={c}
                style={{ display: "flex", fontSize: 24, fontWeight: 700, padding: "10px 22px", borderRadius: 999, background: "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.3)" }}
              >
                {c}
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 26, opacity: 0.92 }}>growxapp.org · The Ultimate X (Twitter) Growth Tool</div>
        )}
        {art ? (
          <div style={{ position: "absolute", right: 72, top: (OG_SIZE.height - ART) / 2, display: "flex", borderRadius: 48, border: "10px solid white", overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- next/og renders plain img elements into the PNG */}
            <img src={`data:image/svg+xml;base64,${btoa(art)}`} width={ART - 20} height={ART - 20} />
          </div>
        ) : null}
      </div>
    ),
    OG_SIZE,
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
