/**
 * Circleboom's X (Twitter) plans, read on circleboom.com on `checked`: the pricing page and the plan data it loads. The
 * comparison page, the pricing guide and the list of alternatives all take the numbers from here, so they can't disagree.
 * Read the page again before you change a number or the date.
 *
 * `monthly` is the price of one month, `yearly` the price per month when you pay for a year, `year` what that year costs.
 * `struck` are the higher prices the page showed struck through next to them, in the same order (monthly, yearly).
 */
export const CIRCLEBOOM = {
  checked: "2027-01-01",
  pricingUrl: "https://circleboom.com/twitter-management-tool/plans-and-pricing",
  limited: { monthly: "$29.99", yearly: "$12.99", year: "$155.88", twelveMonths: "$359.88", struck: ["$37.49", "$16.24"] },
  /** Up to 25,000 followers. */
  pro: { monthly: "$35.99", yearly: "$23.99", year: "$287.91", twoMonths: "$71.98", twelveMonths: "$431.88", struck: ["$47.99", "$31.99"] },
  /** Up to 100,000 followers. */
  plus: { monthly: "$44.24", yearly: "$29.99", year: "$359.91", struck: ["$58.99", "$39.99"] },
  /** Up to 300,000 followers. */
  premium: { monthly: "$52.49", yearly: "$35.24", year: "$422.91", struck: ["$69.99", "$46.99"] },
  /** Up to 3,000,000 followers, yearly only. */
  elite: { yearly: "$99.99", year: "$1,199.88" },
  /** Circleboom Publish, the separate scheduler for 10 networks (circleboom.com/social-media-scheduler/plans-and-pricing). */
  publish: {
    pro: { monthly: "$29.99", yearly: "$24.99", accounts: 5 },
    premium: { monthly: "$44.99", yearly: "$34.99", accounts: 10 },
    business: { monthly: "$89.99", yearly: "$79.99", accounts: 30 },
    enterprise: { monthly: "$249.99", yearly: "$209.99", accounts: 100 },
  },
} as const;
