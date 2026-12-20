/**
 * One cover illustration per post, keyed by slug (a post without one falls back to its category's motif in
 * cover-art.tsx). Each `front` layer is the illustration itself: solid white with pink accents and a little ink. Each
 * `back` layer adds faint rings, dots and ghosted copies behind it for depth and the hover parallax. Every slug here
 * also needs a description in cover-alts.ts for its alt text (tests/post-cover.test.ts checks the two lists match).
 */
import {
  Arrowhead, Avatar, Badge, Bar, CalendarPage, Clock, Dots, INK, PINK, PostCard, Rings, Strokes, WHITE,
  arcD, at, between, bubbleD, checkD, gearD, heartD, n, polar, sparkleD, starD, tipD, topD,
  type Motif, type Pt, type Rng,
} from "@/components/blog/cover-kit";

const line = (pts: Pt[]) => `M${pts.map(at).join("L")}`;

/** A puzzle piece: a square of side 14s from (x, y) with knobs on its top and right edges. */
const puzzleD = (x: number, y: number, s: number) =>
  `M${x} ${y}H${n(x + 5 * s)}A${n(3 * s)} ${n(3 * s)} 0 1 1 ${n(x + 9 * s)} ${y}H${n(x + 14 * s)}V${n(y + 5 * s)}A${n(3 * s)} ${n(3 * s)} 0 1 1 ${n(x + 14 * s)} ${n(y + 9 * s)}V${n(y + 14 * s)}H${x}Z`;

/** A scalloped seal (the verified badge shape). */
function scallopD(cx: number, cy: number, R: number, bumps: number) {
  const pts = Array.from({ length: bumps }, (_, i) => polar(cx, cy, R, (360 / bumps) * i - 90));
  const r = n(R * Math.sin(Math.PI / bumps) * 1.15);
  return `M${at(pts[0])}${pts.map((_, i) => `A${r} ${r} 0 0 1 ${at(pts[(i + 1) % bumps])}`).join("")}Z`;
}

/** The repost loop: an arrow up the left side and along the bottom, another along the top and down the right side. */
const repostD = (x: number, y: number, w: number, h: number, r: number, gap: number) =>
  `M${x - w} ${y - h}V${y + h - r}Q${x - w} ${y + h} ${x - w + r} ${y + h}H${x + gap}M${x - gap} ${y - h}H${x + w - r}Q${x + w} ${y - h} ${x + w} ${y - h + r}V${y + h}`;

/** A ghost: a dome on top, three rounded feet below. */
function ghostD(x: number, y: number, w: number, h: number) {
  const [r, s] = [w / 2, w / 6];
  let d = `M${x} ${y + r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h}`;
  for (let i = 0; i < 6; i++) d += `Q${n(x + w - s * (i + 0.5))} ${n(y + h + (i % 2 ? -12 : 12))} ${n(x + w - s * (i + 1))} ${y + h}`;
  return `${d}Z`;
}

/** An almond eye outline from (x1, y) to (x2, y), bulging by k above and below. */
const eyeD = (x1: number, x2: number, y: number, k: number) => `M${x1} ${y}Q${n((x1 + x2) / 2)} ${y - k} ${x2} ${y}Q${n((x1 + x2) / 2)} ${y + k} ${x1} ${y}Z`;

/* Guides */

const moreFollowers: Motif = () => ({
  back: (
    <>
      <Rings x={140} y={80} rs={[50, 72]} />
      <Avatar x={52} y={44} r={13} o={0.25} />
      <Avatar x={34} y={104} r={9} o={0.18} />
      <Avatar x={290} y={106} r={11} o={0.2} />
      <Avatar x={244} y={124} r={7} o={0.15} />
    </>
  ),
  front: (
    <>
      <Strokes w={4.5}>
        <path d="M26 120L84 100L124 108L196 68L226 76L262 40" />
      </Strokes>
      <Arrowhead x={262} y={40} />
      <Avatar x={100} y={90} r={22} ring={PINK} />
      <Avatar x={182} y={92} r={20} ring={PINK} />
      <Avatar x={140} y={80} r={29} tone="pink" ring={WHITE} />
      <Badge x={165} y={55} r={12} glyph="plus" />
    </>
  ),
});

const inactiveAccounts: Motif = () => ({
  back: (
    <>
      <rect x={58} y={22} width={178} height={74} rx={14} fill={WHITE} fillOpacity={0.1} />
      <Rings x={240} y={40} rs={[30, 50]} />
      <Dots pts={[[34, 34, 2], [292, 96, 2.5], [28, 108, 1.5], [282, 128, 1.5], [206, 14, 1.5]]} o={0.5} />
    </>
  ),
  front: (
    <>
      <rect x={72} y={36} width={178} height={74} rx={14} fill={WHITE} fillOpacity={0.3} stroke={WHITE} strokeOpacity={0.75} strokeWidth={2} strokeDasharray="6 5" />
      <Avatar x={108} y={73} r={22} tone="dim" o={0.75} />
      <Bar x={140} y={60} w={78} h={8} fill={WHITE} o={0.6} />
      <Bar x={140} y={76} w={54} fill={WHITE} o={0.4} />
      <Bar x={140} y={90} w={66} fill={WHITE} o={0.4} />
      <Badge x={240} y={40} r={18}>
        <circle cx={237} cy={42} r={10} fill={WHITE} />
        <circle cx={241} cy={38} r={9} fill={PINK} />
      </Badge>
      <g fill={WHITE}>
        <path d={sparkleD(274, 20, 5)} />
        <path d={sparkleD(278, 58, 3.5)} />
      </g>
    </>
  ),
});

const chromeExtensions: Motif = () => ({
  back: (
    <>
      <rect x={54} y={16} width={178} height={98} rx={12} fill={WHITE} fillOpacity={0.12} />
      <rect x={68} y={4} width={178} height={98} rx={12} fill={WHITE} fillOpacity={0.06} />
      <path d={puzzleD(14, 98, 1.4)} fill={WHITE} fillOpacity={0.18} />
      <path d={puzzleD(278, 108, 1.1)} fill={WHITE} fillOpacity={0.14} />
    </>
  ),
  front: (
    <>
      <rect x={40} y={30} width={178} height={96} rx={12} fill={WHITE} />
      <circle cx={56} cy={44} r={3.5} fill={PINK} />
      <circle cx={68} cy={44} r={3.5} fill={INK} fillOpacity={0.2} />
      <circle cx={80} cy={44} r={3.5} fill={INK} fillOpacity={0.2} />
      <rect x={92} y={38} width={84} height={12} rx={6} fill={INK} fillOpacity={0.08} />
      <path d="M40 58H218" stroke={INK} strokeOpacity={0.08} strokeWidth={1.5} />
      <circle cx={64} cy={78} r={8} fill={INK} fillOpacity={0.14} />
      <Bar x={78} y={72} w={64} o={0.2} />
      <Bar x={56} y={94} w={120} o={0.1} />
      <Bar x={56} y={106} w={86} o={0.1} />
      <path d={puzzleD(194, 42, 3.2)} fill={PINK} stroke={WHITE} strokeWidth={3.5} strokeLinejoin="round" />
    </>
  ),
});

const growthPlan: Motif = () => {
  const weeks = [53, 71, 89, 107];
  /** Days `from` to `to` of a week row: dashes 18 long with 4 gaps make the seven day cells. */
  const days = (y: number, from: number, to: number) => `M${57 + from * 22} ${y}H${57 + to * 22 - 4}`;
  return {
    back: (
      <>
        <rect x={58} y={8} width={176} height={104} rx={14} fill={WHITE} fillOpacity={0.1} />
        <Rings x={282} y={52} rs={[22, 40]} />
        <Dots pts={[[24, 36, 3], [30, 108, 2], [292, 120, 2.5]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <rect x={44} y={20} width={176} height={104} rx={14} fill={WHITE} />
        <g strokeDasharray="18 4">
          <path d={days(33, 0, 7)} stroke={INK} strokeOpacity={0.18} strokeWidth={5} />
          {weeks.map((y, i) => (
            <path key={y} d={days(y, 0, i === 3 ? 4 : 7)} stroke={PINK} strokeWidth={14} />
          ))}
          <path d={days(107, 4, 7)} stroke={INK} strokeOpacity={0.08} strokeWidth={14} />
        </g>
        {weeks.slice(0, 3).map((y) => (
          <Badge key={y} x={220} y={y} r={8} glyph="check" />
        ))}
        <Strokes w={4.5}>
          <path d="M230 114C254 110 264 72 280 56" />
        </Strokes>
        <Arrowhead x={280} y={56} s={0.85} />
      </>
    ),
  };
};

const toolComparison: Motif = () => {
  const cards = [52, 128, 204];
  return {
    back: (
      <Strokes o={0.18} dash="3 6" w={2}>
        <path d="M24 80H296M24 94H296M24 108H296" />
      </Strokes>
    ),
    front: (
      <>
        {cards.map((x) => {
          const hot = x === 128;
          const y = hot ? 20 : 34;
          return (
            <g key={x}>
              <rect x={x} y={y} width={64} height={hot ? 108 : 88} rx={12} fill={hot ? PINK : WHITE} stroke={hot ? WHITE : undefined} strokeWidth={hot ? 3 : undefined} />
              <circle cx={x + 32} cy={y + 18} r={hot ? 10 : 9} fill={hot ? WHITE : INK} fillOpacity={hot ? undefined : 0.14} />
              <Bar x={x + 16} y={y + 34} w={32} fill={hot ? WHITE : INK} o={hot ? 0.9 : 0.2} />
              {[80, 94, 108].map((ry) =>
                hot ? (
                  <g key={ry}>
                    <path d={checkD(x + 15, ry, 4)} fill="none" stroke={WHITE} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
                    <Bar x={x + 25} y={ry - 3} w={26} fill={WHITE} o={0.7} />
                  </g>
                ) : (
                  <g key={ry}>
                    <circle cx={x + 15} cy={ry} r={3} fill={INK} fillOpacity={0.2} />
                    <Bar x={x + 25} y={ry - 3} w={26} o={0.1} />
                  </g>
                ),
              )}
            </g>
          );
        })}
        <Badge x={190} y={22} r={11} fill={WHITE}>
          <path d={starD(190, 22.5, 7)} fill={PINK} />
        </Badge>
      </>
    ),
  };
};

const getVerified: Motif = () => ({
  back: (
    <>
      <Rings x={160} y={70} rs={[58, 78, 100]} />
      <path d={scallopD(160, 70, 50, 12)} fill={WHITE} fillOpacity={0.1} />
    </>
  ),
  front: (
    <>
      <path d={scallopD(160, 70, 38, 12)} fill={PINK} stroke={WHITE} strokeWidth={3.5} strokeLinejoin="round" />
      <path d={checkD(160, 70, 16)} fill="none" stroke={WHITE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      <g fill={WHITE}>
        <path d={sparkleD(96, 38, 9)} />
        <path d={sparkleD(226, 102, 7)} />
        <path d={sparkleD(230, 36, 4.5)} />
        <path d={sparkleD(88, 100, 4)} />
      </g>
    </>
  ),
});

const findNiche: Motif = () => ({
  back: (
    <>
      <Rings x={150} y={72} rs={[60, 80]} />
      <Dots pts={[[40, 30, 4], [278, 36, 3], [290, 116, 5], [26, 120, 3], [222, 128, 2.5], [100, 12, 2.5]]} o={0.25} />
    </>
  ),
  front: (
    <>
      <circle cx={150} cy={72} r={46} fill={WHITE} />
      <circle cx={150} cy={72} r={34} fill={PINK} />
      <circle cx={150} cy={72} r={22} fill={WHITE} />
      <circle cx={150} cy={72} r={10} fill={PINK} />
      <g transform="translate(150 72) rotate(-32)">
        <path d="M0 0H92" stroke={INK} strokeWidth={4} strokeLinecap="round" />
        <path d="M72 0L84 -10H94L82 0L94 10H84Z" fill={PINK} stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
      </g>
      <circle cx={58} cy={40} r={7} fill={WHITE} />
      <circle cx={70} cy={106} r={5} fill={PINK} stroke={WHITE} strokeWidth={2} />
      <circle cx={244} cy={100} r={6} fill={WHITE} />
      <circle cx={262} cy={70} r={4} fill={PINK} stroke={WHITE} strokeWidth={2} />
      <circle cx={84} cy={22} r={4} fill={WHITE} />
    </>
  ),
});

const followList: Motif = (r: Rng) => {
  const rows = [52, 72, 92, 112];
  return {
    back: (
      <>
        <rect x={98} y={24} width={124} height={110} rx={12} fill={WHITE} fillOpacity={0.14} transform="rotate(7 160 79)" />
        <rect x={98} y={24} width={124} height={110} rx={12} fill={WHITE} fillOpacity={0.07} transform="rotate(14 160 79)" />
        <Dots pts={[[50, 40, 3], [64, 104, 2], [270, 36, 2.5], [282, 92, 3]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <rect x={98} y={24} width={124} height={110} rx={12} fill={WHITE} />
        <rect x={136} y={16} width={48} height={16} rx={6} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
        {rows.map((y, i) => (
          <g key={y}>
            {i < 3 ? (
              <>
                <rect x={112} y={y - 6} width={12} height={12} rx={3.5} fill={PINK} />
                <path d={checkD(118, y, 3.6)} fill="none" stroke={WHITE} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
              </>
            ) : (
              <rect x={113} y={y - 5} width={10} height={10} rx={3} fill="none" stroke={INK} strokeOpacity={0.25} strokeWidth={2} />
            )}
            <circle cx={138} cy={y} r={5} fill={INK} fillOpacity={0.18} />
            <Bar x={148} y={y - 3} w={between(r, 36, 58)} o={0.14} />
          </g>
        ))}
        <Badge x={222} y={122} r={12} glyph="plus" />
      </>
    ),
  };
};

const ownLanguage: Motif = () => ({
  back: (
    <>
      <ellipse cx={160} cy={80} rx={100} ry={24} fill="none" stroke={WHITE} strokeOpacity={0.18} strokeWidth={2} transform="rotate(-10 160 80)" />
      <path d={bubbleD(30, 64, 64, 28, 46, 1, 10)} fill={WHITE} fillOpacity={0.1} />
      <Dots pts={[[64, 112, 3], [258, 100, 3.5], [292, 40, 2], [282, 126, 2]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <circle cx={160} cy={80} r={42} fill={WHITE} />
      <Strokes c={PINK} w={2.5}>
        <ellipse cx={160} cy={80} rx={17} ry={42} />
        <path d="M160 38V122M118 80H202M123.6 59H196.4M123.6 101H196.4" />
      </Strokes>
      <path d={bubbleD(40, 12, 94, 38, 72, 1)} fill={WHITE} />
      <Bar x={54} y={24} w={64} o={0.2} />
      <Bar x={54} y={36} w={40} o={0.12} />
      <path d={bubbleD(194, 22, 88, 36, 20, -1)} fill={PINK} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
      <g fill={WHITE}>
        {[212, 224, 236, 248, 260].map((x) => (
          <circle key={x} cx={x} cy={40} r={3} />
        ))}
      </g>
    </>
  ),
});

const firstThousand: Motif = () => ({
  back: (
    <>
      <path d="M150 124L214 70L240 90L276 58L320 100V124Z" fill={WHITE} fillOpacity={0.12} />
      <path d="M0 124V92L36 66L84 124Z" fill={WHITE} fillOpacity={0.1} />
      <Rings x={258} y={30} rs={[12, 24]} o={0.22} />
    </>
  ),
  front: (
    <>
      <path d="M30 124L108 56L136 78L184 30L262 124Z" fill={WHITE} stroke={WHITE} strokeWidth={6} strokeLinejoin="round" />
      <path d="M184 30L262 124H204L172 84Z" fill={INK} fillOpacity={0.08} />
      <Strokes c={PINK} w={4} dash="0.5 9">
        <path d="M92 122C112 108 140 112 150 92C160 74 176 62 182 40" />
      </Strokes>
      <path d="M184 32V6" stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
      <path d="M185 6H212L205 13L212 20H185Z" fill={PINK} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
      <path d="M16 124H304" stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
    </>
  ),
});

const followLimits: Motif = () => {
  const [cx, cy, R] = [160, 106, 64];
  const ticks = Array.from({ length: 9 }, (_, i) => `M${at(polar(cx, cy, 42, 180 + i * 22.5))}L${at(polar(cx, cy, 49, 180 + i * 22.5))}`).join("");
  return {
    back: (
      <>
        <Strokes w={2} o={0.2} dash="2 7">
          <path d={arcD(cx, cy, 86, 180, 360)} />
        </Strokes>
        <Rings x={cx} y={cy} rs={[108]} o={0.08} />
        <Dots pts={[[40, 40, 2.5], [282, 34, 3], [30, 112, 2], [292, 104, 2]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <g fill="none" strokeWidth={14}>
          <path d={arcD(cx, cy, R, 182, 268)} stroke={WHITE} />
          <path d={arcD(cx, cy, R, 272, 318)} stroke={WHITE} strokeOpacity={0.5} />
          <path d={arcD(cx, cy, R, 322, 358)} stroke={WHITE} strokeWidth={19} />
          <path d={arcD(cx, cy, R, 322, 358)} stroke={PINK} strokeWidth={13} />
        </g>
        <Strokes w={2.5} o={0.6}>
          <path d={ticks} />
        </Strokes>
        <Strokes w={5}>
          <path d={`M${cx} ${cy}L${at(polar(cx, cy, 52, 222))}`} />
        </Strokes>
        <circle cx={cx} cy={cy} r={9} fill={INK} stroke={WHITE} strokeWidth={3} />
        <Badge x={92} y={44} r={12} fill={WHITE} glyph="check" mark={PINK} />
      </>
    ),
  };
};

const growthTools: Motif = () => ({
  back: (
    <>
      <path d={gearD(264, 104, 22, 17, 8)} fill={WHITE} fillOpacity={0.14} />
      <path d={gearD(48, 32, 16, 12, 8)} fill={WHITE} fillOpacity={0.12} />
      <Rings x={120} y={72} rs={[52, 70]} />
    </>
  ),
  front: (
    <>
      <path d={gearD(120, 72, 40, 31, 9)} fill={WHITE} stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
      <circle cx={120} cy={72} r={12} fill={INK} stroke={PINK} strokeWidth={4} />
      <g transform="translate(158 124) rotate(-48)">
        <path d="M8 -7H71.4A18 18 0 0 1 103.9 -8.5L93 -5.5V5.5L103.9 8.5A18 18 0 0 1 71.4 7H8A7 7 0 0 1 8 -7Z" fill={PINK} stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
        <circle cx={12} cy={0} r={3} fill={WHITE} />
      </g>
    </>
  ),
});

const followForFollow: Motif = () => ({
  back: (
    <>
      <Rings x={88} y={72} rs={[44, 60]} />
      <Rings x={232} y={72} rs={[44, 60]} />
    </>
  ),
  front: (
    <>
      <Avatar x={88} y={72} r={32} />
      <Avatar x={232} y={72} r={32} tone="pink" ring={WHITE} />
      <Strokes w={4.5}>
        <path d="M128 54Q160 30 192 54" />
        <path d={tipD(193, 54.5, 37, 10)} />
        <path d="M192 90Q160 114 128 90" />
        <path d={tipD(127, 89.5, 217, 10)} />
      </Strokes>
    </>
  ),
});

const shadowban: Motif = () => {
  const ghost = ghostD(112, 24, 76, 86);
  return {
    back: (
      <>
        <path d={ghost} fill={WHITE} fillOpacity={0.14} transform="translate(-48 18) scale(0.8)" />
        <path d={ghost} fill={WHITE} fillOpacity={0.07} transform="translate(-80 34) scale(0.6)" />
        <Dots pts={[[250, 96, 3], [276, 120, 2], [232, 124, 1.5], [290, 70, 2]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <path d={ghost} fill={WHITE} />
        <g fill={INK}>
          <ellipse cx={137} cy={62} rx={5.5} ry={8} />
          <ellipse cx={163} cy={62} rx={5.5} ry={8} />
          <ellipse cx={150} cy={84} rx={5} ry={4} fillOpacity={0.4} />
        </g>
        <circle cx={212} cy={36} r={19} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
        <path d={eyeD(198, 226, 36, 13)} fill={WHITE} />
        <circle cx={212} cy={36} r={4} fill={PINK} />
        <path d="M201 47L223 25" stroke={PINK} strokeWidth={6} strokeLinecap="round" />
        <path d="M201 47L223 25" stroke={WHITE} strokeWidth={2.5} strokeLinecap="round" />
      </>
    ),
  };
};

const bioIdeas: Motif = () => ({
  back: (
    <>
      <rect x={70} y={12} width={190} height={104} rx={14} fill={WHITE} fillOpacity={0.12} />
      <Dots pts={[[30, 40, 3], [286, 28, 2.5], [296, 110, 3], [36, 112, 2]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <rect x={56} y={22} width={190} height={106} rx={14} fill={WHITE} />
      <path d={topD(59, 25, 184, 28, 11)} fill={PINK} />
      <circle cx={94} cy={56} r={22} fill={WHITE} />
      <Avatar x={94} y={56} r={18} tone="dim" />
      <Bar x={72} y={84} w={70} h={8} o={0.26} />
      <Bar x={150} y={85} w={34} o={0.1} />
      <Bar x={72} y={98} w={150} o={0.12} />
      <Bar x={72} y={110} w={92} fill={PINK} o={0.9} />
      <g transform="translate(166 113) rotate(-52)">
        <path d="M0 0L12 -6H58A6 6 0 0 1 58 6H12Z" fill={PINK} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M0 0L5 -2.5V2.5Z" fill={INK} />
        <path d="M48 -6V6" stroke={WHITE} strokeWidth={2} />
      </g>
    </>
  ),
});

const marketingStrategy: Motif = () => ({
  back: (
    <>
      <Strokes w={2.5} o={0.14}>
        <path d={arcD(180, 66, 76, -40, 40)} />
        <path d={arcD(180, 66, 98, -40, 40)} />
      </Strokes>
      <Dots pts={[[40, 34, 3], [56, 112, 2.5], [290, 22, 2], [300, 116, 2.5]]} o={0.3} />
    </>
  ),
  front: (
    <g transform="rotate(-12 150 72)">
      <rect x={112} y={86} width={15} height={26} rx={5} fill={WHITE} transform="rotate(-14 119 99)" />
      <path d="M92 62L170 34V112L92 84Z" fill={WHITE} stroke={WHITE} strokeWidth={4} strokeLinejoin="round" />
      <rect x={78} y={60} width={16} height={26} rx={6} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
      <ellipse cx={170} cy={73} rx={9} ry={40} fill={PINK} stroke={WHITE} strokeWidth={3} />
      <Strokes w={4.5}>
        <path d={arcD(178, 73, 24, -36, 36)} />
      </Strokes>
      <Strokes w={4} o={0.7}>
        <path d={arcD(178, 73, 38, -36, 36)} />
      </Strokes>
      <Strokes w={3.5} o={0.45}>
        <path d={arcD(178, 73, 52, -36, 36)} />
      </Strokes>
    </g>
  ),
});

const personalBrand: Motif = () => ({
  back: (
    <>
      <Dots pts={[[100, 30, 2], [226, 34, 2.5], [250, 76, 2], [84, 84, 1.8], [208, 14, 1.5], [270, 50, 1.5]]} o={0.5} />
      <Avatar x={34} y={122} r={15} o={0.2} />
      <Avatar x={70} y={130} r={12} o={0.16} />
      <Avatar x={250} y={130} r={12} o={0.16} />
      <Avatar x={286} y={122} r={15} o={0.2} />
    </>
  ),
  front: (
    <>
      <path d="M147 10H173L224 118H96Z" fill={WHITE} fillOpacity={0.2} />
      <ellipse cx={160} cy={118} rx={64} ry={11} fill={WHITE} fillOpacity={0.35} />
      <path d="M160 -20V-8" stroke={WHITE} strokeWidth={3} />
      <rect x={146} y={-8} width={28} height={16} rx={4} fill={INK} stroke={WHITE} strokeWidth={2.5} />
      <rect x={143} y={6} width={34} height={6} rx={3} fill={WHITE} />
      <Avatar x={160} y={76} r={29} />
      <Badge x={185} y={51} r={13}>
        <path d={starD(185, 51.5, 8)} fill={WHITE} />
      </Badge>
    </>
  ),
});

const buildInPublic: Motif = () => {
  const bricks: Pt[] = [[74, 94], [118, 94], [162, 94], [206, 94], [96, 72], [140, 72], [184, 72], [118, 50]];
  return {
    back: (
      <>
        <rect x={162} y={50} width={40} height={18} rx={5} fill="none" stroke={WHITE} strokeOpacity={0.45} strokeWidth={2} strokeDasharray="4 4" />
        <rect x={140} y={28} width={40} height={18} rx={5} fill="none" stroke={WHITE} strokeOpacity={0.25} strokeWidth={2} strokeDasharray="4 4" />
        <Dots pts={[[40, 40, 3], [270, 30, 2.5], [30, 104, 2], [286, 100, 3]]} o={0.3} />
      </>
    ),
    front: (
      <>
        {bricks.map(([x, y]) => (
          <rect key={`${x} ${y}`} x={x} y={y} width={40} height={18} rx={5} fill={WHITE} />
        ))}
        <rect x={168} y={22} width={40} height={18} rx={5} fill={PINK} stroke={WHITE} strokeWidth={2.5} transform="rotate(-10 188 31)" />
        <Strokes w={2.5} o={0.7}>
          <path d="M172 14l-3 -6M188 11V4M204 14l3 -6" />
        </Strokes>
        <rect x={74} y={122} width={172} height={8} rx={4} fill={WHITE} fillOpacity={0.3} />
        <rect x={74} y={122} width={116} height={8} rx={4} fill={WHITE} />
        <circle cx={190} cy={126} r={6} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
      </>
    ),
  };
};

const growOnX: Motif = () => ({
  back: (
    <>
      <Rings x={160} y={62} rs={[46, 66]} />
      <Dots pts={[[96, 40, 2.5], [232, 28, 2], [72, 92, 2], [254, 124, 2.5]]} o={0.35} />
    </>
  ),
  front: (
    <>
      <Strokes w={4.5}>
        <path d="M160 92C160 76 156 62 160 44" />
      </Strokes>
      <path d="M158 72C144 76 126 70 120 52C138 46 154 54 158 72Z" fill={WHITE} />
      <path d="M161 58C164 40 180 30 200 32C198 52 182 60 161 58Z" fill={WHITE} />
      <Strokes c={PINK} w={2}>
        <path d="M155 69C146 64 136 60 127 55M164 55C174 50 184 42 194 37" />
      </Strokes>
      <circle cx={160} cy={42} r={5} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
      <path d="M134 100H186L180 128H140Z" fill={PINK} stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
      <rect x={126} y={88} width={68} height={14} rx={5} fill={PINK} stroke={WHITE} strokeWidth={3} />
      <Strokes w={3.5}>
        <path d="M212 118L230 104L244 110L268 86" />
      </Strokes>
      <Arrowhead x={268} y={86} s={0.7} />
    </>
  ),
});

const algorithm: Motif = () => {
  const ins: Pt[] = [[38, 34], [38, 70], [38, 106]];
  const mid: Pt[] = [[84, 50], [84, 90]];
  const out: Pt = [128, 70];
  const links = [...ins.flatMap((a) => mid.map((b) => `M${at(a)}L${at(b)}`)), ...mid.map((b) => `M${at(b)}L${at(out)}`)].join("");
  return {
    back: (
      <>
        <Strokes w={1.5} o={0.16}>
          <path d="M16 20L38 34M16 120L38 106M60 14L84 50M60 126L84 90" />
        </Strokes>
        <rect x={190} y={8} width={110} height={30} rx={10} fill={WHITE} fillOpacity={0.1} />
        <Dots pts={[[16, 20, 3], [16, 120, 3], [60, 14, 2.5], [60, 126, 2.5]]} o={0.25} />
      </>
    ),
    front: (
      <>
        <Strokes w={2} o={0.55}>
          <path d={links} />
        </Strokes>
        {[...ins, ...mid].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={7} fill={WHITE} />
        ))}
        <circle cx={out[0]} cy={out[1]} r={10} fill={PINK} stroke={WHITE} strokeWidth={3} />
        <Strokes w={4}>
          <path d="M144 70H162" />
          <path d={tipD(164, 70, 0, 8)} />
        </Strokes>
        {[18, 56, 94].map((y, i) => (
          <PostCard key={y} x={176} y={y} w={110} h={30} lines={0} dot={i ? INK : PINK} />
        ))}
        <Badge x={286} y={33} r={10}>
          <path d={tipD(286, 29, -90, 6)} fill="none" stroke={WHITE} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </Badge>
        <Badge x={286} y={109} r={10} fill={WHITE}>
          <path d={tipD(286, 113, 90, 6)} fill="none" stroke={INK} strokeOpacity={0.5} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        </Badge>
      </>
    ),
  };
};

const goViral: Motif = () => ({
  back: (
    <>
      <Dots pts={[[60, 124, 9], [92, 116, 7], [120, 106, 5]]} o={0.16} />
      <Dots pts={[[40, 36, 2], [262, 110, 2.5], [292, 64, 2], [150, 20, 1.5]]} o={0.4} />
      <Rings x={200} y={40} rs={[40, 60]} />
    </>
  ),
  front: (
    <>
      <Strokes w={3} dash="1 8">
        <path d="M18 134C50 132 84 126 114 114" />
      </Strokes>
      <g transform="translate(172 64) rotate(45) scale(1.3)">
        <path d="M-8 22Q0 52 8 22Z" fill={PINK} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M-3.5 22Q0 38 3.5 22Z" fill={WHITE} />
        <path d="M-12 2L-26 22L-24 30L-11 20ZM12 2L26 22L24 30L11 20Z" fill={PINK} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M0 -42C16 -28 17 -4 12 22H-12C-17 -4 -16 -28 0 -42Z" fill={WHITE} />
        <circle cx={0} cy={-12} r={8} fill={PINK} stroke={INK} strokeOpacity={0.15} strokeWidth={3} />
      </g>
      <g fill={WHITE}>
        <path d={sparkleD(236, 100, 7)} />
        <path d={sparkleD(112, 34, 6)} />
        <path d={sparkleD(266, 30, 4)} />
      </g>
    </>
  ),
});

const hashtags: Motif = () => {
  const chips: [number, number, number][] = [[22, 24, 58], [240, 22, 52], [28, 98, 50], [236, 100, 62]];
  return {
    back: (
      <>
        <Strokes w={16} o={0.08}>
          <path d="M194 14L178 132M240 14L224 132M150 52H266M144 98H260" />
        </Strokes>
        <Dots pts={[[100, 14, 2.5], [216, 128, 2], [300, 70, 2], [16, 68, 2]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <Strokes w={13}>
          <path d="M148 26L136 116M188 26L176 116M106 88H208" />
        </Strokes>
        <path d="M114 54H216" stroke={WHITE} strokeWidth={19} strokeLinecap="round" />
        <path d="M114 54H216" stroke={PINK} strokeWidth={12} strokeLinecap="round" />
        {chips.map(([x, y, w]) => (
          <g key={x}>
            <rect x={x} y={y} width={w} height={18} rx={9} fill={WHITE} />
            <circle cx={x + 10} cy={y + 9} r={4} fill={PINK} />
            <Bar x={x + 18} y={y + 6} w={w - 26} />
          </g>
        ))}
      </>
    ),
  };
};

const pinnedTweet: Motif = () => ({
  back: (
    <>
      <rect x={88} y={36} width={150} height={88} rx={12} fill={WHITE} fillOpacity={0.14} transform="rotate(5 163 80)" />
      <rect x={88} y={36} width={150} height={88} rx={12} fill={WHITE} fillOpacity={0.07} transform="rotate(11 163 80)" />
      <Dots pts={[[40, 40, 3], [56, 110, 2], [280, 34, 2.5], [286, 104, 3]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <g transform="rotate(-4 163 80)">
        <rect x={88} y={36} width={150} height={88} rx={12} fill={WHITE} />
        <circle cx={106} cy={56} r={9} fill={PINK} />
        <Bar x={122} y={50} w={60} o={0.22} />
        <Bar x={122} y={60} w={34} h={5} o={0.1} />
        <Bar x={100} y={76} w={124} o={0.12} />
        <Bar x={100} y={88} w={96} o={0.12} />
        <rect x={100} y={100} width={124} height={14} rx={5} fill={INK} fillOpacity={0.07} />
      </g>
      <g transform="translate(180 33) rotate(28)">
        <path d="M0 7V30" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d="M-9 -17L-6 -2H6L9 -17Z" fill={PINK} stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
        <rect x={-19} y={-4} width={38} height={10} rx={5} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
        <rect x={-15} y={-30} width={30} height={13} rx={6.5} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
      </g>
    </>
  ),
});

/* Create */

const scheduleTweets: Motif = () => ({
  back: (
    <>
      <PostCard x={226} y={12} w={84} h={24} lines={0} o={0.18} />
      <PostCard x={236} y={40} w={84} h={24} lines={0} o={0.1} />
      <Rings x={208} y={90} rs={[44, 60]} />
    </>
  ),
  front: (
    <>
      <CalendarPage x={56} y={28} w={118} h={94} rings={[32, 86]} />
      {[0, 1, 2].flatMap((row) =>
        [0, 1, 2, 3].map((col) => (
          <rect key={`${row}${col}`} x={70 + col * 24} y={62 + row * 18} width={16} height={11} rx={3} fill={row === 1 && col === 2 ? PINK : INK} fillOpacity={row === 1 && col === 2 ? undefined : 0.1} />
        )),
      )}
      <Clock x={208} y={90} r={34} hour={300} minute={60} />
    </>
  ),
});

const bestTime: Motif = () => {
  const heat = [0.18, 0.22, 0.3, 0.45, 0.7, 1, 0.75, 0.5, 0.35, 0.28, 0.22, 0.18];
  const hot = 5;
  const seg = (i: number) => arcD(160, 70, 50, i * 30 - 90 + 3, i * 30 - 90 + 27);
  return {
    back: (
      <>
        <Rings x={160} y={70} rs={[70, 90]} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={26 + (i % 2) * 18} y={34 + Math.floor(i / 2) * 18} width={13} height={13} rx={3} fill={WHITE} fillOpacity={0.08 + (i % 3) * 0.05} />
        ))}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect key={i} x={262 + (i % 2) * 18} y={52 + Math.floor(i / 2) * 18} width={13} height={13} rx={3} fill={WHITE} fillOpacity={0.08 + (i % 3) * 0.05} />
        ))}
      </>
    ),
    front: (
      <>
        <g fill="none" strokeWidth={13}>
          {heat.map((h, i) => (i === hot ? null : <path key={i} d={seg(i)} stroke={WHITE} strokeOpacity={h} />))}
          <path d={seg(hot)} stroke={WHITE} strokeWidth={18} />
          <path d={seg(hot)} stroke={PINK} strokeWidth={12} />
        </g>
        <Clock x={160} y={70} r={32} hour={120} minute={165} />
        <path d={sparkleD(218, 124, 6)} fill={WHITE} />
      </>
    ),
  };
};

const writeThread: Motif = (r: Rng) => {
  const ys = [12, 52, 92];
  return {
    back: (
      <>
        <Strokes w={3} o={0.3} dash="1 7">
          <path d="M96 124V170" />
        </Strokes>
        <rect x={114} y={134} width={156} height={34} rx={10} fill={WHITE} fillOpacity={0.12} />
        <Dots pts={[[40, 30, 3], [52, 96, 2], [292, 40, 2.5], [296, 108, 2]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <Strokes w={3}>
          <path d="M96 28V108" />
        </Strokes>
        {ys.map((y, i) => (
          <g key={y}>
            <rect x={114} y={y} width={156} height={34} rx={10} fill={WHITE} />
            <Bar x={126} y={y + 9} w={i ? between(r, 96, 124) : 100} fill={i ? INK : PINK} o={i ? 0.16 : 0.95} />
            <Bar x={126} y={y + 20} w={between(r, 56, 96)} o={0.1} />
            <Avatar x={96} y={y + 17} r={12} tone={i ? "white" : "pink"} ring={WHITE} />
          </g>
        ))}
      </>
    ),
  };
};

const contentCalendar: Motif = () => {
  const col = (c: number) => n(56 + c * 29.7);
  const chips: [number, number, boolean][] = [[0, 0, true], [2, 0, false], [5, 0, true], [1, 1, false], [3, 1, true], [6, 1, false], [0, 2, false], [2, 2, true], [4, 2, true], [6, 2, true]];
  return {
    back: (
      <>
        <rect x={62} y={14} width={220} height={104} rx={14} fill={WHITE} fillOpacity={0.12} />
        <rect x={74} y={4} width={220} height={104} rx={14} fill={WHITE} fillOpacity={0.06} />
      </>
    ),
    front: (
      <>
        <CalendarPage x={50} y={24} w={220} h={104} band={22} rings={[40, 110, 180]} />
        <path d={`${[1, 2, 3, 4, 5, 6].map((c) => `M${col(c)} 52V122`).join("")}M56 76H264M56 100H264`} stroke={INK} strokeOpacity={0.08} strokeWidth={1.5} />
        {chips.map(([c, row, hot]) => (
          <Bar key={`${c}${row}`} x={col(c) + 5} y={60 + row * 24} w={19.7} h={8} fill={hot ? PINK : INK} o={hot ? 1 : 0.3} />
        ))}
      </>
    ),
  };
};

const repurpose: Motif = () => {
  const [cx, cy, R] = [160, 74, 21];
  const end1 = polar(cx, cy, R, 330);
  const end2 = polar(cx, cy, R, 150);
  return {
    back: (
      <>
        <Rings x={cx} y={cy} rs={[34, 50]} />
        <rect x={210} y={36} width={78} height={26} rx={8} fill={WHITE} fillOpacity={0.12} transform="translate(10 -8)" />
        <rect x={30} y={18} width={66} height={98} rx={8} fill={WHITE} fillOpacity={0.1} />
      </>
    ),
    front: (
      <>
        <path d="M50 26H92L110 44V118Q110 124 104 124H50Q44 124 44 118V32Q44 26 50 26Z" fill={WHITE} />
        <path d="M92 26V40Q92 44 96 44H110Z" fill={INK} fillOpacity={0.15} />
        <Bar x={54} y={38} w={28} fill={PINK} o={0.9} />
        {[56, 68, 80, 92, 104].map((y, i) => (
          <Bar key={y} x={54} y={y} w={[46, 40, 46, 30, 42][i]} o={0.12} />
        ))}
        <Strokes w={4.5}>
          <path d={arcD(cx, cy, R, 200, 330)} />
          <path d={tipD(end1[0], end1[1], 60, 8)} />
          <path d={arcD(cx, cy, R, 20, 150)} />
          <path d={tipD(end2[0], end2[1], 240, 8)} />
        </Strokes>
        {[22, 58, 94].map((y) => (
          <g key={y}>
            <rect x={206} y={y} width={78} height={26} rx={8} fill={WHITE} />
            <Bar x={232} y={y + 10} w={42} o={0.14} />
          </g>
        ))}
        <Strokes c={PINK} w={2.5}>
          <path d="M219 35V107" />
        </Strokes>
        <g fill={PINK}>
          {[35, 71, 107].map((y) => (
            <circle key={y} cx={219} cy={y} r={6} />
          ))}
        </g>
      </>
    ),
  };
};

const tweetIdeas: Motif = () => ({
  back: (
    <>
      <Rings x={160} y={60} rs={[50, 70]} />
      <PostCard x={18} y={70} w={78} h={40} lines={1} o={0.16} />
      <PostCard x={226} y={24} w={78} h={40} lines={1} o={0.16} />
    </>
  ),
  front: (
    <>
      <Strokes w={4.5}>
        <path d={[-150, -120, -90, -60, -30].map((a) => `M${at(polar(160, 60, 41, a))}L${at(polar(160, 60, 52, a))}`).join("")} />
      </Strokes>
      <path d="M147.3 87.2A30 30 0 1 1 172.7 87.2L170 98H150Z" fill={WHITE} />
      <path d={sparkleD(160, 62, 13)} fill={PINK} />
      <rect x={147} y={98} width={26} height={8} rx={4} fill={INK} stroke={WHITE} strokeWidth={2} />
      <rect x={149} y={107} width={22} height={7} rx={3.5} fill={INK} stroke={WHITE} strokeWidth={2} />
      <path d={sparkleD(100, 32, 7)} fill={WHITE} />
      <path d={sparkleD(222, 100, 6)} fill={WHITE} />
      <path d={sparkleD(232, 70, 3.5)} fill={WHITE} />
    </>
  ),
});

const hooks: Motif = () => ({
  back: (
    <>
      <rect x={76} y={58} width={150} height={70} rx={12} fill={WHITE} fillOpacity={0.12} transform="rotate(4 150 92) translate(14 -4)" />
      <Strokes w={2} o={0.2}>
        <path d="M14 124Q30 116 46 124T78 124M238 120Q254 112 270 120T302 120" />
      </Strokes>
      <Dots pts={[[40, 40, 3], [270, 36, 2.5], [292, 84, 2]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <g transform="rotate(-5 150 92)">
        <rect x={76} y={58} width={150} height={70} rx={12} fill={WHITE} />
        <circle cx={146} cy={67} r={3.5} fill={INK} fillOpacity={0.3} />
        <Bar x={90} y={80} w={104} h={8} fill={PINK} o={0.95} />
        <Bar x={90} y={96} w={122} o={0.12} />
        <Bar x={90} y={108} w={82} o={0.12} />
      </g>
      <Strokes w={2.5} o={0.85}>
        <path d="M162 -14V6" />
      </Strokes>
      <circle cx={162} cy={12} r={6} fill="none" stroke={WHITE} strokeWidth={3.5} />
      <Strokes w={7.5}>
        <path d="M162 18V50A17 17 0 0 1 128 50V44" />
      </Strokes>
      <path d="M124.8 45L128 18L131.2 45ZM130 28L139 41L130.4 37Z" fill={WHITE} stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
      <path d={sparkleD(254, 52, 6)} fill={WHITE} />
      <path d={sparkleD(56, 74, 4.5)} fill={WHITE} />
    </>
  ),
});

const howOften: Motif = () => {
  const week = [2, 2, 3, 2, 2, 1, 1];
  return {
    back: (
      <>
        <Strokes w={2} o={0.22} dash="2 6">
          <path d={arcD(96, 112, 74, 240, 300)} />
        </Strokes>
        <Strokes w={1.5} o={0.14}>
          <path d="M150 50H292M150 68H292M150 86H292M150 104H292" />
        </Strokes>
      </>
    ),
    front: (
      <>
        <path d="M66 122L84 32Q86 26 92 26H100Q106 26 108 32L126 122Z" fill={WHITE} />
        <rect x={60} y={116} width={72} height={10} rx={5} fill={WHITE} stroke={PINK} strokeWidth={2} />
        <Strokes c={INK} w={1.5} o={0.25}>
          <path d="M96 40V100" />
        </Strokes>
        <Strokes c={INK} w={3.5}>
          <path d="M96 108L120 46" />
        </Strokes>
        <rect x={107} y={60} width={14} height={10} rx={2.5} fill={PINK} transform="rotate(21 114 65)" />
        <circle cx={96} cy={108} r={4} fill={PINK} />
        {week.map((k, d) =>
          Array.from({ length: k }, (_, j) => <circle key={`${d}${j}`} cx={164 + d * 20} cy={104 - j * 18} r={6} fill={d === 2 && j === 2 ? PINK : WHITE} stroke={d === 2 && j === 2 ? WHITE : undefined} strokeWidth={d === 2 && j === 2 ? 2.5 : undefined} />),
        )}
        <Strokes w={2.5} o={0.6}>
          <path d="M152 120H292" />
        </Strokes>
      </>
    ),
  };
};

/* Engage */

const replyStrategy: Motif = () => ({
  back: (
    <>
      <path d={bubbleD(150, 100, 140, 30, 22, -1)} fill={WHITE} fillOpacity={0.1} transform="translate(16 10)" />
      <Dots pts={[[24, 100, 3], [40, 124, 2], [296, 24, 2.5], [300, 60, 2]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <PostCard x={40} y={14} w={160} h={52} lines={2} />
      <Strokes w={4.5}>
        <path d="M66 74V86Q66 100 80 100H110" />
        <path d={tipD(113, 100, 0, 9)} />
      </Strokes>
      <path d={bubbleD(124, 78, 158, 42, 22, -1)} fill={WHITE} />
      <circle cx={140} cy={92} r={6} fill={INK} fillOpacity={0.18} />
      <Bar x={152} y={89} w={92} o={0.16} />
      <Bar x={138} y={104} w={70} o={0.1} />
      <Badge x={280} y={80} r={11}>
        <path d={heartD(280, 80, 4.6)} fill={WHITE} />
      </Badge>
    </>
  ),
});

const moreEngagement: Motif = () => {
  const reply = (x: number, y: number) => `M${x + 6} ${y + 5}V${y + 2}Q${x + 6} ${y - 3} ${x + 1} ${y - 3}H${x - 6}`;
  return {
    back: (
      <>
        <Strokes w={2} o={0.25} dash="2 6">
          <path d="M210 60Q246 50 252 62M212 100Q240 112 252 96" />
        </Strokes>
        <Rings x={228} y={74} rs={[54]} />
      </>
    ),
    front: (
      <>
        <PostCard x={54} y={30} w={132} h={80} lines={3} />
        <Badge x={210} y={40} r={19}>
          <path d={heartD(210, 40, 7.5)} fill={WHITE} />
        </Badge>
        <Badge x={252} y={78} r={17} fill={WHITE}>
          <Strokes c={PINK} w={2.5}>
            <path d={repostD(252, 78, 7, 4.5, 2.5, 1)} />
            <path d={tipD(245, 72.5, -90, 3.5)} />
            <path d={tipD(259, 83.5, 90, 3.5)} />
          </Strokes>
        </Badge>
        <Badge x={206} y={108} r={15} fill={WHITE}>
          <Strokes c={INK} w={2.5} o={0.6}>
            <path d={reply(206, 108)} />
            <path d={tipD(200, 105, 180, 4)} />
          </Strokes>
        </Badge>
        <path d={sparkleD(280, 30, 5)} fill={WHITE} />
        <path d={sparkleD(244, 124, 3.5)} fill={WHITE} />
      </>
    ),
  };
};

const moreLikes: Motif = () => ({
  back: (
    <>
      <Strokes w={2} o={0.2}>
        <path d={heartD(56, 36, 9)} />
        <path d={heartD(280, 112, 11)} />
        <path d={heartD(36, 108, 6)} />
      </Strokes>
      <Dots pts={[[184, 16, 2], [300, 64, 2.5], [92, 128, 2]]} o={0.35} />
    </>
  ),
  front: (
    <>
      <Strokes w={2.5} o={0.5} dash="1 7">
        <path d="M152 58C174 48 192 30 222 26" />
      </Strokes>
      <path d={heartD(122, 76, 25)} fill={PINK} stroke={WHITE} strokeWidth={4} strokeLinejoin="round" />
      <path d={heartD(190, 54, 12)} fill={WHITE} />
      <path d={heartD(232, 26, 8)} fill={PINK} stroke={WHITE} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={heartD(236, 82, 9)} fill={WHITE} />
      <path d={heartD(272, 50, 6)} fill={WHITE} fillOpacity={0.85} />
      <path d={heartD(200, 108, 7)} fill={PINK} stroke={WHITE} strokeWidth={2} strokeLinejoin="round" />
    </>
  ),
});

const moreReposts: Motif = () => ({
  back: (
    <>
      <PostCard x={150} y={42} w={52} h={36} lines={1} o={0.22} />
      <PostCard x={166} y={32} w={52} h={36} lines={1} o={0.1} />
      <Rings x={160} y={70} rs={[78, 98]} />
    </>
  ),
  front: (
    <>
      <Strokes w={9}>
        <path d="M98 40V86Q98 102 114 102H148" />
        <path d={tipD(98, 36, -90, 15)} />
      </Strokes>
      <Strokes w={15}>
        <path d="M172 38H206Q222 38 222 54V100" />
        <path d={tipD(222, 104, 90, 15)} />
      </Strokes>
      <Strokes c={PINK} w={8}>
        <path d="M172 38H206Q222 38 222 54V100" />
        <path d={tipD(222, 104, 90, 15)} />
      </Strokes>
      <PostCard x={134} y={52} w={52} h={36} lines={1} />
    </>
  ),
});

const engagementGroups: Motif = () => {
  const pts: Pt[] = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = ((i * 60 - 90) * Math.PI) / 180;
    return [n(160 + Math.cos(a) * 74), n(70 + Math.sin(a) * 44)];
  });
  return {
    back: (
      <>
        <ellipse cx={160} cy={70} rx={110} ry={64} fill="none" stroke={WHITE} strokeOpacity={0.1} strokeWidth={1.5} />
        <Dots pts={[[30, 30, 3], [292, 36, 2.5], [24, 112, 2], [296, 116, 3]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <Strokes w={3}>
          <path d={`${line(pts)}Z`} />
        </Strokes>
        <Strokes w={2} o={0.5}>
          <path d={pts.map((p) => `M160 70L${at(p)}`).join("")} />
        </Strokes>
        {pts.map(([x, y], i) => (
          <Avatar key={i} x={x} y={y} r={16} tone={i % 2 ? "white" : "pink"} ring={WHITE} />
        ))}
        <path d={heartD(160, 70, 11)} fill={PINK} stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
      </>
    ),
  };
};

const listsGuide: Motif = () => {
  const rows = [66, 94, 122];
  return {
    back: (
      <>
        <rect x={52} y={8} width={210} height={132} rx={20} fill={WHITE} fillOpacity={0.07} />
        <Strokes w={2} o={0.18} dash="2 6">
          <path d="M84 50V136" />
        </Strokes>
        <Dots pts={[[26, 40, 3], [292, 34, 2.5], [298, 110, 2], [30, 112, 2]]} o={0.3} />
      </>
    ),
    front: (
      <>
        <rect x={68} y={16} width={184} height={28} rx={14} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
        <Strokes w={2.5}>
          <path d="M82 24.5h13M82 30h13M82 35.5h13" />
        </Strokes>
        <Bar x={105} y={26} w={88} h={8} fill={WHITE} o={0.9} />
        {rows.map((y, i) => (
          <g key={y}>
            <Avatar x={84} y={y} r={12.5} tone={i === 1 ? "pink" : "white"} ring={WHITE} />
            <Bar x={106} y={y - 5} w={[140, 106, 124][i]} h={10} fill={WHITE} o={0.92} />
          </g>
        ))}
        <Badge x={232} y={94} r={12} glyph="plus" />
      </>
    ),
  };
};

const communities: Motif = () => {
  const spots: Pt[] = [[122, 52], [160, 52], [198, 52], [122, 90], [160, 90], [198, 90]];
  return {
    back: (
      <>
        <Avatar x={42} y={44} r={12} o={0.2} />
        <Avatar x={54} y={104} r={9} o={0.16} />
        <Avatar x={280} y={50} r={10} o={0.18} />
        <Avatar x={284} y={108} r={13} o={0.2} />
        <rect x={74} y={10} width={172} height={122} rx={30} fill="none" stroke={WHITE} strokeOpacity={0.14} strokeWidth={2} />
      </>
    ),
    front: (
      <>
        <rect x={88} y={22} width={144} height={98} rx={22} fill={WHITE} fillOpacity={0.18} stroke={WHITE} strokeWidth={3} />
        {spots.map(([x, y], i) => (
          <Avatar key={i} x={x} y={y} r={14} tone={i === 1 || i === 3 ? "pink" : "white"} ring={i === 1 || i === 3 ? WHITE : undefined} />
        ))}
        <Badge x={232} y={24} r={13} glyph="plus" />
      </>
    ),
  };
};

/* Insights */

const whoUnfollowed: Motif = () => ({
  back: (
    <>
      <Rings x={92} y={72} rs={[44, 62]} />
      <Avatar x={166} y={72} r={14} o={0.16} />
      <Dots pts={[[30, 30, 2.5], [40, 118, 2], [180, 16, 2], [184, 126, 2.5]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <rect x={214} y={20} width={58} height={104} rx={6} fill={INK} fillOpacity={0.55} stroke={WHITE} strokeWidth={4} />
      <path d="M272 20L294 10V134L272 124Z" fill={WHITE} stroke={WHITE} strokeWidth={3} strokeLinejoin="round" />
      <circle cx={288} cy={74} r={2.5} fill={INK} fillOpacity={0.5} />
      <Strokes w={5}>
        <path d="M136 72H236" />
        <path d={tipD(238, 72, 0, 12)} />
      </Strokes>
      <Avatar x={92} y={72} r={32} />
      <Badge x={118} y={46} r={13} glyph="minus" />
    </>
  ),
});

const analyticsGuide: Motif = () => {
  const pts: Pt[] = [[62, 100], [96, 86], [128, 92], [162, 64], [196, 74], [230, 42], [262, 54]];
  return {
    back: (
      <>
        <path d={`${line(pts)}V118H62Z`} fill={WHITE} fillOpacity={0.12} />
        <Strokes w={1.5} o={0.12}>
          <path d="M50 42H280M50 66H280M50 90H280" />
        </Strokes>
      </>
    ),
    front: (
      <>
        <Strokes w={3} o={0.6}>
          <path d="M48 22V118H282" />
        </Strokes>
        <Strokes w={4}>
          <path d={line(pts)} />
        </Strokes>
        {pts.filter(([x]) => x !== 230).map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={3.5} fill={INK} stroke={WHITE} strokeWidth={2.5} />
        ))}
        <Strokes w={2} o={0.6} dash="3 5">
          <path d="M230 52V116" />
        </Strokes>
        <circle cx={230} cy={42} r={8} fill={PINK} stroke={WHITE} strokeWidth={3} />
        <path d={bubbleD(170, 2, 52, 24, 44, 1, 8)} fill={WHITE} />
        <Bar x={178} y={8} w={30} o={0.22} />
        <Bar x={178} y={17} w={20} h={4} fill={PINK} o={0.9} />
      </>
    ),
  };
};

const analyticsTools: Motif = () => {
  const bars = [34, 52, 44, 66, 58, 82, 72];
  return {
    back: (
      <>
        {bars.map((h, i) => (
          <rect key={i} x={36 + i * 28} y={n(108 - h * 1.15)} width={18} height={n(h * 1.15)} rx={4} fill={WHITE} fillOpacity={0.1} />
        ))}
      </>
    ),
    front: (
      <>
        {bars.map((h, i) => (
          <rect key={i} x={46 + i * 28} y={118 - h} width={18} height={h} rx={4} fill={WHITE} fillOpacity={0.9} />
        ))}
        <circle cx={206} cy={62} r={32} fill={INK} fillOpacity={0.55} stroke={WHITE} strokeWidth={7} />
        <Strokes c={PINK} w={4}>
          <path d="M186 74L198 62L208 68L226 48" />
        </Strokes>
        <path d={tipD(226, 48, -48, 8)} fill="none" stroke={PINK} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M230 86L256 112" stroke={WHITE} strokeWidth={17} strokeLinecap="round" />
        <path d="M230 86L256 112" stroke={PINK} strokeWidth={10} strokeLinecap="round" />
      </>
    ),
  };
};

const moreViews: Motif = () => {
  const bars = [24, 38, 54, 74];
  return {
    back: (
      <>
        <path d={eyeD(28, 208, 66, 76)} fill="none" stroke={WHITE} strokeOpacity={0.14} strokeWidth={2} />
        <Rings x={118} y={66} rs={[40]} o={0.14} />
      </>
    ),
    front: (
      <>
        <path d={eyeD(52, 184, 66, 54)} fill={WHITE} stroke={WHITE} strokeWidth={4} strokeLinejoin="round" />
        <circle cx={118} cy={66} r={21} fill={INK} />
        <circle cx={118} cy={66} r={9} fill={PINK} />
        <circle cx={110} cy={58} r={4.5} fill={WHITE} />
        {bars.map((h, i) => (
          <rect key={i} x={206 + i * 21} y={116 - h} width={14} height={h} rx={4} fill={i === 3 ? PINK : WHITE} stroke={i === 3 ? WHITE : undefined} strokeWidth={i === 3 ? 2.5 : undefined} />
        ))}
        <Strokes w={2.5} o={0.6}>
          <path d="M198 120H294" />
        </Strokes>
      </>
    ),
  };
};

const followerRatio: Motif = () => ({
  back: (
    <>
      <Rings x={160} y={40} rs={[30, 52]} />
      <Strokes w={2} o={0.2} dash="2 6">
        <path d="M84 18Q100 10 116 18M204 30Q220 22 236 30" />
      </Strokes>
    </>
  ),
  front: (
    <>
      <Strokes w={5}>
        <path d="M160 40V114" />
        <path d="M100 32L220 48" />
      </Strokes>
      <rect x={130} y={112} width={60} height={10} rx={5} fill={WHITE} />
      <Strokes w={2}>
        <path d="M100 32L76 74M100 32L124 74M220 48L196 90M220 48L244 90" />
      </Strokes>
      <path d="M70 74H130A30 12 0 0 1 70 74Z" fill={WHITE} />
      <path d="M190 90H250A30 12 0 0 1 190 90Z" fill={WHITE} />
      <Avatar x={100} y={61} r={12} tone="pink" ring={WHITE} />
      <Avatar x={202} y={80} r={9} ring={PINK} />
      <Avatar x={220} y={80} r={9} ring={PINK} />
      <Avatar x={238} y={80} r={9} ring={PINK} />
      <circle cx={160} cy={40} r={6} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
    </>
  ),
});

/** The illustrated posts, by slug. */
/* Round 6 (20 Dec 2026) */

const autoDm: Motif = () => ({
  back: (
    <>
      <Rings x={70} y={72} rs={[40, 56]} />
      <path d={bubbleD(150, 42, 146, 52, 24, -1)} fill={WHITE} fillOpacity={0.1} transform="translate(12 10)" />
      <Dots pts={[[22, 124, 2.5], [300, 120, 2], [196, 12, 2], [130, 126, 1.5]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <Avatar x={70} y={72} r={28} tone="pink" ring={WHITE} />
      <Badge x={92} y={48} r={11} glyph="plus" />
      <Strokes w={4.5}>
        <path d="M108 72H128" />
        <path d={tipD(131, 72, 0, 9)} />
      </Strokes>
      <path d={bubbleD(142, 36, 150, 56, 24, -1)} fill={WHITE} />
      <circle cx={162} cy={56} r={7} fill={INK} fillOpacity={0.18} />
      <Bar x={176} y={52} w={92} o={0.16} />
      <Bar x={160} y={72} w={76} o={0.1} />
      <Badge x={288} y={38} r={12}>
        <path d={heartD(288, 38, 5)} fill={WHITE} />
      </Badge>
    </>
  ),
});

const autoFollowBack: Motif = () => ({
  back: (
    <>
      <Rings x={80} y={70} rs={[42, 58]} />
      <Avatar x={286} y={30} r={9} o={0.18} />
      <Dots pts={[[24, 118, 2.5], [150, 128, 2], [300, 82, 2], [160, 14, 1.5]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <Avatar x={80} y={70} r={32} tone="pink" ring={WHITE} />
      <Strokes w={4.5}>
        <path d="M118 56Q156 30 188 42" />
        <path d={tipD(191, 43, 20, 10)} />
      </Strokes>
      <Strokes w={3} o={0.5} dash="5 7">
        <path d="M118 86Q150 108 186 104" />
      </Strokes>
      <Avatar x={218} y={46} r={24} />
      <Badge x={238} y={28} r={11} glyph="check" />
      <Avatar x={214} y={106} r={18} tone="dim" o={0.6} />
      <Badge x={232} y={94} r={9} glyph="minus" fill={INK} />
    </>
  ),
});

const toolsBroke: Motif = () => ({
  back: (
    <>
      <rect x={18} y={30} width={86} height={64} rx={14} fill={WHITE} fillOpacity={0.1} />
      <Rings x={176} y={70} rs={[44, 64]} />
      <Dots pts={[[290, 24, 2.5], [302, 60, 2], [24, 120, 2], [128, 16, 1.5]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <rect x={30} y={40} width={86} height={62} rx={14} fill={WHITE} fillOpacity={0.3} stroke={WHITE} strokeOpacity={0.8} strokeWidth={2} />
      <Bar x={56} y={58} w={8} h={12} fill={INK} o={0.3} />
      <Bar x={82} y={58} w={8} h={12} fill={INK} o={0.3} />
      <Bar x={150} y={58} w={22} h={7} fill={WHITE} o={0.9} />
      <Bar x={150} y={78} w={22} h={7} fill={WHITE} o={0.9} />
      <rect x={170} y={46} width={54} height={50} rx={12} fill={WHITE} />
      <Strokes w={4.5}>
        <path d="M224 71Q256 71 266 94T304 112" />
      </Strokes>
      <Strokes c={PINK} w={3.5}>
        <path d="M128 50L138 62L126 72L140 84" />
      </Strokes>
      <Badge x={204} y={40} r={11} glyph="minus" fill={INK} />
    </>
  ),
});

const circleboomPricing: Motif = () => ({
  back: (
    <>
      <path d="M40 50L80 24H170Q178 24 178 32V108Q178 116 170 116H80L40 90Z" fill={WHITE} fillOpacity={0.1} transform="translate(-14 8)" />
      <Dots pts={[[298, 20, 2.5], [196, 16, 2], [24, 124, 2], [300, 128, 1.5]]} o={0.3} />
    </>
  ),
  front: (
    <>
      <path d="M40 50L80 24H170Q178 24 178 32V108Q178 116 170 116H80L40 90Z" fill={WHITE} />
      <circle cx={70} cy={70} r={7} fill={PINK} />
      <Bar x={96} y={54} w={62} h={10} o={0.2} />
      <Bar x={96} y={74} w={46} o={0.12} />
      <Bar x={96} y={90} w={34} o={0.1} />
      <rect x={206} y={88} width={20} height={30} rx={5} fill={WHITE} fillOpacity={0.75} />
      <rect x={236} y={68} width={20} height={50} rx={5} fill={WHITE} fillOpacity={0.9} />
      <rect x={266} y={44} width={20} height={74} rx={5} fill={PINK} stroke={WHITE} strokeWidth={2.5} />
      <Badge x={276} y={28} r={11} glyph="check" />
    </>
  ),
});

export const POST_MOTIFS: Record<string, Motif> = {
  "auto-dm-new-followers-twitter": autoDm,
  "auto-follow-back-twitter": autoFollowBack,
  "why-twitter-auto-follow-tools-broke": toolsBroke,
  "circleboom-pricing": circleboomPricing,
  "how-to-get-more-followers-on-twitter": moreFollowers,
  "unfollow-inactive-accounts-twitter": inactiveAccounts,
  "best-chrome-extensions-for-twitter": chromeExtensions,
  "twitter-growth-plan": growthPlan,
  "typefully-vs-tweet-hunter": toolComparison,
  "how-to-get-verified-on-twitter": getVerified,
  "how-to-find-your-niche-on-twitter": findNiche,
  "how-to-build-a-twitter-follow-list": followList,
  "grow-on-twitter-in-your-language": ownLanguage,
  "twitter-engagement-groups": engagementGroups,
  "first-1000-followers-on-x": firstThousand,
  "mass-follow-twitter-limits": followLimits,
  "best-twitter-growth-tools": growthTools,
  "follow-for-follow-twitter": followForFollow,
  "twitter-follower-ratio": followerRatio,
  "twitter-shadowban": shadowban,
  "twitter-bio-ideas": bioIdeas,
  "twitter-lists-guide": listsGuide,
  "x-communities-guide": communities,
  "twitter-marketing-strategy": marketingStrategy,
  "personal-branding-on-twitter": personalBrand,
  "build-in-public-on-twitter": buildInPublic,
  "how-to-grow-on-x": growOnX,
  "twitter-algorithm-explained": algorithm,
  "how-to-go-viral-on-twitter": goViral,
  "twitter-hashtags-guide": hashtags,
  "pinned-tweet-ideas": pinnedTweet,
  "how-to-schedule-tweets": scheduleTweets,
  "best-time-to-post-on-twitter": bestTime,
  "how-to-write-a-twitter-thread": writeThread,
  "twitter-content-calendar": contentCalendar,
  "repurpose-content-for-twitter": repurpose,
  "tweet-ideas": tweetIdeas,
  "twitter-hooks": hooks,
  "how-often-to-post-on-twitter": howOften,
  "twitter-reply-strategy": replyStrategy,
  "how-to-increase-twitter-engagement": moreEngagement,
  "how-to-get-more-likes-on-twitter": moreLikes,
  "how-to-get-more-reposts-on-twitter": moreReposts,
  "who-unfollowed-me-on-twitter": whoUnfollowed,
  "twitter-analytics-guide": analyticsGuide,
  "twitter-analytics-tools": analyticsTools,
  "how-to-get-more-views-on-twitter": moreViews,
};
