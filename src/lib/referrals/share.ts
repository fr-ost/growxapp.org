import { REFERRAL_SHARE_TEXT } from "@/config/referrals";
import { site } from "@/config/site";

/** Pure share helpers for the "Your affiliate link" panel. Nothing is ever posted for the user: the X link opens a draft. */

/** The canonical referral link: site.url/r/CODE. */
export const referralLink = (code: string, base: string = site.url): string => `${base.replace(/\/$/, "")}/r/${encodeURIComponent(code)}`;

/** An X post draft (x.com/intent/post) with the share text and the link in the `url` parameter. */
export const xShareUrl = (link: string, text: string = REFERRAL_SHARE_TEXT): string => {
  const u = new URL("https://x.com/intent/post");
  u.searchParams.set("text", text);
  u.searchParams.set("url", link);
  return u.toString();
};
