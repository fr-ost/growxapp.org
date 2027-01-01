import { longDate } from "./compare-shared";

/**
 * Tweet Hunter is closing. Its own notice, read on `checked`, is the source of every date here, and every page that talks
 * about it takes the dates from here.
 *
 * From 1 February 2027 the texts must say "closed" and "stopped" instead of "closes" and "stops": search for TWEET_HUNTER
 * and for "Tweet Hunter" in src/content. The dates stay as they are. The section "What to do before Tweet Hunter closes" on
 * /alternatives/tweet-hunter needs more than one word then: posts no longer go out, and the data is deleted by the end of
 * February. tests/tweet-hunter.test.ts holds some of today's wording, so change it in the same commit.
 */
export const TWEET_HUNTER = {
  checked: "2027-01-01",
  noticeUrl: "https://intercom.help/tweethunter/en/articles/19020141-tweethunter-is-closing-what-you-need-to-know",
  /** The last day. Posts scheduled up to and including this day still go out. */
  closes: "2027-01-31",
  /** No new trials or subscriptions since this day. */
  closedToNew: "2026-12-15",
  autoDmStopped: "2026-12-31",
  dataDeletedBy: "the end of February 2027",
} as const;

/** The same dates as a sentence writes them. */
export const TH = {
  checked: longDate(TWEET_HUNTER.checked),
  closes: longDate(TWEET_HUNTER.closes),
  closedToNew: longDate(TWEET_HUNTER.closedToNew),
  autoDmStopped: longDate(TWEET_HUNTER.autoDmStopped),
  noNewCustomers: `Closed to new customers since ${longDate(TWEET_HUNTER.closedToNew)}`,
};
