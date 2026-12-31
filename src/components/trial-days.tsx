import { TRIAL_DAYS } from "@/config/pricing";

/** The free trial as a stretch of the track: one white dot for each day. A picture only, the text beside it says it in words. */
export function TrialDays({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden="true" className={`flex items-center justify-between ${className}`}>
      {Array.from({ length: TRIAL_DAYS }, (_, day) => (
        <i key={day} className="size-2 rounded-full bg-white" />
      ))}
    </span>
  );
}
