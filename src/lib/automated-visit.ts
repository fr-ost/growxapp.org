type Nav = { webdriver?: boolean; userAgent?: string };

/**
 * A visit that says itself that a program drives the browser: Selenium, Playwright and Puppeteer set
 * navigator.webdriver, and older headless Chrome names itself in the user agent. Web Analytics leaves these visits out
 * (src/components/consent/consented-scripts.tsx).
 *
 * This does not catch every bot. Many hide both signs and look like a normal Chrome on Linux, so some automated visits
 * will still be counted: compare with the clicks in Search Console. It only affects the numbers. Never use it to block
 * or change the site for anyone, because search engines and accessibility tools can set the same signs.
 */
export function isAutomatedVisit(nav: Nav | undefined = typeof navigator === "undefined" ? undefined : navigator): boolean {
  return !!nav && (nav.webdriver === true || /HeadlessChrome/.test(nav.userAgent ?? ""));
}
