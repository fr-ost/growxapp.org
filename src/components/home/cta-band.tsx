import { CwsButton } from "@/components/cws-link";
import { EdgeNote } from "@/components/edge-note";
import { LinkButton } from "@/components/ui/button";

/** The last thing on a page: the whole lap of the running track, with the way to start in the middle (.lap in globals.css). */
export function CtaBand({
  campaign,
  title = "Start growing on X today.",
  body = "Install GrowX for free and create your account in under a minute. Try every Premium feature for 14 days: no credit card, no commitment.",
  signup = true,
  since,
}: {
  /** The page, for the store link's UTM tag (see src/lib/cws.ts campaignFor). */
  campaign: string;
  title?: string;
  body?: string;
  /** False leaves only the store button (the ad landing page). */
  signup?: boolean;
  /** The version of the feature the page is about, when it is newer than most (see EdgeNote). */
  since?: string;
}) {
  return (
    <section className="sec overflow-clip">
      <div className="lap">
        <h2 className="mx-auto max-w-2xl text-section font-extrabold sm:text-[2.75rem] sm:leading-[1.08]">{title}</h2>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-text-2">{body}</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
          <CwsButton campaign={campaign} content="end-cta" since={since} size="lg">
            Add to Chrome, free
          </CwsButton>
          {signup ? (
            <LinkButton href="/signup" variant="secondary" size="lg">
              Create free account
            </LinkButton>
          ) : null}
        </div>
        <EdgeNote since={since} className="mt-4 justify-center" />
      </div>
    </section>
  );
}
