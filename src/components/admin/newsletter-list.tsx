import { IconDownload } from "@/components/icons";
import { newsletterEmails } from "@/lib/marketing/list";
import { createAdminClient } from "@/lib/supabase/admin";

export const NEWSLETTER_ROW = "mb-4 flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-hairline bg-accent-soft/40 px-4 py-2.5 text-sm text-text-2";

/** On /admin/users: how many people are on the newsletter list, and the file for Resend. Render it for admins only. */
export async function NewsletterList() {
  const count = await newsletterEmails(createAdminClient()).then((l) => l.length, () => null);
  return (
    <div className={NEWSLETTER_ROW} data-testid="newsletter-list">
      <p>
        {count === null
          ? "Newsletter: the list could not be read. Reload the page to try again."
          : count === 0
            ? "Newsletter: nobody has ticked the box and confirmed their email yet."
            : `Newsletter: ${count} ${count === 1 ? "person" : "people"} ticked the box and confirmed their email. Send it only to them.`}
      </p>
      {count ? (
        <a href="/api/admin/newsletter/export" download className="btn btn-secondary btn-sm" data-testid="export-newsletter">
          <IconDownload size={15} /> Newsletter list (CSV)
        </a>
      ) : null}
    </div>
  );
}
