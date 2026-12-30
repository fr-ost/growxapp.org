# Marketing email consent

Added 2026-12-26. Marketing emails go out from marketing@growxapp.org through Resend, whose rules allow only people who explicitly agreed.

## How consent is recorded
- `/signup` has one optional box, unticked by default: "Send me GrowX tips and offers by email. I can unsubscribe at any time." Signing up works the same without it.
- `/dashboard` has the same box, unticked, for people who already have an account: inside the coupon banner while there is one (`src/components/promo-banner.tsx`, on while `src/config/promo.ts` says so), otherwise in a card of its own under the welcome panel, for as long as they have not agreed. It saves only after they tick it and press Save, and only for a confirmed address. An earlier consent keeps its date.
- A tick is saved in the account's `user_metadata` (no table, no migration): `growx_marketing_opt_in_at` (time) and `growx_marketing_opt_in_via` (`email`, `google` or `dashboard`).
- Email sign-up sends it with the sign-up. Continue with Google carries `marketing=1` on the callback URL, and `/auth/callback` saves it after Google has confirmed the account.
- No keys means no consent. Accounts created before this have none, unless they tick the box on the dashboard, and must not be emailed.
- Accounts created inside the extension do not see the box.

## The list (read-only, for administrators)
**Newsletter list (CSV)** on `/admin/users` (`GET /api/admin/newsletter/export`, `src/lib/marketing/list.ts`) downloads one column, `email`, for **Import CSV** in Resend. The line beside it says how many people that is: those who ticked the box and confirmed their address. The query below follows the same rule, except that the code also wants a tick from an email sign-up to be as old as the account: change both together.

An email sign-up counts only when its own confirmation link confirmed the address (the same rule as `src/lib/referrals/metadata.ts`), so nobody can opt in someone else's address.

```sql
select u.email, u.raw_user_meta_data->>'growx_marketing_opt_in_at' as agreed_at
from auth.users u
where u.email_confirmed_at is not null
  and u.raw_user_meta_data->>'growx_marketing_opt_in_at' is not null
  and (
    u.raw_user_meta_data->>'growx_marketing_opt_in_via' in ('google', 'dashboard')
    or (
      exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email')
      and (u.confirmation_sent_at is null or u.confirmation_sent_at <= u.created_at + interval '2 minutes')
      and (u.recovery_sent_at is null or u.recovery_sent_at > u.email_confirmed_at + interval '5 seconds')
      and coalesce(u.raw_app_meta_data->>'growx_referral_untrusted', '') <> 'true'
    )
  );
```

Nothing sends this list to Resend by itself: add the people to a Resend segment before a broadcast. Resend keeps the unsubscribes, so never re-add someone who unsubscribed. Its docs do not say what an import does to a person who unsubscribed and is in the file again (checked 2026-12-26). The file has no status column, but look after every import: in Resend, Contacts, filter by Unsubscribed, and check that nobody has left that list.

When you delete an account (docs/ADMIN.md, "Deleting an account"), delete its contact in Resend too: the privacy policy promises it.
