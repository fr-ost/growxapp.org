"use client";

import { useMemo, useState } from "react";
import { IconCheck } from "@/components/icons";
import { BorderBeam } from "@/components/motion/border-beam";
import { CopyButton, inputClass } from "@/components/tools/ui";
import { HANDLE_MAX, HANDLE_MIN, checkHandle, usernameIdeas } from "@/lib/username";

/** Handle ideas from a name and niche words, plus a local format check. Availability is checked on X, never here. */
export function UsernameGenerator() {
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [own, setOwn] = useState("");
  const ideas = useMemo(() => usernameIdeas(name, niche), [name, niche]);
  const check = useMemo(() => checkHandle(own), [own]);

  return (
    <div className="grid gap-6 text-left lg:grid-cols-[1fr_1.15fr]">
      <div className="group relative space-y-4 rounded-3xl bg-white p-5 shadow-float ring-1 ring-hairline sm:p-7">
        <BorderBeam mode="focus" />
        <div>
          <label htmlFor="un-name" className="text-sm font-bold">
            Your name or brand
          </label>
          <input id="un-name" value={name} maxLength={60} placeholder="Sam Rivera" onChange={(e) => setName(e.target.value)} className={`mt-1 ${inputClass} h-11 font-medium`} />
        </div>
        <div>
          <label htmlFor="un-niche" className="text-sm font-bold">
            Niche words (comma separated)
          </label>
          <input id="un-niche" value={niche} maxLength={80} placeholder="design, SaaS" onChange={(e) => setNiche(e.target.value)} className={`mt-1 ${inputClass} h-11 font-medium`} />
        </div>
        <div className="border-t border-hairline pt-4">
          <label htmlFor="un-own" className="text-sm font-bold">
            Check a username you like
          </label>
          <input id="un-own" value={own} maxLength={40} placeholder="@your_name" onChange={(e) => setOwn(e.target.value)} className={`mt-1 ${inputClass} h-11 font-medium`} />
          {own.trim() ? (
            <p className={`mt-2 text-sm ${check.ok ? "text-ok" : "text-danger"}`} aria-live="polite">
              {check.ok ? `@${check.handle} fits the format: ${HANDLE_MIN} to ${HANDLE_MAX} characters, letters, numbers and underscores.` : check.problems.join(" ")}
            </p>
          ) : null}
        </div>
        <p className="text-xs text-muted">This tool checks only length and characters. Whether a username is free, only X can tell: look it up on X before you decide.</p>
      </div>
      <div className="rounded-3xl border border-hairline bg-surface-2 p-5 sm:p-7" aria-live="polite">
        <h2 className="text-sm font-bold">
          Username ideas <span className="font-semibold tabular-nums text-muted">({ideas.length})</span>
        </h2>
        {ideas.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2" data-testid="username-list">
            {ideas.map((u) => (
              <li key={u} className="flex items-center justify-between gap-2 rounded-2xl border border-hairline bg-white px-4 py-2.5 shadow-[var(--shadow-hair)]">
                <span className="min-w-0 truncate font-semibold">
                  <IconCheck size={14} className="mr-1 inline text-ok" aria-hidden="true" />@{u}
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  <a
                    href={`https://x.com/${u}`}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="text-xs font-semibold text-accent-ink underline-offset-4 hover:underline"
                    aria-label={`Look up @${u} on X`}
                  >
                    Look up
                  </a>
                  <CopyButton value={u} label="Copy" />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-text-2">Type your name and a few niche words to see ideas.</p>
        )}
      </div>
    </div>
  );
}
