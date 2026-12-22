/** Covers for the posts on reach, analytics and tools. One scene per post, keyed by slug (see kit.tsx). */
import {
  At, Box, C, Dot, Fill, Line, Oval, arcD, cloudD, heartD, n, pieceD, polar, sliceD, sparkleD, type Covers,
} from "@/components/blog/covers/kit";

/** A heart balloon with a shine and a knot. */
const HeartBalloon = ({ x, y, d, c }: { x: number; y: number; d: number; c: string }) => (
  <>
    <Fill d={heartD(x, y, d)} c={c} />
    <Fill d={`M${x - 4} ${y + d * 1.1 + 5}h8l-4 -7Z`} c={c} />
    <Line d={`M${x - d * 0.72} ${y - d * 0.3}q${d * 0.04} ${-d * 0.34} ${d * 0.36} ${-d * 0.36}`} c={C.white} w={4} o={0.75} />
  </>
);

/** A firework round (x, y): a ring of strokes between two rings of dots, each one a dashed circle. */
const Burst = ({ x, y, R, count, c, c2 }: { x: number; y: number; R: number; count: number; c: string; c2: string }) => {
  const step = (r: number) => (2 * Math.PI * r) / count;
  return (
    <g fill="none" stroke={c2} strokeLinecap="round">
      <circle cx={x} cy={y} r={n(R * 0.52)} stroke={c} strokeWidth={n(R * 0.46)} strokeLinecap="butt" strokeDasharray={`3 ${n(step(n(R * 0.52)) - 3)}`} />
      <circle cx={x} cy={y} r={R} strokeWidth={6} strokeDasharray={`0 ${step(R).toFixed(2)}`} />
      <circle cx={x} cy={y} r={n(R * 0.22)} strokeWidth={3} strokeDasharray={`0 ${(step(n(R * 0.22)) * 2).toFixed(2)}`} />
    </g>
  );
};

/** A domino 34 wide and 66 high, standing on its bottom right corner at (0, 0). Pips: one count per half. */
const PIPS: [number, number][][] = [[], [[0, 0]], [[-7, -7], [7, 7]], [[-7, -7], [0, 0], [7, 7]], [[-7, -7], [7, -7], [-7, 7], [7, 7]], [[-7, -7], [7, -7], [0, 0], [-7, 7], [7, 7]]];
const Domino = ({ top, bottom, c }: { top: number; bottom: number; c: string }) => (
  <>
    <Box x={-30} y={-66} w={34} h={66} r={6} c={C.wine} o={0.45} />
    <Box x={-34} y={-66} w={34} h={66} r={6} c={C.white} />
    <Line d="M-28 -33H-6" c={C.grey} w={2.5} />
    <Line d={[...PIPS[top].map(([x, y]) => `M${x - 17} ${y - 49}v0.1`), ...PIPS[bottom].map(([x, y]) => `M${x - 17} ${y - 16}v0.1`)].join("")} c={c} w={7} />
  </>
);

const slices: [number, number, string][] = [[-90, 72, C.violet], [72, 162, C.coral], [162, 222, C.sun]];

export const measureCovers: Covers = {
  "how-to-get-more-likes-on-twitter": {
    bg: "#b9dcff",
    alt: "a bunch of heart shaped balloons in reds and pinks floating up past the clouds",
    art: (
      <>
        <Fill d={cloudD(18, 62, 1.5) + cloudD(248, 112, 1.4) + cloudD(222, 28, 0.9) + cloudD(40, 150, 1.6) + cloudD(210, -40, 1.6)} c={C.white} />
        <Line d="M112 64C118 104 150 108 160 150M150 58C152 92 158 118 160 150M196 62C196 98 166 116 160 150M132 96C140 116 154 126 160 150M178 98C178 118 164 128 160 150M160 150V230" c={C.wine} w={2.5} />
        <HeartBalloon x={112} y={42} d={19} c={C.coral} />
        <HeartBalloon x={196} y={40} d={20} c={C.wine} />
        <HeartBalloon x={154} y={34} d={23} c={C.red} />
        <HeartBalloon x={130} y={80} d={16} c={C.orange} />
        <HeartBalloon x={178} y={80} d={17} c={C.rose} />
      </>
    ),
  },

  "how-to-get-more-reposts-on-twitter": {
    bg: C.red,
    alt: "a row of white dominoes falling one into the next",
    art: (
      <>
        <Box x={-20} y={118} w={360} h={120} c={C.wine} />
        <Fill d="M-20 -90H60L-20 118ZM340 -90V40L300 -90Z" c={C.coral} o={0.5} />
        <Line d="M48 46Q64 22 90 20M34 36Q54 6 88 4" c={C.white} w={5} o={0.8} />
        <At x={45} y={118} deg={62}><Domino top={3} bottom={5} c={C.violet} /></At>
        <At x={121} y={118} deg={44}><Domino top={2} bottom={4} c={C.blue} /></At>
        <At x={184} y={118} deg={24}><Domino top={5} bottom={1} c={C.green} /></At>
        <At x={238} y={118} deg={8}><Domino top={4} bottom={2} c={C.orange} /></At>
        <At x={284} y={118}><Domino top={1} bottom={3} c={C.red} /></At>
      </>
    ),
  },

  "how-to-get-more-views-on-twitter": {
    bg: C.orange,
    alt: "a pair of binoculars with a heart in one lens and rising bars in the other",
    art: (
      <>
        <Fill d="M114 72L-60 -90H40ZM206 72L380 -90H280ZM114 72L-60 230H60ZM206 72L380 230H260Z" c={C.amber} o={0.6} />
        <Box x={92} y={6} w={42} h={40} r={9} c={C.night} />
        <Box x={186} y={6} w={42} h={40} r={9} c={C.night} />
        <Box x={88} y={10} w={50} h={9} r={4.5} c={C.plum} />
        <Box x={182} y={10} w={50} h={9} r={4.5} c={C.plum} />
        <Box x={132} y={46} w={56} h={34} r={8} c={C.plum} />
        <Box x={148} y={34} w={24} h={16} r={4} c={C.red} />
        <Line d="M155 37V47M160 37V47M165 37V47" c={C.wine} w={2} />
        <Dot x={112} y={82} r={44} c={C.night} />
        <Dot x={208} y={82} r={44} c={C.night} />
        <Dot x={112} y={82} r={35} c={C.sun} />
        <Dot x={208} y={82} r={35} c={C.sun} />
        <Dot x={112} y={82} r={31} c={C.pool} />
        <Dot x={208} y={82} r={31} c={C.pool} />
        <Fill d={heartD(112, 86, 13)} c={C.red} />
        <Box x={192} y={88} w={8} h={13} r={2} c={C.violet} />
        <Box x={204} y={79} w={8} h={22} r={2} c={C.violet} />
        <Box x={216} y={69} w={8} h={32} r={2} c={C.violet} />
        <Line d={arcD(112, 82, 24, 195, 240) + arcD(208, 82, 24, 195, 240)} c={C.white} w={5} />
      </>
    ),
  },

  "how-to-go-viral-on-twitter": {
    bg: "#0f1a45",
    alt: "fireworks in red, yellow and green bursting over a city skyline at night",
    art: (
      <>
        <Line d="M20 -20V-20M150 -60V-60M62 -50V-50M300 -40V-40M296 26V26M20 60V60M150 12V12" c={C.white} w={3} o={0.7} />
        <Line d="M88 118Q86 88 92 62M200 118Q204 88 204 60M268 118Q270 104 270 96" c={C.sun} w={3} o={0.55} dash="1 7" />
        <Burst x={92} y={44} R={34} count={10} c={C.coral} c2={C.rose} />
        <Burst x={204} y={46} R={40} count={12} c={C.amber} c2={C.sun} />
        <Burst x={272} y={82} R={22} count={8} c={C.aqua} c2={C.mint} />
        <Burst x={146} y={88} R={18} count={8} c={C.violet} c2={C.lilac} />
        <Burst x={36} y={92} R={16} count={8} c={C.sky} c2={C.white} />
        <Fill d="M-20 230V116H8V104H34V122H58V98H70L76 86L82 98H96V118H124V108H152V122H178V96H206V116H232V106H246V122H270V112H300V120H340V230Z" c={C.ink} />
        <Line d="M14 114H28M74 108H90M74 118H90M130 118H146M184 106H200M184 116H200M236 116H242M276 122H294" c={C.sun} w={3.5} dash="0 8" />
      </>
    ),
  },

  "twitter-algorithm-explained": {
    bg: C.ink,
    alt: "a mixing desk with four coloured sliders at different levels and three dials",
    art: (
      <>
        <Line d="M-20 -70H340M-20 -42H340M-20 -14H340M-20 14H340M-20 42H340M-20 70H340M-20 98H340M-20 126H340M-20 154H340M-20 182H340M-20 210H340M6 -90V230M34 -90V230M62 -90V230M90 -90V230M118 -90V230M146 -90V230M174 -90V230M202 -90V230M230 -90V230M258 -90V230M286 -90V230M314 -90V230" c={C.violet} w={1} o={0.35} />
        <Box x={52} y={10} w={216} h={122} r={14} c={C.plum} />
        <Box x={52} y={10} w={216} h={122} r={14} c={C.violet} o={0.25} />
        {([[80, 44, C.coral], [112, 78, C.sun], [144, 34, C.aqua], [176, 62, C.sky]] as [number, number, string][]).map(([x, y, c]) => (
          <g key={x}>
            <path d={`M${x} 26V116`} stroke={C.ink} strokeWidth={7} strokeLinecap="round" />
            <path d={`M${x} ${y}V116`} stroke={c} strokeWidth={7} strokeLinecap="round" />
            <rect x={x - 12} y={y - 7} width={24} height={15} rx={4} fill={C.white} />
            <path d={`M${x - 6} ${y + 0.5}h12`} stroke={c} strokeWidth={3} strokeLinecap="round" />
          </g>
        ))}
        {([[34, 215, C.amber], [72, 300, C.leaf], [110, 250, C.rose]] as [number, number, string][]).map(([y, a, c]) => (
          <g key={y}>
            <path d={arcD(230, y, 17, 135, a)} fill="none" stroke={c} strokeWidth={4} strokeLinecap="round" />
            <circle cx={230} cy={y} r={11} fill={C.white} />
            <path d={`M230 ${y}L${polar(230, y, 8, a).join(" ")}`} stroke={C.ink} strokeWidth={3.5} strokeLinecap="round" />
          </g>
        ))}
      </>
    ),
  },

  "twitter-analytics-guide": {
    bg: C.cream,
    alt: "a large ring chart with one slice pulled out, next to four rows of coloured bars",
    art: (
      <>
        <Line d="M-20 -76H340M-20 -48H340M-20 -20H340M-20 8H340M-20 36H340M-20 64H340M-20 92H340M-20 120H340M-20 148H340M-20 176H340M-20 204H340M20 -90V230M48 -90V230M76 -90V230M104 -90V230M132 -90V230M160 -90V230M188 -90V230M216 -90V230M244 -90V230M272 -90V230M300 -90V230" c={C.sky} w={1.5} o={0.5} />
        {slices.map(([a, b, c]) => (
          <Fill key={a} d={sliceD(110, 70, 28, 55, a, b)} c={c} />
        ))}
        <Fill d={sliceD(103, 60, 28, 55, 222, 270)} c={C.aqua} />
        <Dot x={110} y={70} r={14} c={C.navy} />
        <Line d="M104 74L109 69L112 72L117 65" c={C.white} w={3} />
        {([[C.violet, 86], [C.coral, 62], [C.sun, 46], [C.aqua, 34]] as [string, number][]).map(([c, w], i) => (
          <g key={c}>
            <rect x={188} y={24 + i * 26} width={14} height={14} rx={4} fill={c} />
            <rect x={210} y={26 + i * 26} width={w} height={10} rx={5} fill={C.navy} />
          </g>
        ))}
      </>
    ),
  },

  "twitter-analytics-tools": {
    bg: C.leaf,
    alt: "a microscope looking at a tiny bar chart on a glass slide",
    art: (
      <>
        <Dot x={160} y={64} r={104} c={C.mint} o={0.75} />
        <Box x={-20} y={122} w={360} h={110} c={C.forest} />
        <Box x={98} y={112} w={126} h={14} r={7} c={C.navy} />
        <Line d="M190 112C228 98 230 46 190 34" c={C.navy} w={15} />
        <Box x={176} y={82} w={34} h={11} r={5} c={C.navy} />
        <Box x={106} y={88} w={80} h={8} r={4} c={C.navy} />
        <Box x={118} y={82} w={50} h={6} r={2} c={C.white} />
        <Box x={128} y={74} w={6} h={8} c={C.violet} />
        <Box x={137} y={69} w={6} h={13} c={C.orange} />
        <Box x={146} y={64} w={6} h={18} c={C.red} />
        <At x={170} y={36} deg={24}>
          <Box x={-14} y={-26} w={28} h={46} r={6} c={C.white} />
          <Box x={3} y={-26} w={11} h={46} r={5} c={C.steel} o={0.6} />
          <Box x={-9} y={-40} w={18} h={16} r={4} c={C.navy} />
          <Box x={-15} y={-4} w={30} h={9} c={C.red} />
          <Box x={-8} y={20} w={16} h={14} r={3} c={C.amber} />
        </At>
        <Dot x={214} y={74} r={11} c={C.amber} />
        <Dot x={214} y={74} r={5} c={C.orange} />
        <Line d="M92 74L118 78" c={C.navy} w={3.5} dash="1 8" />
        <Dot x={62} y={62} r={32} c={C.navy} />
        <Dot x={62} y={62} r={27} c={C.white} />
        <Box x={46} y={66} w={8} h={12} r={2} c={C.violet} />
        <Box x={58} y={56} w={8} h={22} r={2} c={C.orange} />
        <Box x={70} y={46} w={8} h={32} r={2} c={C.red} />
        <Fill d={sparkleD(262, 38, 10)} c={C.white} />
      </>
    ),
  },

  "best-twitter-growth-tools": {
    bg: "#5fcbc4",
    alt: "a red toolbox full of tools: a hammer, a screwdriver, a wrench and a ruler",
    art: (
      <>
        <Line d="M12 -78H330M12 -54H330M12 -30H330M12 -6H330M12 18H330M12 42H330M12 66H330M12 90H330" c={C.teal} w={5} o={0.45} dash="0 24" />
        <Box x={-20} y={122} w={360} h={110} c={C.deep} />
        <At x={108} y={66} deg={-14}>
          <Box x={-5} y={-32} w={10} h={62} r={3} c={C.sand} />
          <Fill d="M-20 -46H12Q22 -44 24 -34H12V-28H-20Z" c={C.navy} />
        </At>
        <At x={143} y={56} deg={-4}>
          <Box x={-8} y={-42} w={16} h={36} r={6} c={C.amber} />
          <Line d="M-3 -36V-14M3 -36V-14" c={C.orange} w={2.5} />
          <Box x={-3} y={-8} w={6} h={40} c={C.grey} />
        </At>
        <At x={180} y={60} deg={9}>
          <Fill d="M-6 34V-18A16 16 0 0 1 -9 -45V-30H9V-45A16 16 0 0 1 6 -18V34Z" c={C.white} />
          <Fill d="M0 34V-30H9V-45A16 16 0 0 1 6 -18V34Z" c={C.grey} />
        </At>
        <At x={214} y={58} deg={15}>
          <Box x={-9} y={-40} w={18} h={74} r={2} c={C.sun} />
          <Line d="M9 -32H3M9 -24H-1M9 -16H3M9 -8H-1M9 0H3M9 8H-1" c={C.brown} w={2} />
        </At>
        <Box x={82} y={74} w={156} h={56} r={8} c={C.red} />
        <Box x={82} y={112} w={156} h={18} r={8} c={C.wine} o={0.5} />
        <Box x={74} y={68} w={172} h={16} r={6} c={C.wine} />
        <Box x={146} y={76} w={28} h={20} r={4} c={C.amber} />
        <Box x={155} y={82} w={10} h={8} r={2} c={C.wine} />
      </>
    ),
  },

  "best-chrome-extensions-for-twitter": {
    bg: "#fbe9c9",
    alt: "a four piece jigsaw puzzle in four colours with the last piece about to click in",
    art: (
      <>
        <Dot x={-6} y={26} r={62} c={C.peach} o={0.7} />
        <Dot x={326} y={120} r={74} c={C.rose} o={0.6} />
        <Line d="M20 -60H300M20 -36H300M20 176H300M20 200H300" c={C.tan} w={5} o={0.4} dash="0 28" />
        <Fill d={pieceD(98, 14, 56, [0, 1, 1, 0])} c={C.red} />
        <Fill d={pieceD(98, 70, 56, [-1, 1, 0, 0])} c={C.sun} />
        <Fill d={pieceD(154, 70, 56, [-1, 0, 0, -1])} c={C.blue} />
        <At x={170} y={6} deg={11}>
          <Fill d={pieceD(4, 5, 56, [0, 0, 1, -1])} c={C.brown} o={0.3} />
          <Fill d={pieceD(0, 0, 56, [0, 0, 1, -1])} c={C.aqua} />
        </At>
        <Line d="M244 26L256 18M250 44H264M244 62L256 70" c={C.orange} w={5} />
      </>
    ),
  },

  "circleboom-pricing": {
    bg: "#7fdcb5",
    alt: "a pink piggy bank with a gold coin dropping in and a stack of coins beside it",
    art: (
      <>
        <Dot x={160} y={70} r={112} c={C.mint} o={0.7} />
        <Box x={-20} y={120} w={360} h={112} c={C.teal} />
        <Line d="M92 74C78 74 78 58 90 60S96 76 84 80" c={C.coral} w={5} />
        <Box x={120} y={98} w={16} h={26} r={5} c={C.coral} />
        <Box x={176} y={98} w={16} h={26} r={5} c={C.coral} />
        <Oval x={152} y={76} rx={58} ry={38} c={C.rose} />
        <Fill d="M96 86C108 118 196 122 208 86C200 108 176 114 152 114S104 108 96 86Z" c={C.coral} o={0.6} />
        <Fill d="M176 46L186 22L202 44Z" c={C.coral} />
        <Oval x={212} y={76} rx={10} ry={14} c={C.coral} />
        <Dot x={209} y={72} r={2.4} c={C.wine} />
        <Dot x={209} y={81} r={2.4} c={C.wine} />
        <Dot x={186} y={64} r={4.5} c={C.ink} />
        <Box x={128} y={39} w={36} h={6} r={3} c={C.wine} />
        <Dot x={146} y={20} r={14} c={C.orange} />
        <Dot x={144} y={19} r={13} c={C.sun} />
        <Line d={arcD(144, 19, 7.5, 0, 359)} c={C.amber} w={3} />
        <Line d="M122 12V24M166 12V24" c={C.white} w={4} />
        {[118, 108, 98, 88].map((y) => (
          <g key={y}>
            <ellipse cx={258} cy={y + 3} rx={21} ry={7} fill={C.orange} />
            <ellipse cx={258} cy={y} rx={21} ry={7} fill={C.sun} />
          </g>
        ))}
        {[118, 108].map((y) => (
          <g key={y}>
            <ellipse cx={52} cy={y + 3} rx={18} ry={6} fill={C.orange} />
            <ellipse cx={52} cy={y} rx={18} ry={6} fill={C.sun} />
          </g>
        ))}
      </>
    ),
  },
};
