/** Covers for the growth and strategy posts. One scene per post, keyed by slug (see kit.tsx for the canvas). */
import type { ReactNode } from "react";
import {
  At, Box, C, Dot, Fill, Line, Oval, Person, Smile, arcD, around, bubbleD, checkD, cloudD, heartD, leafD, pinD, raysD, scallopD, sparkleD, spokesD, starD,
  type Covers, type Pt,
} from "@/components/blog/covers/kit";

/** A plant with a leaf pair at every step of its stem. */
const Plant = ({ x, h, pairs }: { x: number; h: number; pairs: number }) => (
  <>
    <Line d={`M${x} 114V${114 - h}`} c={C.forest} w={4} />
    {Array.from({ length: pairs }, (_, i) => {
      const y = 114 - h + 2 + i * 16;
      return <Fill key={i} d={leafD(x, y, 18, -28) + leafD(x, y, 18, 208)} c={i % 2 ? C.forest : C.green} />;
    })}
  </>
);

/** A chess queen, 84 high, standing on (0, 0). */
const Queen = ({ c, shade }: { c: string; shade: string }) => (
  <>
    <Fill d="M-16 -14C-7 -32 -8 -48 -11 -60H11C8 -48 7 -32 16 -14Z" c={c} />
    <Fill d="M3 -60H11C8 -48 7 -32 16 -14H6C6 -34 6 -48 3 -60Z" c={shade} />
    <Fill d="M-13 -62L-19 -84L-8 -75L0 -90L8 -75L19 -84L13 -62Z" c={c} />
    <Dot x={-19} y={-85} r={3.5} c={shade} />
    <Dot x={0} y={-91} r={4} c={shade} />
    <Dot x={19} y={-85} r={3.5} c={shade} />
    <Box x={-15} y={-64} w={30} h={6} r={3} c={shade} />
    <Box x={-19} y={-16} w={38} h={8} r={4} c={c} />
    <Box x={-24} y={-9} w={48} h={9} r={4} c={shade} />
  </>
);

/** One arrow of the signpost, nailed to the post at (0, 0) and pointing right (way 1) or left (way -1). */
const Sign = ({ y, way, deg, c, children }: { y: number; way: 1 | -1; deg: number; c: string; children: ReactNode }) => (
  <At x={160} y={y} deg={deg}>
    <Fill d={`M${-16 * way} -9H${66 * way}L${79 * way} 0L${66 * way} 9H${-16 * way}Z`} c={c} />
    <Dot x={-4} y={0} r={1.8} c={C.ink} o={0.45} />
    <Dot x={4} y={0} r={1.8} c={C.ink} o={0.45} />
    {children}
  </At>
);

export const growCovers: Covers = {
  "circleboom-alternatives": {
    bg: C.lime,
    alt: "a wooden signpost with five coloured arrows pointing both ways where a road splits in two, with a small yellow bird on top",
    art: (
      <>
        <Dot x={56} y={-34} r={26} c={C.sun} />
        <Fill d={cloudD(20, 48, 1) + cloudD(246, 34, 0.9) + cloudD(150, -42, 1.3)} c={C.white} />
        <Fill d="M-20 108Q60 78 160 100T340 88V230H-20Z" c={C.leaf} />
        <Fill d="M-20 230V124Q70 108 160 124T340 116V230Z" c={C.green} />
        <Fill d="M96 230Q142 176 126 148Q98 122 -10 115V103Q118 108 160 130Q200 104 330 93V105Q224 118 196 148Q180 176 232 230Z" c={C.sand} />
        <Line d="M163 222Q162 190 161 158" c={C.white} w={4} dash="10 13" />
        <Box x={154} y={22} w={12} h={112} r={3} c={C.brown} />
        <Sign y={34} way={1} deg={-3} c={C.red}>
          <Fill d={heartD(38, 0, 4.6)} c={C.white} />
        </Sign>
        <Sign y={54} way={-1} deg={3} c={C.blue}>
          <Line d={checkD(-38, 0, 5)} c={C.white} w={3} />
        </Sign>
        <Sign y={74} way={1} deg={2} c={C.orange}>
          <Fill d={starD(38, 0.5, 6.5)} c={C.white} />
        </Sign>
        <Sign y={94} way={-1} deg={-2} c={C.violet}>
          <Box x={-42} y={-6.5} w={8} h={13} r={2} c={C.white} />
          <Dot x={-38} y={3.8} r={1.1} c={C.violet} />
        </Sign>
        <Sign y={114} way={1} deg={-2} c={C.aqua}>
          <Line d={arcD(37, -1, 4, 0, 359) + "M40 2L43 5"} c={C.white} w={2.4} />
        </Sign>
        <Fill d="M147 18Q150 6 161 8Q170 9 169 17Q168 23 158 23Q150 23 147 18Z" c={C.sun} />
        <Fill d="M168 12L175 15L168 17Z" c={C.orange} />
        <Dot x={164} y={12.5} r={1.4} c={C.ink} />
        <Fill d="M152 16Q157 13 161 17Q157 21 152 16Z" c={C.amber} />
        <Fill d={leafD(152, 137, 15, 236) + leafD(154, 138, 17, 262) + leafD(166, 138, 16, 282) + leafD(168, 137, 14, 308)} c={C.forest} />
      </>
    ),
  },

  "twitter-growth-hacks": {
    bg: C.orange,
    alt: "a white rabbit peeking out of a black top hat, next to a magic wand with a star on its tip",
    art: (
      <>
        <Fill d={raysD(132, 60, 12)} c={C.amber} o={0.45} />
        <Box x={-20} y={122} w={360} h={110} c={C.wine} />
        <Box x={-20} y={122} w={360} h={7} c={C.red} />
        <Oval x={134} y={126} rx={66} ry={6} c={C.ink} o={0.35} />
        <Oval x={113} y={6} rx={10} ry={33} c={C.white} t="rotate(-9 113 6)" />
        <Oval x={113} y={8} rx={5} ry={24} c={C.rose} t="rotate(-9 113 8)" />
        <Oval x={148} y={4} rx={10} ry={33} c={C.white} t="rotate(10 148 4)" />
        <Oval x={148} y={6} rx={5} ry={24} c={C.rose} t="rotate(10 148 6)" />
        <Oval x={132} y={70} rx={62} ry={11} c={C.plum} />
        <Dot x={131} y={52} r={27} c={C.white} />
        <Dot x={121} y={48} r={3.4} c={C.ink} />
        <Dot x={141} y={48} r={3.4} c={C.ink} />
        <Fill d="M127 56h8l-4 5Z" c={C.coral} />
        <Line d="M112 57l-13 -3M112 61l-13 2M150 57l13 -3M150 61l13 2" c={C.steel} w={2} />
        <Fill d="M70 70A62 11 0 0 0 194 70L190 76H176L170 122Q132 130 94 122L88 76H74Z" c={C.night} />
        <Fill d="M89.5 88Q132 97 174.5 88L173 101Q132 110 91 101Z" c={C.red} />
        <At x={246} y={70} deg={28}>
          <Box x={-4.5} y={-26} w={9} h={78} r={4.5} c={C.ink} />
          <Box x={-4.5} y={42} w={9} h={12} r={4.5} c={C.white} />
          <Fill d={starD(0, -36, 20)} c={C.sun} />
        </At>
        <Fill d={sparkleD(216, 18, 9) + sparkleD(300, 40, 11) + sparkleD(228, -14, 6) + sparkleD(52, 22, 9) + sparkleD(74, -12, 6)} c={C.white} />
      </>
    ),
  },

  "how-to-grow-on-x": {
    bg: C.mint,
    alt: "a red watering can pouring water over a row of three plants, each one taller than the last",
    art: (
      <>
        <Dot x={262} y={-8} r={30} c={C.sun} />
        <Fill d={cloudD(196, 32, 0.9) + cloudD(24, -30, 1.4)} c={C.white} o={0.8} />
        <Fill d="M-20 104Q70 78 170 100T340 92V230H-20Z" c={C.leaf} />
        <Box x={-20} y={114} w={360} h={120} c={C.brown} />
        <Line d="M-6 126H330M8 142H330M-6 158H330M8 174H330M-6 190H330" c={C.tan} w={4} dash="0 30" o={0.7} />
        <Plant x={150} h={18} pairs={1} />
        <Plant x={202} h={42} pairs={2} />
        <Plant x={256} h={72} pairs={3} />
        <g fill={C.coral}>
          {around(6).map((a) => (
            <ellipse key={a} cx={256} cy={30} rx={6} ry={9} transform={`rotate(${a} 256 40)`} />
          ))}
        </g>
        <Dot x={256} y={40} r={7} c={C.sun} />
        <At x={76} y={50} deg={20}>
          <Line d="M-22 16C-56 10 -56 -34 -18 -24" c={C.wine} w={7} />
          <Fill d="M16 18L50 -14L58 -6L26 26Z" c={C.wine} />
          <Line d="M48 -20L64 -4" c={C.amber} w={8} />
          <Box x={-30} y={-22} w={52} h={50} r={8} c={C.red} />
          <Box x={6} y={-22} w={16} h={50} r={8} c={C.wine} o={0.45} />
          <Box x={-34} y={-27} w={60} h={9} r={4.5} c={C.coral} />
        </At>
        <Line d="M140 62V68M148 74V80M138 82V88M152 58V62M146 92V96" c={C.blue} w={4.5} />
      </>
    ),
  },

  "how-to-get-more-followers-on-twitter": {
    bg: C.navy,
    alt: "a big red horseshoe magnet pulling in five colourful follower tokens",
    art: (
      <>
        <g fill="none" stroke={C.blue} strokeWidth={10} strokeOpacity={0.32}>
          {[76, 112, 148, 184, 220].map((r) => (
            <circle key={r} cx={96} cy={70} r={r} />
          ))}
        </g>
        <Fill d="M134 22H92a48 48 0 0 0 0 96H134V92H92a22 22 0 0 1 0 -44H134Z" c={C.red} />
        <Fill d="M134 118H92a48 48 0 0 1 -48 -48H70a22 22 0 0 0 22 22H134Z" c={C.wine} o={0.5} />
        <Box x={128} y={22} w={24} h={26} c={C.cream} />
        <Box x={128} y={92} w={24} h={26} c={C.grey} />
        <Line d="M52 58A42 42 0 0 1 92 30H112" c={C.coral} w={5} />
        <Line d="M164 35Q180 38 184 48M164 105Q180 102 184 92" c={C.amber} w={3.5} dash="1 8" />
        <Line d="M222 40H238M250 82H266M218 104H230M284 52H296" c={C.sky} w={3} o={0.7} />
        <Person x={202} y={38} r={15} c={C.amber} on={C.navy} />
        <Person x={194} y={74} r={13} c={C.coral} />
        <Person x={230} y={78} r={17} c={C.aqua} />
        <Person x={204} y={110} r={12} c={C.lilac} on={C.plum} />
        <Person x={264} y={50} r={18} c={C.cream} on={C.red} />
        <Person x={268} y={108} r={14} c={C.sky} on={C.navy} />
      </>
    ),
  },

  "twitter-growth-plan": {
    bg: C.green,
    alt: "a folded paper map with a dashed route that starts at a ring and ends at a red pin",
    art: (
      <>
        <Line d="M-20 -30H340M-20 40H340M-20 110H340M-20 180H340M40 -90V230M120 -90V230M200 -90V230M280 -90V230" c={C.white} w={1.5} o={0.28} />
        <Fill d="M58 40L110 26L160 40L210 26L262 40V130L210 116L160 130L110 116L58 130Z" c={C.forest} o={0.6} t="translate(6 8)" />
        <Fill d="M56 32L108 18V108L56 122ZM158 32L210 18V108L158 122Z" c={C.cream} />
        <Fill d="M108 18L158 32V122L108 108ZM210 18L264 32V122L210 108Z" c={C.sand} />
        <Fill d="M108 82C126 74 138 96 158 92V122L108 108ZM158 92C176 90 186 78 210 84V108L158 122Z" c={C.pool} />
        <Fill d="M56 60C70 50 84 58 88 44C90 34 96 28 108 26V18L56 32ZM210 60C222 52 232 66 246 60C256 56 260 62 264 60V84C250 92 236 76 224 82C218 84 214 82 210 82Z" c={C.leaf} />
        <Line d="M80 96C96 66 118 74 130 58S160 62 178 58S208 40 232 50" c={C.red} w={4} dash="1 9" />
        <Dot x={80} y={96} r={8} c={C.white} />
        <Dot x={80} y={96} r={4.5} c={C.blue} />
        <Oval x={234} y={54} rx={9} ry={3} c={C.ink} o={0.2} />
        <Fill d={pinD(234, 54, 1.25)} c={C.red} />
        <Dot x={234} y={30} r={5.5} c={C.white} />
      </>
    ),
  },

  "first-1000-followers-on-x": {
    bg: C.plum,
    alt: "a gold trophy with a star on a podium, lit by two spotlights under falling confetti",
    art: (
      <>
        <Fill d="M-10 -90L96 190H226L30 -90ZM330 -90L224 190H94L290 -90Z" c={C.violet} o={0.45} />
        <Box x={90} y={122} w={140} h={120} c={C.violet} />
        <Box x={20} y={150} w={70} h={90} c={C.blue} />
        <Box x={230} y={170} w={70} h={70} c={C.coral} />
        <Line d="M130 34H112C108 60 122 74 140 74M190 34H208C212 60 198 74 180 74" c={C.amber} w={7} />
        <Fill d="M126 22H194C194 64 182 86 160 88C138 86 126 64 126 22Z" c={C.amber} />
        <Fill d="M126 22H142C142 58 148 78 160 88C138 86 126 64 126 22Z" c={C.sun} />
        <Box x={122} y={16} w={76} h={9} r={4.5} c={C.sun} />
        <Box x={153} y={86} w={14} h={16} c={C.orange} />
        <Box x={138} y={100} w={44} h={8} r={3} c={C.amber} />
        <Box x={128} y={107} w={64} h={16} r={3} c={C.ink} />
        <Fill d={starD(162, 50, 14)} c={C.white} />
        <g fill={C.coral}>
          <path d="M64 30l8 3l-3 7l-8 -3ZM246 70l8 -4l3 7l-8 4ZM92 96l7 2l-2 7l-7 -2ZM232 10l8 2l-2 7l-8 -2Z" />
          <path d="M44 76l7 -4l4 6l-7 4ZM96 18l6 4l-4 7l-6 -4ZM270 34l4 -7l7 4l-4 7ZM222 92l7 -3l3 6l-7 3Z" fill={C.aqua} />
          <path d="M78 58l8 1l-1 7l-8 -1ZM252 104l7 3l-3 7l-7 -3ZM282 84l7 -3l3 6l-7 3ZM56 112l7 -3l3 6l-7 3Z" fill={C.sun} />
        </g>
      </>
    ),
  },

  "how-to-find-your-niche-on-twitter": {
    bg: C.deep,
    alt: "a brass compass with a red needle, with small tokens of a star, a heart, a leaf and a bolt around it",
    art: (
      <>
        <g fill="none" stroke={C.teal} strokeWidth={6}>
          <path d="M-20 -30C60 -60 90 20 170 -30S290 -20 340 -60M-20 10C40 -30 70 40 130 6M190 0C240 -30 280 30 340 -10M-20 60C20 30 50 90 90 60M230 70C270 40 300 90 340 50" />
          <path d="M-20 120C30 80 60 150 110 124S210 150 250 120S310 130 340 110M-20 170C60 130 110 200 180 164S290 190 340 160M-20 214C60 190 130 230 200 204S300 220 340 206" />
        </g>
        <Line d="M160 14m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" c={C.amber} w={4.5} />
        <Dot x={160} y={76} r={56} c={C.amber} />
        <Dot x={160} y={76} r={56} c={C.brown} o={0.25} />
        <Dot x={158} y={74} r={53} c={C.sun} />
        <Dot x={160} y={76} r={44} c={C.cream} />
        <Line d={spokesD(160, 76, 35, 39, around(12))} c={C.ink} w={3} o={0.55} />
        <At x={160} y={76} deg={38}>
          <Fill d="M0 -36L9 0H-9Z" c={C.red} />
          <Fill d="M0 -36L9 0H0Z" c={C.wine} o={0.5} />
          <Fill d="M0 36L9 0H-9Z" c={C.navy} />
        </At>
        <Dot x={160} y={76} r={5} c={C.sun} />
        <Dot x={62} y={38} r={18} c={C.coral} />
        <Fill d={starD(62, 38, 10)} c={C.white} />
        <Dot x={258} y={42} r={18} c={C.violet} />
        <Fill d={heartD(258, 42, 8)} c={C.white} />
        <Dot x={66} y={108} r={18} c={C.leaf} />
        <Fill d={leafD(58, 117, 24, -48)} c={C.forest} />
        <Dot x={256} y={110} r={18} c={C.sky} />
        <Fill d="M260 98L247 113H255L252 122L265 107H257Z" c={C.navy} />
      </>
    ),
  },

  "how-to-build-a-twitter-follow-list": {
    bg: C.rose,
    alt: "a spiral notebook with a checklist of accounts, three of four ticked, and a yellow pencil",
    art: (
      <>
        <Line d="M-60 40L70 -90M-60 130L160 -90M-60 220L250 -90M20 230L340 -90M110 230L380 -40M200 230L380 50M290 230L380 140" c={C.blush} w={24} />
        <Box x={98} y={22} w={122} h={150} r={10} c={C.wine} o={0.3} />
        <Box x={90} y={14} w={122} h={150} r={10} c={C.white} />
        <Box x={90} y={14} w={122} h={18} r={9} c={C.coral} />
        <Line d="M106 6V22M124 6V22M142 6V22M160 6V22M178 6V22M196 6V22" c={C.ink} w={4} />
        {([[C.amber, 54], [C.aqua, 46], [C.violet, 58], [C.grey, 40]] as [string, number][]).map(([c, w], i) => {
          const y = 42 + i * 25;
          return (
            <g key={c}>
              <rect x={102} y={y} width={16} height={16} rx={4} fill={i < 3 ? C.green : C.white} stroke={i < 3 ? C.green : C.grey} strokeWidth={2} />
              {i < 3 ? <Line d={checkD(110, y + 8, 5)} c={C.white} w={3} /> : null}
              <circle cx={133} cy={y + 8} r={8} fill={c} />
              <rect x={147} y={y + 4} width={w} height={8} rx={4} fill={C.ink} fillOpacity={0.16} />
            </g>
          );
        })}
        <At x={244} y={72} deg={24}>
          <Box x={-9} y={-52} w={18} h={14} r={4} c={C.coral} />
          <Box x={-9} y={-42} w={18} h={6} c={C.grey} />
          <Box x={-9} y={-36} w={18} h={68} c={C.amber} />
          <Box x={2} y={-36} w={7} h={68} c={C.orange} />
          <Fill d="M-9 32H9L0 54Z" c={C.sand} />
          <Fill d="M-3.5 45.5H3.5L0 54Z" c={C.ink} />
        </At>
      </>
    ),
  },

  "grow-on-twitter-in-your-language": {
    bg: C.orange,
    alt: "a desk globe with three speech bubbles around it, each written in a different made up script",
    art: (
      <>
        <g fill={C.amber} fillOpacity={0.55}>
          <circle cx={160} cy={66} r={150} />
          <circle cx={160} cy={66} r={104} fill={C.sun} fillOpacity={0.45} />
        </g>
        <Line d={arcD(160, 60, 55, -62, 118)} c={C.wine} w={6} />
        <Line d="M160 114V124" c={C.wine} w={9} />
        <Box x={128} y={122} w={64} h={11} r={5.5} c={C.wine} />
        <Dot x={160} y={60} r={47} c={C.blue} />
        <Fill d="M126 28C136 18 152 14 164 16C168 24 156 28 158 36C150 40 146 34 140 42C136 50 124 50 118 42C120 36 122 32 126 28ZM176 40C186 34 198 40 204 50C208 64 202 80 194 86C186 84 190 74 182 70C172 66 168 50 176 40ZM128 64C138 60 152 68 152 78C150 88 144 92 146 102C134 98 122 86 118 72C120 66 124 65 128 64Z" c={C.leaf} />
        <Fill d="M172 14A47 47 0 0 1 172 105.5A60 60 0 0 0 172 14Z" c={C.navy} o={0.25} />
        <Fill d={bubbleD(34, 14, 66, 34, 46, 1)} c={C.white} />
        <Line d="M48 26H72M48 36H86" c={C.wine} w={5} />
        <Fill d={bubbleD(222, 22, 62, 34, 16, -1)} c={C.plum} />
        <Line d="M236 39q4 -9 8 0t8 0t8 0t8 0" c={C.sun} w={4.5} />
        <Fill d={bubbleD(44, 78, 54, 30, 38, 1)} c={C.mint} />
        <Line d="M58 93H86" c={C.forest} w={7} dash="0 11" />
      </>
    ),
  },

  "twitter-engagement-groups": {
    bg: C.lime,
    alt: "an open pea pod with five smiling peas sitting side by side",
    art: (
      <>
        <g fill={C.leaf} fillOpacity={0.5}>
          <path d={leafD(20, 230, 190, -100) + leafD(70, 240, 150, -60) + leafD(300, 230, 200, -82) + leafD(270, -70, 130, 60) + leafD(40, -80, 120, 80)} />
        </g>
        <At x={160} y={70} deg={-9}>
          <Line d="M-114 -4C-128 -8 -132 -22 -122 -30" c={C.forest} w={7} />
          <Fill d="M-118 -4C-66 -46 66 -46 118 -2C66 56 -66 56 -118 -4Z" c={C.forest} />
          <Fill d="M-104 -2C-60 -34 60 -34 104 0C60 40 -60 40 -104 -2Z" c={C.green} />
          {([[-70, 19], [-36, 22], [0, 24], [37, 22], [71, 19]] as Pt[]).map(([x, r], i) => (
            <g key={x}>
              <circle cx={x} cy={-3} r={r} fill={i % 2 ? C.sun : C.leaf} />
              <Smile x={x} y={-4} r={r} c={C.forest} />
            </g>
          ))}
          <Fill d="M-118 -4C-60 34 60 34 118 -2C66 62 -66 62 -118 -4Z" c={C.green} />
          <Line d="M-84 24C-40 44 40 44 84 25" c={C.leaf} w={4} />
        </At>
        <Fill d={heartD(78, 24, 8) + heartD(252, 116, 8)} c={C.coral} />
        <Fill d={heartD(104, 12, 5) + heartD(230, 128, 4.5)} c={C.red} />
      </>
    ),
  },

  "how-to-get-verified-on-twitter": {
    bg: C.sun,
    alt: "a blue award rosette with ribbon tails and a large check mark, on a yellow sunburst",
    art: (
      <>
        <Fill d={raysD(160, 60, 12)} c={C.amber} o={0.6} />
        <Fill d="M132 88L108 136L130 130L142 148L160 104Z" c={C.navy} />
        <Fill d="M188 88L212 136L190 130L178 148L160 104Z" c={C.red} />
        <Fill d={scallopD(160, 60, 48, 14)} c={C.blue} />
        <Dot x={160} y={60} r={39} c={C.white} />
        <Dot x={160} y={60} r={33} c={C.sky} />
        <Line d={checkD(160, 58, 17)} c={C.white} w={10} />
        <Fill d={sparkleD(76, 34, 13) + sparkleD(246, 28, 10) + sparkleD(258, 92, 13) + sparkleD(66, 92, 9)} c={C.white} />
      </>
    ),
  },

  "personal-branding-on-twitter": {
    bg: C.wine,
    alt: "a framed portrait lit by a small lamp on a gallery wall, behind a red rope",
    art: (
      <>
        <Line d="M10 -90V122M50 -90V122M90 -90V122M130 -90V122M190 -90V122M230 -90V122M270 -90V122M310 -90V122" c={C.red} w={9} o={0.2} />
        <Fill d="M136 10H178L250 124H64Z" c={C.sun} o={0.2} />
        <Box x={-20} y={122} w={360} h={120} c={C.ink} />
        <Box x={-20} y={118} w={360} h={8} c={C.brown} />
        <At x={12} y={14} s={0.92}>
        <Box x={116} y={8} w={88} h={104} r={5} c={C.brown} />
        <Box x={114} y={6} w={88} h={104} r={5} c={C.amber} />
        <Box x={122} y={14} w={72} h={88} r={2} c={C.sun} />
        <Box x={127} y={19} w={62} h={78} c={C.teal} />
        <Fill d="M132 97C132 78 142 73 158 73S184 78 184 97Z" c={C.coral} />
        <Box x={151} y={62} w={14} h={16} r={6} c={C.tan} />
        <Oval x={158} y={50} rx={15} ry={18} c={C.sand} />
        <Fill d="M142 50C138 30 150 26 160 28C174 26 180 38 174 52C172 44 168 40 160 40C152 40 146 42 142 50Z" c={C.ink} />
        <Fill d={starD(172, 86, 6)} c={C.sun} />
        </At>
        <Line d="M157 -90V4" c={C.ink} w={3} />
        <Box x={134} y={4} w={46} h={9} r={4.5} c={C.ink} />
        <Line d="M-20 84Q30 130 68 88M252 88Q290 130 340 84" c={C.red} w={8} />
        <Box x={64} y={84} w={8} h={58} c={C.amber} />
        <Box x={248} y={84} w={8} h={58} c={C.amber} />
        <Dot x={68} y={80} r={7} c={C.sun} />
        <Dot x={252} y={80} r={7} c={C.sun} />
        <Box x={54} y={138} w={28} h={6} r={3} c={C.sun} />
        <Box x={238} y={138} w={28} h={6} r={3} c={C.sun} />
      </>
    ),
  },

  "build-in-public-on-twitter": {
    bg: C.sky,
    alt: "a yellow tower crane lowering a block onto a half built tower while three people watch",
    art: (
      <>
        <Fill d={cloudD(36, 34, 1.1) + cloudD(262, 74, 1) + cloudD(120, -34, 1.5)} c={C.white} o={0.85} />
        <Box x={-20} y={122} w={360} h={120} c={C.sand} />
        <Box x={222} y={26} w={14} h={98} c={C.amber} />
        <Line d="M224 40L234 52L224 64L234 76L224 88L234 100L224 112" c={C.orange} w={3} />
        <Fill d="M229 3L262 18H196Z" c={C.orange} />
        <Box x={88} y={16} w={190} h={10} r={2} c={C.amber} />
        <Line d="M98 21H266" c={C.orange} w={3} dash="7 8" />
        <Box x={256} y={24} w={24} h={18} r={2} c={C.ink} />
        <Box x={216} y={26} w={26} h={20} r={3} c={C.red} />
        <Box x={220} y={30} w={12} h={10} r={2} c={C.ice} />
        <Line d="M150 26V40M132 52L150 40L168 52" c={C.ink} w={2.5} />
        <Box x={128} y={50} w={44} h={18} r={3} c={C.coral} />
        <Box x={106} y={104} w={42} h={18} r={2} c={C.violet} />
        <Box x={150} y={104} w={42} h={18} r={2} c={C.aqua} />
        <Box x={128} y={84} w={42} h={18} r={2} c={C.cream} />
        <Box x={172} y={84} w={20} h={18} r={2} c={C.red} />
        <Box x={106} y={84} w={20} h={18} r={2} c={C.sun} />
        <Person x={46} y={114} r={13} c={C.navy} on={C.sun} />
        <Person x={74} y={118} r={11} c={C.wine} on={C.rose} />
        <Person x={22} y={120} r={11} c={C.forest} on={C.mint} />
      </>
    ),
  },

  "twitter-marketing-strategy": {
    bg: C.violet,
    alt: "a roadside billboard at dusk showing a heart and rising bars, with a city behind it",
    art: (
      <>
        <Dot x={250} y={84} r={52} c={C.coral} />
        <Fill d="M-20 230V92H10V70H40V88H58V54H86V96H236V76H262V94H282V60H306V88H340V230Z" c={C.plum} />
        <Line d="M18 82H32M66 66V80M78 66V80M290 72V84M246 88H254" c={C.sun} w={4} dash="0 9" />
        <Box x={-20} y={122} w={360} h={120} c={C.ink} />
        <Line d="M-20 132H340" c={C.sun} w={4} dash="22 18" />
        <Line d="M112 98V122M208 98V122" c={C.steel} w={8} />
        <At x={16} y={13} s={0.9}>
        <Line d="M108 6V-6H118M160 6V-6H170M212 6V-6H222" c={C.steel} w={4} />
        <Box x={72} y={6} w={176} h={92} r={7} c={C.steel} />
        <Box x={79} y={13} w={162} h={78} r={3} c={C.cream} />
        <Fill d="M118 -4L98 91H142ZM170 -4L150 91H194ZM222 -4L202 91H241V80Z" c={C.sun} o={0.4} />
        <Fill d={heartD(120, 50, 22)} c={C.red} />
        <Box x={164} y={60} w={14} h={22} r={3} c={C.amber} />
        <Box x={184} y={46} w={14} h={36} r={3} c={C.aqua} />
        <Box x={204} y={28} w={14} h={54} r={3} c={C.violet} />
        <Box x={64} y={98} w={192} h={6} r={3} c={C.grey} />
        </At>
      </>
    ),
  },

  "typefully-vs-tweet-hunter": {
    bg: C.coral,
    alt: "a white chess queen facing a dark chess queen across a checkered board",
    art: (
      <>
        <Fill d="M196 -90H340V230H68Z" c={C.blue} />
        <Box x={-20} y={112} w={360} h={130} c={C.cream} />
        <g fill={C.ink}>
          {[0, 1, 2, 3, 4, 5].map((row) =>
            [0, 1, 2, 3, 4].map((i) => <rect key={`${row}-${i}`} x={i * 72 + (row % 2) * 36 - 10} y={112 + row * 20} width={36} height={20} />),
          )}
        </g>
        <Oval x={106} y={124} rx={34} ry={7} c={C.wine} o={0.35} />
        <Oval x={214} y={124} rx={34} ry={7} c={C.navy} o={0.35} />
        <At x={106} y={124} s={1.2}>
          <Queen c={C.white} shade={C.sand} />
        </At>
        <At x={214} y={124} s={1.2}>
          <Queen c={C.ink} shade={C.plum} />
        </At>
      </>
    ),
  },
};
