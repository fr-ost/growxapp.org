import type { ReactNode } from "react";
import { AuthBusyProvider } from "@/components/auth/busy";
import { IconCheck } from "@/components/icons";
import { TrialDays } from "@/components/trial-days";
import { Container, Notice } from "@/components/ui/primitives";
import { TRIAL_DAYS } from "@/config/pricing";
import { isSupabaseConfigured } from "@/lib/env";

const perks = ["Auto follow, scheduler, AI writer and analytics", "Safety limits built into every run", "Never asks for your X password"];

/** Shared layout for log in, sign up and the password pages: the form on white, and what GrowX gives you beside it. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <section className="track-edge track-straight flex flex-1">
      <Container className="grid items-center gap-x-20 gap-y-10 py-10 sm:py-14 lg:grid-cols-2">
        <div className="mx-auto w-full max-w-md">
          <h1 className="text-page font-extrabold">{title}</h1>
          <p className="mt-3 text-lg leading-relaxed text-text-2">{subtitle}</p>
          <div className="mt-8 space-y-5">
            {!isSupabaseConfigured() ? (
              <Notice tone="warn" title="Sign-in is temporarily unavailable">
                The account service is not configured on this deployment.
              </Notice>
            ) : null}
            <AuthBusyProvider>{children}</AuthBusyProvider>
          </div>
        </div>
        <aside className="on-ink hidden rounded-3xl bg-ink p-10 text-white lg:block xl:p-12">
          <h2 className="text-section font-extrabold">Everything you need to grow on X, in one Chrome extension.</h2>
          <ul className="mt-8 space-y-3.5 text-[1.0625rem]">
            {perks.map((t) => (
              <li key={t} className="flex gap-3">
                <IconCheck size={20} className="mt-0.5 shrink-0 text-accent-on-ink" /> {t}
              </li>
            ))}
          </ul>
          <TrialDays className="mt-12 h-10 rounded-full bg-accent px-4" />
          <p className="mt-4 font-semibold">{TRIAL_DAYS} days of Premium, free. No credit card.</p>
        </aside>
      </Container>
    </section>
  );
}
