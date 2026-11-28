"use client";

import { useMemo, useState } from "react";
import { IconCheck } from "@/components/icons";
import { BorderBeam } from "@/components/motion/border-beam";
import { Stat, inputClass } from "@/components/tools/ui";
import { BIO_LIMIT, bioLength } from "@/lib/bio";
import { profileCheck, type Banner, type Frequency, type LinkChoice, type Photo, type Pinned } from "@/lib/profile-check";

function Choice<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T | undefined;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-bold">{legend}</legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-sm font-semibold ${
              value === o.value ? "border-accent bg-accent-soft text-accent-ink" : "border-border-strong bg-white text-text-2 hover:border-accent/50"
            }`}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="size-4 accent-[var(--accent)]" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** A self-check of your own X profile: six answers, a score out of 100 and the fixes worth most points first. */
export function XProfileChecker() {
  const [photo, setPhoto] = useState<Photo>();
  const [banner, setBanner] = useState<Banner>();
  const [bio, setBio] = useState("");
  const [pinned, setPinned] = useState<Pinned>();
  const [link, setLink] = useState<LinkChoice>();
  const [frequency, setFrequency] = useState<Frequency>();
  const r = useMemo(() => profileCheck({ photo, banner, bio, pinned, link, frequency }), [photo, banner, bio, pinned, link, frequency]);
  const n = bioLength(bio.trim());

  return (
    <div className="grid gap-6 text-left lg:grid-cols-[1.15fr_1fr]">
      <div className="group relative space-y-5 rounded-3xl bg-white p-5 shadow-float ring-1 ring-hairline sm:p-7">
        <BorderBeam mode="focus" />
        <Choice name="photo" legend="1. Profile photo" value={photo} onChange={setPhoto} options={[{ value: "face", label: "A clear photo of my face" }, { value: "logo", label: "A logo or illustration" }, { value: "none", label: "No photo (default avatar)" }]} />
        <Choice name="banner" legend="2. Header image" value={banner} onChange={setBanner} options={[{ value: "custom", label: "Says what I do" }, { value: "generic", label: "Generic or stock image" }, { value: "none", label: "No header image" }]} />
        <div>
          <label htmlFor="pc-bio" className="text-sm font-bold">
            3. Paste your bio
          </label>
          <textarea id="pc-bio" value={bio} rows={3} maxLength={400} placeholder="Designer helping SaaS founders..." onChange={(e) => setBio(e.target.value)} className={`mt-1.5 ${inputClass} h-auto py-3 font-medium`} />
          <p className={`mt-1 text-xs tabular-nums ${n > BIO_LIMIT ? "text-danger" : "text-muted"}`}>
            {n} / {BIO_LIMIT} characters
          </p>
        </div>
        <Choice name="pinned" legend="4. Pinned post" value={pinned} onChange={setPinned} options={[{ value: "best", label: "Recent, shows my best work" }, { value: "old", label: "Old or random" }, { value: "none", label: "No pinned post" }]} />
        <Choice name="link" legend="5. Link in profile" value={link} onChange={setLink} options={[{ value: "yes", label: "Site, newsletter or product" }, { value: "no", label: "No link" }]} />
        <Choice name="frequency" legend="6. How often you post" value={frequency} onChange={setFrequency} options={[{ value: "daily", label: "Daily or almost daily" }, { value: "few", label: "A few times a week" }, { value: "weekly", label: "About once a week" }, { value: "rare", label: "Less than once a week" }]} />
      </div>
      <div className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-live="polite">
        {r.status === "ok" ? (
          <>
            <Stat tone="accent" label="Profile score" value={`${r.score} / 100`} sub={r.fixes.length ? `${r.fixes.length} fix${r.fixes.length > 1 ? "es" : ""} to make` : "Nothing to fix. Nice work."} />
            {r.fixes.length ? (
              <div className="rounded-3xl border border-hairline bg-white p-5 shadow-[var(--shadow-hair)]">
                <h2 className="text-sm font-bold">Fix these first</h2>
                <ol className="mt-3 space-y-3">
                  {r.fixes.map((f) => (
                    <li key={f.area} className="flex gap-3 text-sm">
                      <span className="mt-0.5 shrink-0 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-bold tabular-nums text-accent-ink">+{f.points}</span>
                      <span>
                        <strong className="text-text">{f.area}:</strong> <span className="text-text-2">{f.text}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            {r.good.length ? (
              <div className="rounded-3xl border border-hairline bg-surface-2 p-5">
                <h2 className="text-sm font-bold">Already good</h2>
                <ul className="mt-3 space-y-2 text-sm text-text-2">
                  {r.good.map((g) => (
                    <li key={g} className="flex gap-2">
                      <IconCheck size={16} className="mt-0.5 shrink-0 text-ok" /> {g}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : (
          <Stat tone="accent" label="Profile score" value="-" sub={`Answer all six questions (${r.answered} of ${r.total} so far)`} />
        )}
        <p className="text-xs text-muted">A self-check from your own answers, not a score from X. Nothing is fetched from your profile and nothing you type is sent anywhere.</p>
      </div>
    </div>
  );
}
