# Fonts

Two files for the browser, served by the site itself and loaded before the first paint (`src/app/layout.tsx`). Together
about 42 KB.

| File | Used for | Made from |
|---|---|---|
| `growx-display.woff2` | Page and section headings | Mona Sans, one cut: width 118, weight 800 |
| `inter-text.woff2` | Everything else | Inter, weights 400 to 800 |

The same letters as plain files, only for the pictures shown when a link is shared (`src/lib/og.tsx`); no visitor
downloads them: `growx-display.ttf`, `inter-500.ttf` and `inter-700.ttf`.

Both keep the Latin letters, accents and punctuation. The text font also keeps the figures of equal width
(`tabular-nums`); the heading font does not, because its zero is slashed there and looks wrong in a price. Other scripts
(the templates in 22 languages) use the visitor's own system font.

Both fonts are under the SIL Open Font License 1.1, copied beside them. Mona Sans keeps its name for the original files
("Reserved Font Name"), so this changed cut is called "GrowX Display", in the file and in the code.

To make them again: `python scripts/make-fonts.py <folder with MonaSans.woff2 and Inter.woff2> src/fonts` (needs
`fonttools` and `brotli`; the two source files are Google Fonts' variable Latin files).
