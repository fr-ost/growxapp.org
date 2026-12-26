import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { site } from "@/config/site";
import { OPT_IN_LABEL } from "@/lib/marketing/opt-in";

/** What the legal pages promise about people's email addresses (how consent works: docs/EMAIL_MARKETING.md). */

const privacy = renderToStaticMarkup(PrivacyPage());
const terms = renderToStaticMarkup(TermsPage());
const words = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("emails on the privacy page", () => {
  const section = privacy.match(/<h2 id="emails">.*?(?=<h2)/)?.[0] ?? "";

  it("says that the newsletter goes only to people who ticked the box, wherever they live", () => {
    expect(words(section)).toMatch(/newsletter.*only if you ticked the box “[^”]+” when you signed up or on your dashboard/);
    expect(OPT_IN_LABEL).toContain(words(section).match(/“([^”]+)”/)?.[1] ?? "no quote");
    expect(words(section)).not.toMatch(/United Kingdom|before 2027/);
  });

  it("says how to stop it, and which emails still come", () => {
    expect(words(section)).toMatch(/at any time with the unsubscribe link in every newsletter/);
    expect(section).toContain(`href="mailto:${site.supportEmail}"`);
    expect(words(section)).toMatch(/reset your password/);
    expect(section).not.toMatch(/[\u2013\u2014]/);
  });

  it("names the service that sends it among the providers", () => {
    expect(words(privacy.match(/<h2>Service providers<\/h2>.*?(?=<h2)/)?.[0] ?? "")).toMatch(/Resend sends the GrowX newsletter for us: it gets your email address/);
  });

  it("says the same about Google sign-in details as the Terms: for the account and for our emails", () => {
    expect(privacy).toMatch(/only for your GrowX account \([^)]*\) and[^.]*<a href="#emails">/);
    expect(words(terms)).toMatch(/used only for your GrowX account and our emails to you/);
  });
});
