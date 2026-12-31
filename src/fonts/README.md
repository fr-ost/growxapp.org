# Fonts

Two files for the browser, served by the site itself and loaded before the first paint (`src/app/layout.tsx`). Together
about 39 KB.

| File | Used for | Made from |
|---|---|---|
| `jakarta-headings.woff2` | Headings, prices and other large figures | Plus Jakarta Sans, weights 700 to 800 |
| `inter-text.woff2` | Everything else | Inter, weights 400 to 800 |

The same letters as plain files, only for the pictures shown when a link is shared (`src/lib/og.tsx`); no visitor
downloads them: `jakarta-800.ttf`, `inter-500.ttf` and `inter-700.ttf`.

Both keep the Latin letters, accents and punctuation. The text font also keeps the figures of equal width
(`tabular-nums`). Other scripts (the templates in 22 languages) use the visitor's own system font.

Both fonts are under the SIL Open Font License 1.1, copied beside them: `OFL-plus-jakarta-sans.txt` and `OFL-inter.txt`.

To make them again: `python scripts/make-fonts.py <folder with PlusJakartaSans.woff2 and Inter.woff2> src/fonts` (needs
`fonttools` and `brotli`; the two source files are Google Fonts' variable Latin files).
