/** Covers for the posts on writing, planning and replying. One scene per post, keyed by slug (see kit.tsx). */
import {
  At, Box, C, Dot, Fill, Line, Oval, arcD, around, bubbleD, cloudD, heartD, sparkleD, spokesD, starD, tipD, waterD, type Covers,
} from "@/components/blog/covers/kit";

/** A light bulb hanging from (0, 0). */
const Bulb = ({ c, lit }: { c: string; lit?: boolean }) => (
  <>
    {lit ? <Dot x={0} y={30} r={34} c={c} o={0.28} /> : null}
    {lit ? <Dot x={0} y={30} r={25} c={c} o={0.35} /> : null}
    <Fill d="M-7 12C-16 18 -17 32 -10 39A14 14 0 0 0 10 39C17 32 16 18 7 12Z" c={c} />
    <Box x={-7} y={0} w={14} h={13} r={3} c={C.steel} />
    <Line d="M-8 24Q-10 30 -7 35" c={C.white} w={3} o={0.7} />
  </>
);

/** A fish facing right, centred on (0, 0). */
const Fish = ({ c, fin }: { c: string; fin: string }) => (
  <>
    <Fill d="M-26 0L-48 -17C-43 -6 -43 6 -48 17Z" c={fin} />
    <Fill d="M-8 -16C0 -30 12 -28 16 -18Z" c={fin} />
    <Oval x={0} y={0} rx={34} ry={20} c={c} />
    <Fill d="M-6 -19.6C-1 -8 -1 8 -6 19.6L-16 17.6C-11 8 -11 -8 -16 -17.6Z" c={C.white} />
    <Fill d="M-2 6L-14 14L-2 16Z" c={fin} />
    <Dot x={19} y={-5} r={5} c={C.white} />
    <Dot x={20} y={-5} r={2.6} c={C.ink} />
  </>
);

/** A sticky note centred on (0, 0) with a pin and text bars. */
const Note = ({ c, pin, w = 62 }: { c: string; pin: string; w?: number }) => (
  <>
    <Box x={-w / 2 + 3} y={-27} w={w} h={62} c={C.brown} o={0.45} />
    <Box x={-w / 2} y={-31} w={w} h={62} c={c} />
    <Line d={`M${-w / 2 + 10} -4H${w / 2 - 12}M${-w / 2 + 10} 8H${w / 2 - 20}M${-w / 2 + 10} 20H${w / 2 - 14}`} c={C.ink} w={4} o={0.25} />
    <Dot x={0} y={-22} r={6} c={pin} />
    <Dot x={-2} y={-24} r={2} c={C.white} />
  </>
);

/** A table tennis paddle: the blade centred on (0, 0), the handle below. */
const Paddle = ({ c, dark }: { c: string; dark: string }) => (
  <>
    <Box x={-7} y={24} w={14} h={38} r={5} c={C.sand} />
    <Box x={1} y={24} w={6} h={38} r={3} c={C.tan} />
    <Dot x={0} y={0} r={33} c={dark} />
    <Dot x={-2} y={-2} r={31} c={c} />
    <Fill d="M-24 19H22A31 31 0 0 1 -26 17Z" c={C.sand} />
  </>
);

const PLAN = [C.coral, C.aqua, C.sun, C.violet, C.sky];

export const createCovers: Covers = {
  "how-to-schedule-tweets": {
    bg: C.coral,
    alt: "a ringing alarm clock with two yellow bells",
    art: (
      <>
        <Fill d="M-20 -90H70L-20 60ZM340 -90V230H250Z" c={C.red} o={0.55} />
        <Box x={-20} y={126} w={360} h={110} c={C.wine} />
        <Line d="M84 40Q70 58 72 82M66 30Q46 58 50 92M236 40Q250 58 248 82M254 30Q274 58 270 92" c={C.white} w={6} />
        <Line d="M126 110L112 130M194 110L208 130" c={C.navy} w={10} />
        <Line d="M160 26V10M148 9H172" c={C.navy} w={7} />
        <Fill d="M0 0A21 21 0 0 1 42 0Z" c={C.amber} t="translate(101 42) rotate(-38)" />
        <Fill d="M0 0A21 21 0 0 1 42 0Z" c={C.amber} t="translate(186 16) rotate(38)" />
        <Dot x={160} y={76} r={49} c={C.navy} />
        <Dot x={160} y={76} r={39} c={C.cream} />
        <Fill d="M160 76V37A39 39 0 0 1 198.6 81.4Z" c={C.sun} />
        <Line d={spokesD(160, 76, 31, 34, around(12))} c={C.navy} w={3} />
        <Line d="M160 76V50" c={C.navy} w={6} />
        <Line d="M160 76L182 79" c={C.red} w={5} />
        <Dot x={160} y={76} r={5.5} c={C.navy} />
      </>
    ),
  },

  "best-time-to-post-on-twitter": {
    bg: C.sky,
    alt: "a scene split into day and night, the sun and the moon on an arc of hours above a half clock",
    art: (
      <>
        <Box x={160} y={-90} w={180} h={320} c={C.navy} />
        <Fill d={cloudD(26, 40, 0.9) + cloudD(84, -30, 1.2)} c={C.white} o={0.85} />
        <Line d="M286 22V22M306 60V60M262 70V70M228 6V6M300 -20V-20M210 -50V-50M250 -40V-40" c={C.white} w={4} />
        <Line d={arcD(160, 118, 88, 184, 356)} c={C.white} w={3.5} dash="1 13" />
        <Line d={spokesD(98, 56, 21, 28, around(8))} c={C.amber} w={5} />
        <Dot x={98} y={56} r={16} c={C.sun} />
        <Dot x={222} y={56} r={17} c={C.cream} />
        <Dot x={230} y={50} r={14} c={C.navy} />
        <Fill d="M160 230V118H-20V230Z" c={C.leaf} />
        <Fill d="M160 230V118H340V230Z" c={C.deep} />
        <Fill d="M112 118A48 48 0 0 1 160 70V118Z" c={C.white} />
        <Fill d="M208 118A48 48 0 0 0 160 70V118Z" c={C.lilac} />
        <Line d={spokesD(160, 118, 37, 42, [200, 222.5, 245, 270, 295, 317.5, 340])} c={C.navy} w={3.5} />
        <Line d="M160 118L139 86" c={C.red} w={6} />
        <Dot x={160} y={118} r={8} c={C.red} />
        <Line d="M30 118v-9M38 118v-14M46 118v-8M276 118v-12M286 118v-8" c={C.forest} w={4} />
      </>
    ),
  },

  "how-to-write-a-twitter-thread": {
    bg: C.aqua,
    alt: "a wooden spool of red thread with a needle pulling the loose end through cloth",
    art: (
      <>
        <Fill d="M190 -90H340V230H150Z" c={C.teal} />
        <Line d="M182 -84L144 224" c={C.cream} w={4} dash="12 10" />
        <Fill d="M66 24a8 8 0 0 1 8 -8H146a8 8 0 0 1 8 8v8a8 8 0 0 1 -8 8H74a8 8 0 0 1 -8 -8Z" c={C.sand} />
        <Box x={76} y={36} w={68} h={74} c={C.red} />
        <Box x={122} y={36} w={22} h={74} c={C.wine} o={0.35} />
        <Line d="M76 46L144 40M76 57L144 51M76 68L144 62M76 79L144 73M76 90L144 84M76 101L144 95" c={C.rose} w={3} o={0.75} />
        <Fill d="M66 114a8 8 0 0 1 8 -8H146a8 8 0 0 1 8 8v8a8 8 0 0 1 -8 8H74a8 8 0 0 1 -8 -8Z" c={C.sand} />
        <Box x={122} y={16} w={32} h={24} r={8} c={C.tan} />
        <Box x={122} y={106} w={32} h={24} r={8} c={C.tan} />
        <Line d="M144 96C176 104 178 60 200 58S224 92 238 80S246 44 252 38" c={C.red} w={5} />
        <At x={246} y={62} deg={32}>
          <Fill d="M-5 -46a5 5 0 0 1 10 0L2.5 40L0 62L-2.5 40Z" c={C.white} />
          <Fill d="M0 -51a5 5 0 0 1 5 5L2.5 40L0 62Z" c={C.steel} />
          <Oval x={0} y={-39} rx={1.9} ry={6} c={C.teal} />
        </At>
        <Line d="M210 118H226M240 118H256M270 118H286" c={C.red} w={5} />
      </>
    ),
  },

  "twitter-content-calendar": {
    bg: C.sun,
    alt: "a desk calendar with coloured blocks planned across the month, next to a coffee cup",
    art: (
      <>
        <Box x={-20} y={118} w={360} h={120} c={C.orange} />
        <Line d="M-20 146H340M-20 182H340" c={C.brown} w={3} o={0.35} />
        <Fill d="M74 24H222L240 124H56Z" c={C.wine} o={0.35} />
        <Box x={62} y={16} w={168} h={106} r={9} c={C.white} />
        <Fill d="M62 40V25a9 9 0 0 1 9 -9H221a9 9 0 0 1 9 9V40Z" c={C.plum} />
        <Line d="M82 8V24M106 8V24M130 8V24M162 8V24M186 8V24M210 8V24" c={C.ink} w={5} />
        <Fill d="M56 116H236L244 130H48Z" c={C.plum} />
        {Array.from({ length: 21 }, (_, i) => {
          const planned = [0, 2, 3, 5, 8, 9, 11, 13, 14, 16, 18, 19].indexOf(i);
          return <rect key={i} x={71 + (i % 7) * 22} y={48 + Math.floor(i / 7) * 22} width={18} height={17} rx={4} fill={planned < 0 ? C.cream : PLAN[planned % PLAN.length]} />;
        })}
        <Line d="M284 92H292a9 9 0 0 1 0 18H282" c={C.red} w={6} />
        <Fill d="M252 84H288V112a14 14 0 0 1 -14 14H266a14 14 0 0 1 -14 -14Z" c={C.red} />
        <Oval x={270} y={84} rx={18} ry={4.5} c={C.brown} />
        <Line d="M262 72q-5 -7 0 -14t0 -14M276 72q-5 -7 0 -14t0 -14" c={C.white} w={4} />
      </>
    ),
  },

  "repurpose-content-for-twitter": {
    bg: C.ice,
    alt: "one sheet of paper folded into a paper boat and then into a paper plane",
    art: (
      <>
        <Fill d="M-20 -90L120 60L-20 170ZM340 230L190 100L340 -10Z" c={C.sky} o={0.4} />
        <Fill d="M40 230L160 96L260 230ZM90 -90L170 20L250 -90Z" c={C.white} o={0.65} />
        <Fill d="M36 36H74L90 52V112H36Z" c={C.navy} o={0.16} t="translate(4 5)" />
        <Fill d="M36 36H74L90 52V112H36Z" c={C.white} />
        <Fill d="M74 36L90 52H74Z" c={C.sky} />
        <Line d="M46 62H78M46 74H80M46 86H72M46 98H78" c={C.violet} w={4.5} />
        <Line d={`M100 76H112${tipD(114, 76, 0, 8)}M206 76H218${tipD(220, 76, 0, 8)}`} c={C.navy} w={5} />
        <Fill d="M160 32L188 82H132Z" c={C.rose} />
        <Fill d="M160 32L188 82H160Z" c={C.coral} />
        <Fill d="M124 78L160 90L196 78L182 108H138Z" c={C.red} />
        <Fill d="M160 90L196 78L182 108H160Z" c={C.wine} o={0.55} />
        <Line d="M118 116q7 -6 14 0t14 0t14 0t14 0t14 0t14 0" c={C.blue} w={4.5} />
        <Fill d="M228 72L292 36L270 104L256 82Z" c={C.amber} />
        <Fill d="M256 82L292 36L250 80L252 102Z" c={C.orange} />
        <Fill d="M228 72L292 36L250 80Z" c={C.sun} />
        <Line d="M236 108Q226 116 212 118" c={C.navy} w={3.5} dash="1 8" />
      </>
    ),
  },

  "tweet-ideas": {
    bg: C.night,
    alt: "a string of colourful light bulbs at night with the big yellow one glowing",
    art: (
      <>
        <Dot x={160} y={70} r={130} c={C.plum} />
        <Line d="M-20 -4Q60 50 160 18T340 -4" c={C.steel} w={4} />
        <Line d="M-20 -70Q90 -20 180 -56T340 -60" c={C.steel} w={4} />
        <At x={24} y={15} s={0.9}><Bulb c={C.coral} /></At>
        <At x={66} y={25}><Bulb c={C.aqua} /></At>
        <At x={112} y={25} s={0.9}><Bulb c={C.sky} /></At>
        <At x={162} y={17} s={1.8}><Bulb c={C.sun} lit /></At>
        <At x={212} y={7}><Bulb c={C.rose} /></At>
        <At x={256} y={3} s={1.1}><Bulb c={C.orange} /></At>
        <At x={298} y={1} s={0.9}><Bulb c={C.leaf} /></At>
        <Line d={spokesD(162, 71, 54, 63, [20, 55, 90, 125, 160])} c={C.sun} w={5} />
        <Fill d={sparkleD(60, 104, 8) + sparkleD(268, 98, 9) + sparkleD(226, 122, 5) + sparkleD(100, 124, 5)} c={C.white} />
      </>
    ),
  },

  "twitter-hooks": {
    bg: C.teal,
    alt: "an orange fish swimming up to a fishing hook that holds a small red heart",
    art: (
      <>
        <Box x={-20} y={-90} w={360} h={90} c={C.ice} />
        <Fill d={waterD(2, 9, 64)} c={C.aqua} />
        <Fill d={waterD(36, 8, 80, -40)} c={C.teal} />
        <Fill d="M-20 126Q60 112 150 126T340 120V230H-20Z" c={C.sand} />
        <Line d="M34 126C24 108 44 100 34 82M48 126C40 112 56 106 48 94M292 122C282 106 302 98 292 78M306 122C298 110 312 104 306 92" c={C.leaf} w={6} />
        <Line d="M206 -90V34" c={C.cream} w={2.5} />
        <Line d="M206 42V84a19 19 0 0 1 -38 0V76L178 84" c={C.white} w={7} />
        <Line d="M206 36m-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0" c={C.white} w={4} />
        <Fill d={heartD(187, 100, 11)} c={C.red} />
        <At x={104} y={76} deg={6}><Fish c={C.orange} fin={C.red} /></At>
        <At x={262} y={62} s={-0.5}><At x={0} y={0} deg={180}><Fish c={C.sun} fin={C.amber} /></At></At>
        <g fill="none" stroke={C.ice} strokeWidth={2.5}>
          <circle cx={152} cy={56} r={5} />
          <circle cx={160} cy={40} r={3.5} />
          <circle cx={148} cy={28} r={2.5} />
          <circle cx={244} cy={102} r={4} />
        </g>
      </>
    ),
  },

  "how-often-to-post-on-twitter": {
    bg: C.cream,
    alt: "a desk pendulum toy with five coloured balls, the first one swinging out in a steady rhythm",
    art: (
      <>
        <Dot x={160} y={70} r={122} c={C.sand} o={0.7} />
        <Line d="M134 22L77 76M134 22H140M154 22V96M174 22V96M194 22V96M214 22V96" c={C.ink} w={2.5} />
        <Line d="M92 118V20H240V118" c={C.ink} w={8} />
        <Box x={76} y={114} w={180} h={14} r={7} c={C.ink} />
        <Oval x={166} y={134} rx={110} ry={5} c={C.tan} o={0.5} />
        <Dot x={71} y={82} r={12} c={C.red} />
        <Dot x={154} y={96} r={12} c={C.amber} />
        <Dot x={178} y={96} r={12} c={C.aqua} />
        <Dot x={202} y={96} r={12} c={C.blue} />
        <Dot x={226} y={96} r={12} c={C.violet} />
        <Fill d="M66 76a3 3 0 0 1 4 -3ZM149 90a3 3 0 0 1 4 -3ZM173 90a3 3 0 0 1 4 -3ZM197 90a3 3 0 0 1 4 -3ZM221 90a3 3 0 0 1 4 -3Z" c={C.white} />
        <Line d="M44 62Q38 72 40 84M30 56Q22 72 26 90" c={C.orange} w={5} />
      </>
    ),
  },

  "pinned-tweet-ideas": {
    bg: C.tan,
    alt: "a cork board with colourful sticky notes and one large card held by a red pushpin",
    art: (
      <>
        <Line d="M14 -70H320M30 -40H320M6 -10H320M24 20H320M10 50H320M34 80H320M16 110H320M28 140H320M8 170H320M26 200H320" c={C.brown} w={3.5} o={0.4} dash="0 27" />
        <At x={62} y={48} deg={-9}><Note c={C.sun} pin={C.blue} /></At>
        <At x={262} y={46} deg={8}><Note c={C.pool} pin={C.violet} /></At>
        <At x={56} y={118} deg={6}><Note c={C.rose} pin={C.teal} /></At>
        <At x={268} y={118} deg={-7}><Note c={C.leaf} pin={C.orange} /></At>
        <At x={160} y={76} deg={-3}>
          <Box x={-48} y={-42} w={104} h={98} r={6} c={C.brown} o={0.5} />
          <Box x={-54} y={-48} w={104} h={98} r={6} c={C.white} />
          <Dot x={-36} y={-20} r={10} c={C.violet} />
          <Line d="M-18 -24H20M-18 -14H4" c={C.ink} w={5} o={0.4} />
          <Line d="M-42 4H36M-42 16H24M-42 28H32" c={C.grey} w={6} />
        </At>
        <Line d="M158 40L150 62" c={C.ink} w={3.5} />
        <At x={164} y={24} deg={20}>
          <Box x={-8} y={-10} w={16} h={18} c={C.wine} />
          <Box x={-13} y={-18} w={26} h={11} r={5} c={C.red} />
          <Box x={-17} y={6} w={34} h={11} r={5} c={C.red} />
        </At>
      </>
    ),
  },

  "twitter-hashtags-guide": {
    bg: C.amber,
    alt: "a chunky violet hash sign standing on a yellow background, casting a long shadow",
    art: (
      <>
        <Line d="M0 -80H330M20 -56H330M0 -32H330M20 -8H330M0 16H330M20 40H330M0 64H330M20 88H330M0 112H330M20 136H330M0 160H330M20 184H330M0 208H330" c={C.white} w={5} o={0.4} dash="0 40" />
        <Fill d="M194 14L340 160V230H280L120 126Z" c={C.orange} o={0.75} />
        <g fill="none" strokeWidth={20} strokeLinecap="round">
          <path d="M150 24L132 124M202 24L184 124M112 56H224M106 96H218" stroke={C.plum} />
          <path d="M146 20L128 120M198 20L180 120M108 52H220M102 92H214" stroke={C.plum} />
          <path d="M142 16L124 116M194 16L176 116M104 48H216M98 88H210" stroke={C.violet} />
        </g>
        <Line d="M140 14L138 25M192 14L190 25M104 45H126" c={C.lilac} w={6} />
        <Dot x={56} y={38} r={9} c={C.red} />
        <Dot x={262} y={36} r={6} c={C.red} />
        <Dot x={58} y={104} r={6} c={C.violet} />
      </>
    ),
  },

  "twitter-reply-strategy": {
    bg: C.green,
    alt: "two table tennis paddles, one red and one blue, with a ball bouncing between them",
    art: (
      <>
        <Line d="M-20 -60H340M-20 200H340M-20 70H340" c={C.white} w={5} o={0.75} />
        <Box x={154} y={-90} w={12} h={320} c={C.forest} />
        <Line d="M160 -84V224" c={C.white} w={3} dash="1 8" />
        <Line d="M104 48Q132 6 160 30T216 84" c={C.sun} w={4} dash="1 10" />
        <Oval x={78} y={92} rx={38} ry={34} c={C.forest} o={0.5} />
        <Oval x={262} y={82} rx={38} ry={34} c={C.forest} o={0.5} />
        <At x={66} y={64} deg={34}><Paddle c={C.red} dark={C.wine} /></At>
        <At x={252} y={56} deg={-28}><Paddle c={C.blue} dark={C.navy} /></At>
        <Dot x={186} y={52} r={12} c={C.white} />
        <Fill d="M186 64A12 12 0 0 0 197 48A14 14 0 0 1 186 64Z" c={C.grey} />
      </>
    ),
  },

  "how-to-increase-twitter-engagement": {
    bg: C.pool,
    alt: "a party popper bursting with hearts, stars, speech bubbles and streamers",
    art: (
      <>
        <Dot x={92} y={112} r={150} c={C.white} o={0.22} />
        <Dot x={92} y={112} r={94} c={C.white} o={0.28} />
        <Line d="M124 74C150 60 132 38 158 30S186 8 214 14" c={C.violet} w={6} />
        <Line d="M136 92C164 90 166 68 190 74S226 92 250 76" c={C.red} w={6} />
        <Line d="M110 66C112 46 98 38 108 18" c={C.orange} w={6} />
        <Line d="M142 108C168 116 184 104 204 114" c={C.blue} w={6} />
        <Fill d="M44 132L98 58L148 108Z" c={C.amber} />
        <Fill d="M62 107L80 83L114 118L88 123ZM44 132L54 118L66 128Z" c={C.red} />
        <Oval x={123} y={83} rx={36} ry={11} c={C.wine} t="rotate(45 123 83)" />
        <Fill d={heartD(172, 48, 12) + heartD(258, 34, 14)} c={C.red} />
        <Fill d={starD(214, 44, 12) + starD(76, 36, 9)} c={C.sun} />
        <Fill d={bubbleD(206, 86, 42, 24, 14, -1, 8)} c={C.white} />
        <Line d="M218 98H236" c={C.violet} w={5} dash="0 9" />
        <Fill d="M136 14l9 4l-4 8l-9 -4ZM276 72l8 -5l5 8l-8 5ZM172 88l8 3l-3 8l-8 -3ZM52 62l8 -4l4 8l-8 4ZM240 8l7 5l-5 7l-7 -5Z" c={C.violet} />
        <Fill d="M196 16l8 2l-2 8l-8 -2ZM150 62l8 -4l4 8l-8 4ZM270 104l8 3l-3 8l-8 -3ZM184 122l7 -4l4 7l-7 4Z" c={C.coral} />
        <Dot x={129} y={14} r={5} c={C.blue} />
      </>
    ),
  },
};
