#!/usr/bin/env node
/**
 * Copies the site icons and logo files from the GrowX logo pack (unzipped), then commit the results:
 *   node scripts/make-icons.mjs path/to/GrowX-logo
 *
 *   public/favicon.ico, icon.svg, apple-touch-icon.png       png/favicon (the pack's own website mapping)
 *   public/icon-192.png, icon-512.png, icon-maskable-512.png png/favicon android-chrome-192/512, maskable-icon-512
 *   public/logo.svg, public/icon.png (128 px)                 svg/icon/growx-icon.svg
 *   public/brand/                                             lockups, wordmarks, icons and the press kit PNGs
 *
 * The badge (public/badges/growx-badge.svg) nests the white lockup: redraw it by hand if the lockup changes.
 */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const pack = process.argv[2];
if (!pack || !existsSync(join(pack, "svg/icon/growx-icon.svg"))) {
  console.error("Usage: node scripts/make-icons.mjs path/to/GrowX-logo (the unzipped logo pack, with svg/ and png/ folders)");
  process.exit(1);
}
const pub = new URL("../public/", import.meta.url).pathname;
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
for (const v of ["onlight", "ondark"]) copy(`png/logo/growx-logo-horizontal-${v}.png`, `brand/growx-logo-horizontal-${v}.png`);

await sharp(join(pub, "brand/growx-icon.svg"), { density: 288 }).resize(128, 128).png({ compressionLevel: 9 }).toFile(join(pub, "icon.png"));
console.log("Icons and brand files copied to public/. If the white lockup changed, update src/lib/brand-svg.ts and the badge (tests/brand.test.ts checks the lockup).");
