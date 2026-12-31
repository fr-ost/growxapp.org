#!/usr/bin/env node
/**
 * Copies the site icons and logo files from the GrowX logo pack (unzipped), then builds the files drawn from it.
 * Commit the results:
 *   node scripts/make-icons.mjs path/to/GrowX-logo
 *
 *   public/favicon.ico, icon.svg, apple-touch-icon.png       png/favicon (the pack's own website mapping)
 *   public/icon-192.png, icon-512.png, icon-maskable-512.png png/favicon android-chrome-192/512, maskable-icon-512
 *   public/logo.svg, public/icon.png (128 px)                 svg/icon/growx-icon.svg
 *   public/brand/                                             lockups, wordmarks, icons and the press kit PNGs
 *   src/lib/brand-svg.ts                                      the lockup inlined for the share pictures (next/og)
 *   public/badges/growx-badge.svg                             the embeddable badge, nesting the white lockup
 *
 * If the lockup's proportions change, update the image sizes that hard-code them (Logo, invoice, press kit,
 * .icon and .word in src/components/home/hero.module.css) and re-render the promo banner (public/screens/promo-*.webp).
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const pack = process.argv[2];
if (!pack || !existsSync(join(pack, "svg/icon/growx-icon.svg"))) {
  console.error("Usage: node scripts/make-icons.mjs path/to/GrowX-logo (the unzipped logo pack, with svg/ and png/ folders)");
  process.exit(1);
}
const root = new URL("../", import.meta.url).pathname;
const pub = join(root, "public");
const copy = (from, to) => copyFileSync(join(pack, from), join(pub, to));

copy("png/favicon/favicon.ico", "favicon.ico");
copy("png/favicon/favicon.svg", "icon.svg");
copy("png/favicon/apple-touch-icon.png", "apple-touch-icon.png");
copy("png/favicon/android-chrome-192.png", "icon-192.png");
copy("png/favicon/android-chrome-512.png", "icon-512.png");
copy("png/favicon/maskable-icon-512.png", "icon-maskable-512.png");
copy("svg/icon/growx-icon.svg", "logo.svg");

mkdirSync(join(pub, "brand"), { recursive: true });
for (const f of ["growx-icon.svg", "growx-icon-small.svg"]) copy(`svg/icon/${f}`, `brand/${f}`);
for (const v of ["onlight", "ondark", "white"]) copy(`svg/lockup/growx-logo-horizontal-${v}.svg`, `brand/growx-logo-horizontal-${v}.svg`);
for (const v of ["onlight", "ondark"]) copy(`svg/lockup/growx-logo-stacked-${v}.svg`, `brand/growx-logo-stacked-${v}.svg`);
for (const v of ["onlight", "ondark", "white"]) copy(`svg/wordmark/growx-wordmark-${v}.svg`, `brand/growx-wordmark-${v}.svg`);
copy("svg/mark/growx-mark-onlight.svg", "brand/growx-mark-onlight.svg");
copy("png/chrome-web-store/icon-1024.png", "brand/growx-icon-1024.png");
for (const v of ["onlight", "ondark", "white"]) copy(`png/logo/growx-logo-horizontal-${v}.png`, `brand/growx-logo-horizontal-${v}.png`);
copy("png/logo/growx-logo-stacked-onlight.png", "brand/growx-logo-stacked-onlight.png");

await sharp(join(pub, "brand/growx-icon.svg"), { density: 288 }).resize(128, 128).png({ compressionLevel: 9 }).toFile(join(pub, "icon.png"));

// The white lockup, for brand-color backgrounds (the badge).
const lockup = readFileSync(join(pub, "brand/growx-logo-horizontal-white.svg"), "utf8");
const box = lockup.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
if (!box) throw new Error("growx-logo-horizontal-white.svg: no viewBox starting at 0 0");
const [vw, vh] = [Number(box[1]), Number(box[2])];

const onLight = readFileSync(join(pub, "brand/growx-logo-horizontal-onlight.svg"), "utf8");
if (!onLight.includes(box[0])) throw new Error("the lockups for light and for colored backgrounds differ in size");
writeFileSync(
  join(root, "src/lib/brand-svg.ts"),
  `/**
 * The logo pack's horizontal lockup for light backgrounds (${vw} x ${vh}), byte for byte the same as
 * public/brand/growx-logo-horizontal-onlight.svg (tests/brand.test.ts checks). Written by scripts/make-icons.mjs. Inlined
 * so the pictures shown when a link is shared (src/lib/og.tsx) can draw it without a network fetch.
 */
export const LOCKUP_SVG = ${JSON.stringify(onLight)};

/** Width over height of the lockup. */
export const LOCKUP_RATIO = ${vw} / ${vh};
`,
);

// The badge (220 x 56, the size in the press kit's embed code). The pack's rules: the white lockup on the Ember gradient,
// at least 100 px wide, with clear space of half the icon's height (the lockup's height) around it, so the label sits
// to its left.
const inner = lockup
  .replace(/^[\s\S]*?<svg[^>]*>/, "")
  .replace(/<\/svg>\s*$/, "")
  .replace(/<title>[\s\S]*?<\/title>/, "");
const H = 27;
const W = Math.round((H * vw * 100) / vh) / 100;
const lx = 96;
const ly = (56 - H) / 2;
const labelEnd = lx - H / 2;
writeFileSync(
  join(pub, "badges/growx-badge.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="56" viewBox="0 0 220 56" role="img" aria-label="Grow on X with GrowX">
  <title>Grow on X with GrowX</title>
  <defs>
    <linearGradient id="badge-ember" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FF5C8A"/><stop offset="0.55" stop-color="#F43F5E"/><stop offset="1" stop-color="#FF7A3D"/>
    </linearGradient>
  </defs>
  <rect width="220" height="56" rx="28" fill="url(#badge-ember)"/>
  <g fill="#fff" fill-opacity=".92" font-family="Inter, Segoe UI, Helvetica, Arial, sans-serif" font-size="8.5" font-weight="700" letter-spacing="1" text-anchor="end">
    <text x="${labelEnd}" y="26">GROW ON X</text>
    <text x="${labelEnd}" y="37">WITH</text>
  </g>
  <svg x="${lx}" y="${ly}" width="${W}" height="${H}" viewBox="0 0 ${vw} ${vh}">${inner}</svg>
</svg>
`,
);

console.log(`Icons and brand files copied; brand-svg.ts and the badge rebuilt from the ${vw} x ${vh} white lockup.`);
