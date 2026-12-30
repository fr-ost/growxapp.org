import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ContactPage from "@/app/contact/page";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { site } from "@/config/site";
import { allFaqs } from "@/content/faq";

/**
 * What the site tells people about deleting their account. It must stay true to what admin_delete_user() does
 * (admin-delete-user-db.test.ts, docs/ADMIN.md "Deleting an account"): change both together.
 */
const words = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const privacy = renderToStaticMarkup(PrivacyPage());
const section = words(privacy.match(/<h2 id="delete-account">.*?(?=<h2)/)?.[0] ?? "");
const faq = allFaqs.find((f) => f.q === "How do I delete my GrowX account?");
const contact = renderToStaticMarkup(ContactPage());

describe("deleting an account, as the site describes it", () => {
  it("the privacy page says how to ask, what goes, and that it is final", () => {
    expect(section).toMatch(new RegExp(`email ${site.supportEmail.replace(/\./g, "\\.")} from the address on your account`, "i"));
    for (const gone of ["sign-in", "email address", "profile", "country", "plan", "trial", "gifts", "linked X accounts and their history"]) expect(section, gone).toContain(gone);
    expect(section).toMatch(/cannot be undone/);
  });

  it("the privacy page names everything that stays", () => {
    const kept = section.slice(section.search(/we keep/i));
    expect(kept).toMatch(/payments.*without your email address/i); // payments and their orders
    expect(kept).toMatch(/balance.*payout/); // ledger, commission, withdrawals
    expect(kept).toMatch(/receiving address and transaction hash/); // still part of a payout record
    expect(kept).toMatch(/X username that used the free trial/);
    expect(kept).toMatch(/referral code/);
    expect(kept).toMatch(/log entries.*internal number/i); // the logs keep the old id
    expect(kept).toMatch(/payment companies .*keep their own records/);
    expect(kept).toMatch(/usage data the extension sent is not deleted/i);
  });

  it("no page says any more that trial records in general are kept", () => {
    for (const page of [privacy, contact]) expect(words(page)).not.toMatch(/Trial and payment records/);
  });

  it("the FAQ and the contact page say the same in short, and point to the privacy page", () => {
    expect(faq?.a).toMatch(/^Email support from your account email/);
    expect(faq?.a).toMatch(/for good/);
    expect(faq?.a).toMatch(/Payment records stay for accounting, without your email address/);
    expect(faq?.a).toMatch(/plan ends/);
    expect(faq?.more?.href).toBe("/privacy#delete-account");
    expect(words(contact)).toMatch(/Payment records stay for accounting, without your email address/);
    expect(contact).toContain('href="/privacy#delete-account"');
  });

  it("the Terms still ask for the balance to be withdrawn first", () => {
    expect(words(renderToStaticMarkup(TermsPage()))).toMatch(/Withdraw your available balance before you ask us to delete your account/);
  });

  it("uses no long dashes", () => {
    expect(section + faq?.a).not.toMatch(/[\u2013\u2014]/);
  });
});
