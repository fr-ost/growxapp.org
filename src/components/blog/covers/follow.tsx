/** Covers for the posts on following, followers, lists and accounts. One scene per post, keyed by slug (see kit.tsx). */
import {
  At, Box, C, Dot, Fill, Line, Oval, Person, Smile, arcD, cloudD, gearD, heartD, sparkleD, starD, tipD, waterD, type Covers,
} from "@/components/blog/covers/kit";

/** An envelope centred on (0, 0) with a heart seal. */
const Envelope = ({ c = C.white, flap = C.sand }: { c?: string; flap?: string }) => (
  <>
    <Box x={-20} y={-14} w={40} h={28} r={4} c={c} />
    <Fill d="M-20 -11L0 6L20 -11V-14H-20Z" c={flap} />
    <Fill d={heartD(0, 3, 5)} c={C.red} />
  </>
);

/** A house with a door and two windows, its floor on (x, y). */
const House = ({ x, y, w, h, c, roof, door }: { x: number; y: number; w: number; h: number; c: string; roof: string; door: string }) => (
  <>
    <Box x={x} y={y - h} w={w} h={h} c={c} />
    <Fill d={`M${x - 6} ${y - h}L${x + w / 2} ${y - h - w * 0.55}L${x + w + 6} ${y - h}Z`} c={roof} />
    <Fill d={`M${x + w / 2 - 6} ${y}v-14a6 6 0 0 1 12 0v14Z`} c={door} />
    <Box x={x + 6} y={y - h + 7} w={9} h={9} r={2} c={C.sun} />
    <Box x={x + w - 15} y={y - h + 7} w={9} h={9} r={2} c={C.sun} />
  </>
);

/** A glass jar 62 wide and 84 high from (x, y), with marbles inside. */
const Jar = ({ x, y, lid, marbles }: { x: number; y: number; lid: string; marbles: [number, number, string][] }) => (
  <>
    <Box x={x} y={y} w={68} h={84} r={16} c={C.white} o={0.55} />
    {marbles.map(([mx, my, c]) => (
      <Dot key={`${mx} ${my}`} x={x + mx} y={y + my} r={8.5} c={c} />
    ))}
    <Line d={`M${x + 9} ${y + 20}V${y + 58}`} c={C.white} w={5} />
    <Box x={x + 4} y={y - 10} w={60} h={14} r={5} c={lid} />
  </>
);

/** A shoe print pointing up: sole and heel, centred on (0, 0). */
const Print = ({ c, o }: { c: string; o?: number }) => (
  <>
    <Oval x={0} y={-6} rx={7} ry={11} c={c} o={o} />
    <Box x={-5} y={8} w={10} h={9} r={4.5} c={c} o={o} />
  </>
);

export const followCovers: Covers = {
  "auto-dm-new-followers-twitter": {
    bg: C.peach,
    alt: "a blue mailbox with its flag up and an envelope sticking out, with two more letters flying in",
    art: (
      <>
        <Dot x={40} y={56} r={34} c={C.amber} o={0.55} />
        <Fill d={cloudD(214, 34, 1.2) + cloudD(96, -36, 1.3)} c={C.white} o={0.8} />
        <Fill d="M-20 112Q90 88 190 110T340 104V230H-20Z" c={C.leaf} />
        <Fill d="M-20 128Q120 108 340 130V230H-20Z" c={C.green} />
        <Box x={166} y={88} w={14} h={62} c={C.brown} />
        <Fill d="M122 96V60a26 26 0 0 1 26 -26H206a26 26 0 0 1 26 26V96Z" c={C.blue} />
        <Fill d="M122 96V60a26 26 0 0 1 52 0V96Z" c={C.navy} />
        <At x={136} y={70} deg={-8}>
          <Envelope />
        </At>
        <Line d="M206 70V24" c={C.wine} w={5} />
        <Fill d="M206 20H232L226 29L232 38H206Z" c={C.red} />
        <At x={68} y={36} deg={-16}>
          <Envelope c={C.cream} flap={C.rose} />
        </At>
        <Line d="M34 52Q20 62 6 60M44 64Q28 80 8 82" c={C.white} w={3.5} dash="1 8" />
        <At x={74} y={92} deg={10} s={0.8}>
          <Envelope c={C.white} flap={C.sky} />
        </At>
      </>
    ),
  },

  "auto-follow-back-twitter": {
    bg: C.teal,
    alt: "a yellow boomerang flying a full loop out and back to the person who threw it",
    art: (
      <>
        <Dot x={236} y={46} r={86} c={C.aqua} o={0.35} />
        <Fill d={waterD(122, 7, 60)} c={C.deep} />
        <Line d="M92 78C130 10 250 -6 276 40S200 128 104 102" c={C.cream} w={4} dash="1 11" />
        <Line d={tipD(98, 100, 192, 13)} c={C.cream} w={5} />
        <At x={222} y={50} deg={24}>
          <Line d="M-42 28L-10 -18Q0 -30 10 -18L42 28" c={C.deep} w={24} t="translate(3 7)" />
          <Line d="M-42 28L-10 -18Q0 -30 10 -18L42 28" c={C.sun} w={24} />
          <Line d="M-44 13L-27 25M-39 6L-22 18M44 13L27 25M39 6L22 18" c={C.red} w={4.5} />
          <Dot x={0} y={-21} r={5} c={C.red} />
        </At>
        <Person x={62} y={92} r={29} c={C.coral} />
        <Person x={278} y={106} r={15} c={C.lilac} on={C.plum} />
      </>
    ),
  },

  "why-twitter-auto-follow-tools-broke": {
    bg: "#6d7fa3",
    alt: "a broken robot with a cracked head, a spring sticking out and smoke rising, behind hazard tape",
    art: (
      <>
        <Fill d="M206 22a13 13 0 0 1 12 -18a16 16 0 0 1 28 -8a14 14 0 0 1 22 14a11 11 0 0 1 -6 16H214Z" c={C.ink} o={0.35} />
        <Fill d="M236 -14a12 12 0 0 1 10 -18a15 15 0 0 1 28 -4a12 12 0 0 1 8 22Z" c={C.ink} o={0.22} />
        <Line d="M182 34l10 -5l-14 -6l14 -6l-12 -6l12 -5" c={C.grey} w={4} />
        <Dot x={194} y={4} r={5.5} c={C.red} />
        <Line d="M128 32L112 12" c={C.ink} w={5} />
        <Dot x={110} y={9} r={6} c={C.amber} />
        <Box x={92} y={56} w={14} h={26} r={5} c={C.steel} />
        <Box x={214} y={56} w={14} h={26} r={5} c={C.steel} />
        <Box x={104} y={30} w={112} h={78} r={18} c={C.ice} />
        <Fill d="M190 30H198a18 18 0 0 1 18 18V90a18 18 0 0 1 -18 18H184Z" c={C.steel} o={0.6} />
        <Box x={116} y={44} w={88} h={44} r={10} c={C.ink} />
        <Dot x={140} y={64} r={9} c={C.amber} />
        <Dot x={140} y={64} r={4} c={C.ink} />
        <Line d="M171 66q8 -9 17 0" c={C.coral} w={5} />
        <Line d="M134 98l7 -5l7 5l7 -5l7 5l7 -5l7 5l7 -5" c={C.navy} w={3.5} />
        <Line d="M160 30L152 42L166 50L156 62" c={C.navy} w={3} />
        <Fill d={gearD(62, 90, 14, 10, 8)} c={C.sun} />
        <Dot x={62} y={90} r={4.5} c="#6d7fa3" />
        <Fill d={gearD(256, 74, 11, 7.5, 7)} c={C.grey} />
        <Dot x={256} y={74} r={3.5} c="#6d7fa3" />
        <Box x={-20} y={114} w={360} h={18} c={C.amber} />
        <Fill d="M0 114H14L0 132H-14ZM34 114H48L34 132H20ZM68 114H82L68 132H54ZM102 114H116L102 132H88ZM136 114H150L136 132H122ZM170 114H184L170 132H156ZM204 114H218L204 132H190ZM238 114H252L238 132H224ZM272 114H286L272 132H258ZM306 114H320L306 132H292Z" c={C.ink} />
        <Box x={-20} y={150} w={360} h={90} c={C.navy} o={0.35} />
      </>
    ),
  },

  "follow-for-follow-twitter": {
    bg: C.blush,
    alt: "two round characters on a seesaw, one up and one down, taking turns",
    art: (
      <>
        <Dot x={160} y={122} r={128} c={C.rose} o={0.45} />
        <Fill d={cloudD(28, 34, 1) + cloudD(246, 26, 1.1) + cloudD(150, -40, 1.4)} c={C.white} />
        <Box x={-20} y={124} w={360} h={110} c={C.aqua} />
        <Line d="M30 124v-6M36 124v-9M42 124v-6M284 124v-7M290 124v-10M296 124v-6" c={C.teal} w={3.5} />
        <Fill d="M160 92L186 126H134Z" c={C.plum} />
        <At x={160} y={88} deg={13}>
          <Dot x={-82} y={-26} r={23} c={C.amber} />
          <Smile x={-82} y={-27} r={23} />
          <Dot x={82} y={-26} r={23} c={C.violet} />
          <Smile x={82} y={-27} r={23} c={C.white} />
          <Box x={-112} y={-5} w={224} h={11} r={5.5} c={C.red} />
          <Line d="M-56 -5V-20M56 -5V-20" c={C.wine} w={5} />
        </At>
        <Dot x={160} y={92} r={7} c={C.sun} />
        <Line d="M44 86V56M280 40V68" c={C.wine} w={4.5} />
        <Line d={tipD(44, 54, -90, 10) + tipD(280, 70, 90, 10)} c={C.wine} w={4.5} />
      </>
    ),
  },

  "twitter-follower-ratio": {
    bg: C.lilac,
    alt: "two glass jars on a shelf, one with three marbles and one almost full",
    art: (
      <>
        <Line d="M10 -80H330M-10 -56H330M10 -32H330M-10 -8H330M10 16H330M-10 40H330M10 64H330M-10 88H330" c={C.white} w={5} o={0.6} dash="0 40" />
        <Box x={-20} y={120} w={360} h={14} c={C.violet} />
        <Box x={-20} y={134} w={360} h={8} c={C.plum} />
        <Box x={60} y={134} w={14} h={40} c={C.plum} />
        <Box x={246} y={134} w={14} h={40} c={C.plum} />
        <Oval x={96} y={120} rx={42} ry={4} c={C.plum} o={0.4} />
        <Oval x={224} y={120} rx={42} ry={4} c={C.plum} o={0.4} />
        <Jar x={62} y={35} lid={C.coral} marbles={[[18, 73, C.blue], [36, 73, C.amber], [27, 58, C.coral]]} />
        <Jar
          x={190}
          y={35}
          lid={C.teal}
          marbles={[
            [14, 73, C.red], [32, 74, C.sun], [51, 73, C.aqua], [23, 58, C.violet], [41, 58, C.coral], [57, 57, C.blue], [12, 48, C.amber],
            [31, 43, C.green], [49, 41, C.red], [20, 29, C.blue], [38, 27, C.sun], [55, 25, C.violet],
          ]}
        />
        <Dot x={160} y={62} r={6} c={C.plum} />
        <Dot x={160} y={92} r={6} c={C.plum} />
      </>
    ),
  },

  "mass-follow-twitter-limits": {
    bg: C.ice,
    alt: "a traffic light showing amber, with a queue of accounts waiting at the stop line",
    art: (
      <>
        <Fill d="M-20 110V48H22V22H60V62H92V110ZM198 110V40H238V64H262V14H304V52H340V110Z" c={C.sky} o={0.55} />
        <Line d="M30 34H52M30 46H52M206 52H230M206 64H230M270 28H296M270 40H296M270 52H296" c={C.white} w={5} dash="0 11" />
        <Box x={-20} y={104} w={360} h={130} c={C.steel} />
        <Box x={-20} y={104} w={360} h={6} c={C.grey} />
        <Line d="M-20 170H340" c={C.white} w={6} dash="24 20" />
        <Box x={132} y={112} w={8} h={120} c={C.white} />
        <Dot x={186} y={58} r={50} c={C.amber} o={0.35} />
        <Box x={180} y={104} w={12} h={34} c={C.navy} />
        <Box x={168} y={132} w={36} h={8} r={4} c={C.navy} />
        <Box x={158} y={4} w={56} h={108} r={16} c={C.navy} />
        <Dot x={186} y={26} r={14} c={C.wine} />
        <Dot x={186} y={58} r={15} c={C.amber} />
        <Dot x={181} y={53} r={5} c={C.sun} />
        <Dot x={186} y={90} r={14} c={C.forest} />
        <Line d={arcD(186, 26, 17, 205, 335) + arcD(186, 58, 18, 205, 335) + arcD(186, 90, 17, 205, 335)} c={C.steel} w={4} />
        <Person x={108} y={116} r={16} c={C.red} />
        <Person x={70} y={116} r={16} c={C.violet} />
        <Person x={32} y={116} r={16} c={C.teal} />
      </>
    ),
  },

  "unfollow-inactive-accounts-twitter": {
    bg: "#a99be8",
    alt: "a broom sweeping sleeping grey account tokens into a pile of dust, leaving a clean sparkling floor",
    art: (
      <>
        <Box x={-20} y={108} w={360} h={130} c={C.violet} />
        <Line d="M-20 128H340M40 108L-10 230M150 108L140 230M262 108L300 230" c={C.plum} w={2} o={0.35} />
        <Fill d={sparkleD(246, 34, 13) + sparkleD(282, 66, 9) + sparkleD(262, 118, 10)} c={C.white} />
        <At x={164} y={70} deg={36}>
          <Box x={-5} y={-130} w={10} h={128} r={5} c={C.sand} />
          <Box x={1} y={-130} w={4} h={128} r={2} c={C.tan} />
          <Fill d="M-18 -4H18L32 52H-32Z" c={C.amber} />
          <Line d="M-12 20L-20 48M-3 20L-6 48M7 20L8 48M15 20L22 48" c={C.orange} w={3} />
          <Box x={-21} y={-8} w={42} h={18} r={6} c={C.red} />
        </At>
        <Fill d={cloudD(26, 126, 1.5) + cloudD(76, 132, 1.3)} c={C.white} o={0.55} />
        {([[56, 102, 17], [90, 112, 15], [28, 118, 13], [62, 58, 12], [98, 80, 9]] as [number, number, number][]).map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} fill={C.grey} />
            <path d={`M${x - r * 0.55} ${y - 1}q${r * 0.2} ${r * 0.24} ${r * 0.4} 0M${x + r * 0.15} ${y - 1}q${r * 0.2} ${r * 0.24} ${r * 0.4} 0M${x - 2} ${y + r * 0.45}h4`} fill="none" stroke={C.ink} strokeOpacity={0.6} strokeWidth={1.8} strokeLinecap="round" />
          </g>
        ))}
        <Dot x={36} y={76} r={4} c={C.white} o={0.7} />
        <Dot x={78} y={34} r={3} c={C.white} o={0.7} />
        <Dot x={20} y={50} r={2.5} c={C.white} o={0.7} />
      </>
    ),
  },

  "who-unfollowed-me-on-twitter": {
    bg: C.amber,
    alt: "a trail of footprints walking away, with a magnifying glass over the red one",
    art: (
      <>
        <Fill d="M-20 -90H120L-20 90ZM340 230H170L340 60Z" c={C.sun} o={0.6} />
        {([[38, 122, 44], [70, 92, 56], [104, 106, 62], [130, 66, 58], [262, 14, 40], [292, 30, 48]] as [number, number, number][]).map(([x, y, deg]) => (
          <At key={x} x={x} y={y} deg={deg} s={1.05}>
            <Print c={C.brown} o={0.75} />
          </At>
        ))}
        <Line d="M222 92L254 124" c={C.wine} w={16} />
        <Line d="M230 100L254 124" c={C.coral} w={6} />
        <Dot x={194} y={60} r={47} c={C.wine} />
        <Dot x={194} y={60} r={38} c={C.ice} />
        <At x={194} y={60} deg={52} s={2.1}>
          <Print c={C.red} />
        </At>
        <Line d={arcD(194, 60, 31, 190, 245)} c={C.white} w={5} />
      </>
    ),
  },

  "twitter-lists-guide": {
    bg: C.sand,
    alt: "an open filing cabinet drawer with five coloured folders, each holding one group of accounts",
    art: (
      <>
        <Dot x={60} y={-10} r={80} c={C.cream} o={0.7} />
        <Dot x={280} y={150} r={90} c={C.cream} o={0.7} />
        <Box x={84} y={-60} w={152} h={280} r={8} c={C.deep} />
        <Box x={94} y={-50} w={132} h={64} r={5} c={C.teal} />
        <Box x={140} y={-8} w={40} h={7} r={3.5} c={C.sun} />
        <Box x={94} y={24} w={132} h={60} c={C.ink} />
        {([[C.violet, 26, 74], [C.coral, 34, 120], [C.sun, 44, 150], [C.pool, 54, 88], [C.orange, 64, 124]] as [string, number, number][]).map(([c, y, tab]) => (
          <g key={c}>
            <path d={`M96 ${y + 8}a5 5 0 0 1 5 -5H${tab + 24}l5 -9h32l5 9H219a5 5 0 0 1 5 5V${y + 60}H96Z`} fill={c} />
            <circle cx={tab + 45} cy={y + 3} r={4} fill={C.white} />
          </g>
        ))}
        <Fill d="M74 86H246L238 142H82Z" c={C.ink} o={0.25} />
        <Box x={72} y={82} w={176} h={56} r={7} c={C.aqua} />
        <Box x={72} y={126} w={176} h={12} r={6} c={C.teal} />
        <Box x={134} y={92} w={52} h={16} r={3} c={C.cream} />
        <Box x={142} y={98} w={36} h={4} r={2} c={C.ink} o={0.3} />
        <Box x={136} y={114} w={48} h={8} r={4} c={C.sun} />
        <Box x={94} y={156} w={132} h={64} r={5} c={C.teal} />
        <Box x={140} y={196} w={40} h={7} r={3.5} c={C.sun} />
      </>
    ),
  },

  "x-communities-guide": {
    bg: "#f08fae",
    alt: "a street of five colourful houses with trees in front of a setting sun",
    art: (
      <>
        <Dot x={160} y={78} r={118} c={C.peach} o={0.5} />
        <Dot x={160} y={78} r={70} c={C.sun} />
        <Fill d="M-20 104Q60 74 150 98T340 92V230H-20Z" c={C.plum} o={0.55} />
        <Box x={-20} y={122} w={360} h={110} c={C.forest} />
        <House x={28} y={122} w={44} h={42} c={C.aqua} roof={C.deep} door={C.cream} />
        <House x={134} y={122} w={52} h={62} c={C.cream} roof={C.red} door={C.blue} />
        <House x={82} y={122} w={42} h={36} c={C.coral} roof={C.wine} door={C.sun} />
        <House x={196} y={122} w={42} h={44} c={C.amber} roof={C.brown} door={C.wine} />
        <House x={248} y={122} w={44} h={34} c={C.sky} roof={C.navy} door={C.coral} />
        <g fill={C.green}>
          {[14, 77, 129, 191, 243, 306].map((x, i) => (
            <ellipse key={x} cx={x} cy={i % 2 ? 114 : 106} rx={i % 2 ? 6 : 10} ry={i % 2 ? 10 : 18} />
          ))}
        </g>
        <Line d="M-20 134H340" c={C.sand} w={7} dash="16 12" />
      </>
    ),
  },

  "twitter-shadowban": {
    bg: "#1c1036",
    alt: "a white ghost floating in front of a big yellow moon at night, above bare trees",
    art: (
      <>
        <Dot x={186} y={62} r={86} c={C.violet} o={0.22} />
        <Dot x={186} y={62} r={60} c={C.sun} />
        <Dot x={212} y={36} r={9} c={C.amber} o={0.6} />
        <Dot x={226} y={70} r={6} c={C.amber} o={0.6} />
        <Dot x={206} y={98} r={11} c={C.amber} o={0.6} />
        <Line d="M28 24V24M62 -20V-20M74 58V58M22 82V82M284 22V22M304 74V74M258 -14V-14M104 10V10M120 -50V-50M210 -60V-60M40 -60V-60" c={C.white} w={4} />
        <Fill d="M-20 118Q70 96 170 118T340 108V230H-20Z" c={C.plum} />
        <Line d="M48 124V74M48 100L28 80M48 92L66 70M28 80L22 66M66 70L64 56M48 80L38 62" c={C.ink} w={5} />
        <Line d="M288 122V92M288 108L302 92M288 102L276 88" c={C.ink} w={4.5} />
        <Fill d="M118 118V58a34 34 0 0 1 68 0V118Q180 106 175 118Q169 130 163 118Q158 106 152 118Q146 130 141 118Q135 106 129 118Q124 126 118 118Z" c={C.white} />
        <Fill d="M168 28a34 34 0 0 1 18 30V118Q180 106 175 118Q172 124 169 122C176 92 176 52 168 28Z" c={C.lilac} />
        <Oval x={140} y={58} rx={5} ry={8} c={C.ink} />
        <Oval x={162} y={58} rx={5} ry={8} c={C.ink} />
        <Oval x={151} y={78} rx={5} ry={7} c={C.ink} />
        <Dot x={131} y={71} r={5} c={C.rose} />
        <Dot x={171} y={71} r={5} c={C.rose} />
        <Fill d="M118 84Q100 80 102 66Q114 74 120 68ZM186 84Q204 78 202 64Q190 72 184 66Z" c={C.white} />
      </>
    ),
  },

  "twitter-bio-ideas": {
    bg: C.blue,
    alt: "an ID badge on a red lanyard with a photo, a name bar and three small icons",
    art: (
      <>
        <Line d="M-60 60L90 -90M-60 170L200 -90M0 230L320 -90M110 230L390 -50M220 230L390 60" c={C.sky} w={30} o={0.22} />
        <Fill d="M96 -90H122L170 14H152ZM224 -90H198L150 14H168Z" c={C.red} />
        <Fill d="M224 -90H198L150 14H160Z" c={C.wine} o={0.45} />
        <Box x={148} y={10} w={24} h={15} r={4} c={C.grey} />
        <Box x={98} y={30} w={132} h={100} r={12} c={C.navy} o={0.45} />
        <Box x={92} y={24} w={132} h={100} r={12} c={C.white} />
        <Fill d="M92 48V36a12 12 0 0 1 12 -12H212a12 12 0 0 1 12 12V48Z" c={C.coral} />
        <Box x={144} y={29} w={32} h={7} r={3.5} c={C.wine} />
        <Box x={102} y={56} w={46} h={58} r={8} c={C.sun} />
        <Fill d="M108 114C108 98 114 94 125 94S142 98 142 114Z" c={C.violet} />
        <Oval x={125} y={78} rx={11} ry={13} c={C.sand} />
        <Fill d="M112 80C108 62 118 58 126 59C136 58 142 66 138 80C136 74 132 71 124 71C118 71 114 74 112 80Z" c={C.brown} />
        <Box x={158} y={58} w={54} h={10} r={5} c={C.ink} />
        <Box x={158} y={75} w={44} h={6} r={3} c={C.grey} />
        <Box x={158} y={86} w={50} h={6} r={3} c={C.grey} />
        <Dot x={165} y={106} r={8} c={C.red} />
        <Fill d={heartD(165, 106, 3.6)} c={C.white} />
        <Dot x={186} y={106} r={8} c={C.amber} />
        <Fill d={starD(186, 106, 5)} c={C.white} />
        <Dot x={207} y={106} r={8} c={C.aqua} />
        <Line d="M203 106H211M207 102V110" c={C.white} w={2.5} />
      </>
    ),
  },
};
