"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CwsButton } from "@/components/cws-link";
import { demoDay, laneDots, lanePath, laneRadius, TRACK_SIZE, TURN } from "@/components/home/track";
import { IconCalendar, IconChevronDown, IconGauge, IconGift, IconLayers, IconUserX } from "@/components/icons";
import { PACE_PRESETS } from "@/config/paces";
import { PhoneHandoff } from "@/components/phone-handoff";
import { Facts, TrustStrip } from "@/components/trust-strip";
import { LinkButton } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import s from "./hero.module.css";

/** Demo people, as in the product pictures: the one GrowX follows next, and the one after. */
const PEOPLE = [
  { handle: "ruthbuilds60", score: 92, via: "indiebuilders" },
  { handle: "tomasmakes14", score: 88, via: "indiebuilders" },
] as const;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
const Bar = ({ of }: { of: number }) => (
  <span className={s.bar}>
    <i style={{ width: `${Math.round(of * 100)}%` }} />
  </span>
);

/** The popup of the extension with the chosen pace. `arrived`: the runner has reached it, so one more person was followed. */
function Popup({ pace, arrived }: { pace: (typeof PACE_PRESETS)[number]; arrived: boolean }) {
  const day = demoDay(pace);
  const more = arrived ? 1 : 0;
  const done = day.done + more;
  const hour = day.hour + more;
  const wait = arrived ? day.after : day.next;
  const person = PEOPLE[more];
  return (
    <div className={s.gx} role="img" aria-label={`The GrowX popup with the ${pace.name} pace running: ${done} of about ${pace.perDay} follows done today (demo data)`}>
      <div className={s.row}>
        <span className={s.icon} />
        <span className={s.brand}>
          <span className={s.word} />
          <small>{pace.premium ? <em>Premium</em> : <>Free <em>Try Premium {TRIAL_DAYS} days free</em></>}</small>
        </span>
        <span className={s.tool}><IconUserX size={16} /></span>
        <span className={s.tool}><IconLayers size={16} /></span>
      </div>
      <div className={s.card}>
        <span className={s.me}>S</span>
        <span className={s.who}>
          <b>Sam Rivera</b>
          <small>@growwithsam</small>
        </span>
        <span className={s.count}>
          <b>3.6K</b>
          <small>+17 today</small>
        </span>
      </div>
      <div className={s.run}>
        <div className={s.row}>
          <span className={s.pill}><i />Running</span>
          <span className={`${s.pill} ${s.pace}`}><IconGauge size={14} />{pace.name} pace<IconChevronDown size={14} /></span>
        </div>
        <div className={s.main}>
          <span className={s.ring}>
            <svg viewBox="0 0 92 92">
              <circle cx="46" cy="46" r="42" />
              <circle cx="46" cy="46" r="42" pathLength={100} strokeDasharray={`${((done / pace.perDay) * 100).toFixed(1)} 100`} />
            </svg>
            <span>
              <b>{done}</b>
              <small>of {pace.perDay} today</small>
            </span>
          </span>
          <span className={s.side}>
            <small>Next follow in</small>
            <b>{clock(wait)}</b>
            <Bar of={arrived ? 0.06 : 0.42} />
            <span className={s.next}>
              <span>{person.handle[0].toUpperCase()}</span>
              <span>
                <b>@{person.handle}</b>
                <small>score {person.score}, via @{person.via}</small>
              </span>
            </span>
          </span>
        </div>
        <p>Following people from your sources, one at a time.</p>
        <div className={s.meters}>
          <span><small>This hour</small><b>{hour}/{pace.perHour}</b><Bar of={hour / pace.perHour} /></span>
          <span><small>Queue</small><b>{186 - more}</b><Bar of={0.74} /></span>
        </div>
        <div className={s.controls}><span>Pause</span><span>Stop</span></div>
      </div>
      <div className={s.tiles}>
        <span><small>Follow-back rate</small><b>22%</b></span>
        <span><small>This month</small><b>+682</b></span>
        <span><small>Followed</small><b>2.3K</b></span>
      </div>
      <div className={`${s.card} ${s.write}`}>
        <span>Write a post, next 1:00 PM</span>
        <span className={s.streak}><b>13</b> days</span>
        <span className={s.tool}><IconCalendar size={16} /></span>
      </div>
      <div className={s.links}>
        <span><IconLayers size={15} />Open dashboard</span>
        <span><IconGift size={15} />Refer and earn</span>
      </div>
    </div>
  );
}

/** Drawn once: the four lanes. */
const lanes = PACE_PRESETS.map((p, i) => <path key={p.id} d={lanePath(i)} />);

/**
 * The first screen of the home page. The track is the four paces of GrowX: pick a lane and the popup runs at that pace.
 * One thing moves, on arrival and after every pick: the next person runs along the lane, out of sight behind the popup or
 * round the bend, and is counted in the popup.
 * `news` stands under the track, next to what the dots mean.
 */
export function Hero({ definition, news }: { definition: string; news: ReactNode }) {
  const [picked, setPicked] = useState(0);
  /** The lane whose runner has reached the popup. */
  const [arrived, setArrived] = useState(-1);
  const runner = useRef<HTMLSpanElement>(null);
  const picker = useRef<HTMLFieldSetElement>(null);
  const pace = PACE_PRESETS[picked];

  // CSS runs the animation, from the first paint on; when it is over the popup counts. It may be over before this code is
  // here: "finished" is then already settled. With reduced motion there is no animation and the numbers stay put.
  useEffect(() => {
    let gone = false;
    // A lane picked on the page before this code was here (slow connection): the browser has marked it, React has not heard.
    const marked = Array.from(picker.current?.elements ?? []).findIndex((e) => (e as HTMLInputElement).checked);
    if (marked >= 0 && marked !== picked) queueMicrotask(() => gone || setPicked(marked));
    runner.current?.getAnimations?.()[0]?.finished.then(
      () => gone || setArrived(picked),
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [picked]);

  return (
    <>
      <section className={s.hero}>
        <div className={s.track} style={{ ...TRACK_SIZE, "--x": `${TURN.x}px`, "--y": `${TURN.y}px` } as CSSProperties} aria-hidden="true">
          <svg viewBox={`0 0 ${TRACK_SIZE.width} ${TRACK_SIZE.height}`}>
            {lanes}
            {PACE_PRESETS.map((p, i) => (
              <path key={p.id} d={lanePath(i)} className={i === picked ? `${s.dots} ${s.on}` : s.dots} strokeDasharray={laneDots(p)} />
            ))}
          </svg>
          <span key={picked} ref={runner} className={picked ? `${s.runner} ${s.round}` : s.runner} style={{ "--i": picked, "--r": `${laneRadius(picked)}px` } as CSSProperties}>
            {PEOPLE[0].handle[0].toUpperCase()}
          </span>
        </div>
        <Container className={s.body}>
          <div className={s.text}>
            <h1 className="font-extrabold">GrowX, the Chrome extension for X (Twitter) growth</h1>
            <p className={s.lead}>{definition}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <CwsButton campaign="home" content="hero" size="lg">
                Add to Chrome, it&apos;s free
              </CwsButton>
              <LinkButton href="/signup" variant="secondary" size="lg">
                Create free account
              </LinkButton>
            </div>
            <PhoneHandoff className="mt-5" />
            <TrustStrip campaign="home" className="mt-5" />
            <Facts items={["Free plan forever", `${TRIAL_DAYS}-day Premium trial, no credit card`, "Never asks for your X password"]} className="mt-2.5" />
          </div>
          <div className={s.popup}>
            <Popup pace={pace} arrived={arrived === picked} />
          </div>
        </Container>
        <fieldset ref={picker} className={s.lanes}>
          <legend className="sr-only">Pick a pace</legend>
          {PACE_PRESETS.map((p, i) => (
            <label key={p.id}>
              <input type="radio" name="pace" value={p.id} checked={i === picked} onChange={() => setPicked(i)} />
              <b>{p.name}</b> <span>about {p.perDay} a day</span>
            </label>
          ))}
        </fieldset>
      </section>
      <Container className={s.note}>
        <p>Every dot is one follow. Pick a lane to see its pace. The popup shows demo data.</p>
        {news}
      </Container>
    </>
  );
}
