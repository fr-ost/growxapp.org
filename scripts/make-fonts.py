"""
Makes the font files of the site (src/fonts/README.md): two for the browser, three for the pictures shown when a link is
shared, whose maker (next/og) reads neither WOFF2 nor fonts with a range of weights.

    python scripts/make-fonts.py <folder with MonaSans.woff2 and Inter.woff2> src/fonts

Needs: pip install fonttools brotli
"""
import io
import os
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

SOURCE, OUT = sys.argv[1], sys.argv[2]
# Latin letters with their accents, punctuation, the euro and trademark signs, minus.
CHARS = [
    *range(0x20, 0x7F), *range(0xA0, 0x100), 0x131, 0x152, 0x153, 0x2C6, 0x2DA, 0x2DC, 0x2002, 0x2003, 0x2009, 0x200B,
    0x2010, 0x2011, 0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x202F, 0x2032,
    0x2033, 0x2039, 0x203A, 0x20AC, 0x2122, 0x2191, 0x2193, 0x2212, 0x2215,
]


def cut(font, features, *files):
    """Keeps only CHARS and these features. The font is saved and read again first: some tables load late."""
    whole = io.BytesIO()
    font.flavor = None
    font.save(whole)
    whole.seek(0)
    font = TTFont(whole)
    o = subset.Options()
    o.layout_features = features
    o.name_IDs = [0, 1, 2, 3, 4, 5, 6, 13, 14]
    o.name_languages = [0x409]
    o.hinting = False
    o.notdef_outline = True
    s = subset.Subsetter(o)
    s.populate(unicodes=CHARS)
    s.subset(font)
    for name in files:
        out = os.path.join(OUT, name)
        o.flavor = "woff2" if name.endswith("woff2") else None
        subset.save_font(font, out, o)
        print(name, os.path.getsize(out), "bytes")


# Headings: one wide, heavy cut. A changed font may not be called "Mona" (its reserved name), so it gets its own.
display = instancer.instantiateVariableFont(TTFont(os.path.join(SOURCE, "MonaSans.woff2")), {"wdth": 118, "wght": 800})
names = display["name"]
for name_id, value in {1: "GrowX Display", 2: "ExtraBold", 3: "GrowX Display ExtraBold", 4: "GrowX Display ExtraBold", 6: "GrowXDisplay-ExtraBold"}.items():
    names.setName(value, name_id, 3, 1, 0x409)
for name_id in (16, 17, 21, 22, 25):
    names.removeNames(nameID=name_id)
display["OS/2"].usWeightClass = 800
# No "tnum": its zero is slashed, which looks wrong in a price.
cut(display, ["kern", "ccmp", "locl", "mark", "liga"], "growx-display.ttf", "growx-display.woff2")

# Text: the weights the site uses.
text = instancer.instantiateVariableFont(TTFont(os.path.join(SOURCE, "Inter.woff2")), {"wght": (400, 400, 800)})
cut(text, ["kern", "ccmp", "locl", "mark", "mkmk", "tnum"], "inter-text.woff2")
for weight in (500, 700):
    cut(instancer.instantiateVariableFont(TTFont(os.path.join(SOURCE, "Inter.woff2")), {"wght": weight}), ["kern", "ccmp"], f"inter-{weight}.ttf")
