import { TrialDays } from "@/components/trial-days";
import { TRIAL_DAYS } from "@/config/pricing";

/** The free Premium trial as a ticket, beside the pricing headline. Decoration: the headline's own text says the same. */
export function TrialTicket() {
  return (
    <div aria-hidden="true" data-decor="" className="ticket ml-auto max-w-[25rem] rounded-3xl bg-accent text-white">
      <div className="px-8 pb-7 pt-8">
        <p className="flex items-baseline gap-3 font-display font-extrabold tracking-[-0.03em]">
          <span className="text-[7rem] leading-[0.76]">{TRIAL_DAYS}</span> <span className="text-4xl">days</span>
        </p>
        <p className="mt-7 text-xl font-bold leading-snug">Every Premium feature, free to try</p>
        <TrialDays className="mt-5" />
      </div>
      <p className="mx-6 flex h-20 items-center border-t-2 border-dashed border-white/55 px-2 font-semibold">No credit card, once per account</p>
    </div>
  );
}
