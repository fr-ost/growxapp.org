import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import PrivacyPage from "@/app/privacy/page";
import TermsPage from "@/app/terms/page";
import { site } from "@/config/site";

/** What the legal pages promise about people's email addresses. Newsletters may go out only within these promises. */

const privacy = renderToStaticMarkup(PrivacyPage());
const terms = renderToStaticMarkup(TermsPage());
const words = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

describe("emails on the privacy page", () => {
  const section = privacy.match(/<h2 id="emails">.*?(?=<h2)/)?.[0] ?? "";

  it("says which emails people get, how to stop the newsletter, and where they must agree to it first", () => {
    expect(words(section)).toMatch(/reset your password/);
    expect(words(section)).toMatch(/newsletter.*at any time.*unsubscribe link in every newsletter/);
    expect(section).toContain(`href="mailto:${site.supportEmail}"`);
    expect(words(section)).toMatch(/European Economic Area, the United Kingdom and Switzerland.*only if you have/);
    // Google's user data policy: a new use needs the OK of everyone who shared their details under the old text.
    expect(words(section)).toMatch(/The same goes for you if you signed up with Google before 2027/);
    expect(section).not.toMatch(/[\u2013\u2014]/);
  });

  it("names the newsletter among the reasons for using data and its email service among the providers", () => {
    const part = (title: string) => words(privacy.match(new RegExp(`<h2>${title}</h2>.*?(?=<h2)`))?.[0] ?? "");
    expect(part("Why we use data")).toMatch(/newsletter/);
    expect(part("Service providers")).toMatch(/An email service may send the GrowX newsletter for us/);
  });

  it("says the same about Google sign-in details as the Terms: for the account and for our emails", () => {
    expect(privacy).toMatch(/only for your GrowX account \([^)]*\) and[^.]*<a href="#emails">/);
    expect(words(terms)).toMatch(/used only for your GrowX account and our emails to you/);
  });
});
