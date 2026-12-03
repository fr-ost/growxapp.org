"use client";

import { useMemo, useState } from "react";
import { BorderBeam } from "@/components/motion/border-beam";
import { NumberField, Stat, fmtNum, inputClass, parseCount } from "@/components/tools/ui";
import { growthEstimate, parseRate } from "@/lib/growth-calc";
import { BASE_FOLLOWING_CAP } from "@/lib/x-math";

const fmtDec = (v: number) => (v >= 10 ? Math.round(v).toLocaleString("en") : v.toFixed(1));

/** Days and follows to a follower goal. The formula is printed under the tool on the page. */
export function GrowthCalculator() {
  const [current, setCurrent] = useState("");
  const [goal, setGoal] = useState("");
  const [daily, setDaily] = useState("");
  const [rate, setRate] = useState("");
  const est = useMemo(
    () => growthEstimate({ current: parseCount(current), goal: parseCount(goal), dailyFollows: parseCount(daily), followBackRate: parseRate(rate) }),
    [current, goal, daily, rate],
  );
  const ok = est.status === "ok" ? est : null;
  const why =
    est.status === "incomplete"
      ? "Fill in all four fields"
      : est.status === "invalid-rate"
        ? "Use a follow-back rate above 0 and up to 100"
        : est.status === "reached"
          ? "You already have this many followers"
          : `At ${fmtNum(parseCount(daily))} follows a day`;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <div className="group relative space-y-4 rounded-3xl bg-white p-5 shadow-float ring-1 ring-hairline sm:p-7">
        <BorderBeam mode="focus" />
        <NumberField id="gc-current" label="Followers now" value={current} onChange={setCurrent} />
        <NumberField id="gc-goal" label="Follower goal" value={goal} onChange={setGoal} />
        <NumberField id="gc-daily" label="Follows per day" value={daily} onChange={setDaily} hint="For scale: GrowX's free Slow pace is about 100 a day." />
        <div>
          <label htmlFor="gc-rate" className="text-sm font-bold">
            Follow-back rate (%)
          </label>
          <input
            id="gc-rate"
            inputMode="decimal"
            autoComplete="off"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            placeholder="Your own rate"
            className={`mt-1.5 ${inputClass}`}
          />
          <p className="mt-1 text-xs text-muted">Enter your own number: the share of people you follow who follow you back. It varies a lot by account and source.</p>
        </div>
      </div>
      <div className="grid content-start gap-4 sm:grid-cols-2" aria-live="polite">
        <Stat tone="accent" label="Estimated days to goal" value={est.status === "reached" ? "0" : ok ? fmtNum(ok.days) : "-"} sub={why} />
        <Stat label="Follows needed" value={ok ? fmtNum(ok.follows) : "-"} sub={ok ? `To gain ${fmtNum(ok.needed)} followers` : "Followers needed / follow-back rate"} />
        <Stat label="New followers a day" value={ok ? fmtDec(ok.gainedPerDay) : "-"} sub="From follow-backs only" />
        <Stat label="Followers to gain" value={ok ? fmtNum(ok.needed) : "-"} sub="Goal minus followers now" />
        {ok && ok.follows > BASE_FOLLOWING_CAP ? (
          <p className="rounded-2xl bg-surface-2 px-5 py-4 text-sm text-text-2 ring-1 ring-hairline sm:col-span-2">
            That is more than {fmtNum(BASE_FOLLOWING_CAP)} follows. X limits how many accounts you can follow and does not publish an exact number (a common estimate is 5,000, then about 10% above your follower count), so plan to unfollow accounts that don&apos;t follow back along the way.
          </p>
        ) : null}
        <p className="text-xs text-muted sm:col-span-2">An estimate, not a promise: it ignores unfollows, followers you gain without following anyone, and any limit X sets on a given day.</p>
      </div>
    </div>
  );
}
