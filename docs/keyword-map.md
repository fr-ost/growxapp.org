# Keyword map

One page owns each primary keyword. No other page may use that primary keyword in its `<title>` or H1.
`scripts/check-keywords.ts` reads the table below and checks it against a local production build.

How the checker matches a keyword: case-insensitive, punctuation-insensitive ("non-followers" matches "non
followers", "Twitter?" matches "twitter"), and the small words "on", "for" and "in" may sit between two keyword words
("mass unfollow on Twitter" matches "mass unfollow twitter"). A page that owns two rows carries its main row's keyword
in the title, the H1, the first paragraph and the meta description; its second row's keyword sits in an H2 (and, where
the action says so, in the title as a variant or in an FAQ).

Created 29 Nov 2026 (branch `seo-keywords`). Current title = the live title before this change. Rows 26 to 36: the All Tools pages added for extension 2.6.0 (3 Dec 2026). Rows 37 and 38: Auto follow back (2.6.3) and New follower DM (2.6.2), added 17 Dec 2026. Row 39: added 25 Dec 2026. Row 40: added 1 Jan 2027, when the list of Circleboom alternatives came back
(it redirected to /alternatives/circleboom from 27 Nov 2026).

| # | Primary keyword | Secondary keywords | Owner page | Action | Current title | New title |
|---|---|---|---|---|---|---|
| 1 | who unfollowed me on twitter | who unfollowed me on x, who unfollowed me on twitter free | /features/twitter-unfollower-tracker | Optimize | Who Unfollowed Me on Twitter (X): Free Daily Tracker \| GrowX | Who Unfollowed Me on Twitter? Free Unfollow Tracker \| GrowX |
| 2 | twitter unfollow tracker | x unfollower tracker, twitter unfollow tracker free | /features/twitter-unfollower-tracker | Add as H2 and title variant | (same page) | (same page: "Unfollow Tracker" in the title, H2 "Twitter unfollow tracker vs. checking by hand") |
| 3 | how to see who unfollowed you on x | can i see who unfollowed me on x, how to know who unfollowed me on x | /blog/who-unfollowed-me-on-twitter | Retitle | Who Unfollowed Me on Twitter? How to See It on X \| GrowX | How to See Who Unfollowed You on X (Twitter): 4 Ways \| GrowX |
| 4 | twitter unfollow tool | x unfollow tool, x unfollower chrome extension | /features/twitter-unfollow-tool | Optimize | Twitter Unfollow Tool: Unfollow Non-Followers Safely \| GrowX | Twitter Unfollow Tool: Unfollow Non-Followers Free \| GrowX (1 Jan 2027) |
| 5 | unfollow non followers twitter | unfollow non followers twitter free, unfollow non followers on x | /features/twitter-unfollow-tool | Merge blog into it | (same page) | (same page: H2 "How to unfollow non-followers on Twitter (X) with care"; /blog/unfollow-non-followers-twitter redirects here) |
| 6 | mass unfollow twitter | mass unfollow on x, unfollow twitter mass | /features/mass-unfollow-twitter | New page | (new) | Mass Unfollow on Twitter (X): Bulk and Safe \| GrowX |
| 7 | unfollow everyone on twitter at once | twitter unfollow all, unfollow all twitter following at once | /features/mass-unfollow-twitter | Section and FAQ on the new page | (new) | (same page: H2 and FAQ "Can I unfollow everyone on Twitter at once?") |
| 8 | twitter auto unfollow non followers | auto unfollow twitter | /features/auto-unfollow-non-followers | Optimize | Auto Unfollow People Who Don't Follow Back on X \| GrowX | Twitter Auto Unfollow Non-Followers: Safe Cleanup \| GrowX |
| 9 | twitter follow back checker | how to check who doesn't follow me back on x, who doesn't follow me back on twitter | /features/twitter-follow-back-checker | New page | (new) | Twitter Follow Back Checker: Find Non-Followers \| GrowX |
| 10 | unfollow inactive twitter accounts | twitter unfollow inactive accounts, inactive twitter followers | /features/unfollow-inactive-twitter-accounts | Optimize | Unfollow Inactive Twitter Accounts: Cleanup Tool \| GrowX | Unfollow Inactive Twitter Accounts: Cleanup Tool \| GrowX (kept) |
| 11 | inactive twitter accounts i follow | how to find inactive accounts on x | /blog/unfollow-inactive-accounts-twitter | Retitle | How to Unfollow Inactive Accounts on Twitter (X) \| GrowX | Inactive Twitter Accounts I Follow: How to Find Them \| GrowX |
| 12 | twitter auto follow extension | x auto follow extension, twitter auto follow chrome extension | /features/twitter-auto-follow | Optimize | Twitter Auto Follow Extension: Smart, Safe Follows \| GrowX | Twitter Auto Follow Extension: Smart, Paced Follows \| GrowX (1 Jan 2027) |
| 13 | twitter auto follow unfollow | twitter auto follow bot | /features/twitter-auto-follow | H2 section plus FAQ "Is GrowX a bot?" | (same page) | (same page: H2 "Twitter auto follow, unfollow and cleanup in one place", FAQ "Is GrowX a bot?") |
| 14 | twitter follower tracker | twitter follower tracker over time, twitter growth tracker, twitter follower growth tracker free | /features/twitter-follower-tracker | Retitle and optimize | Track New Followers on Twitter (X) Every Day \| GrowX | Twitter Follower Tracker: Daily Growth Over Time \| GrowX |
| 15 | fake follower check twitter | fake follower checker twitter, twitter audience quality | /features/twitter-audience-quality | Retitle and optimize | Check How Real Your Twitter Audience Is \| GrowX | Fake Follower Check for Twitter: Audience Quality \| GrowX |
| 16 | ai twitter reply generator | twitter reply generator, ai reply generator for x | /features/twitter-reply-targets | Retitle and optimize | AI Reply Assistant for X: Reply Early, Approve All \| GrowX | AI Twitter Reply Generator: Draft, Review, Post \| GrowX |
| 17 | reply guy extension | reply guy twitter, one click reply x | /features/x-reply-buttons | Retitle and optimize | One-Click AI Replies in X's Reply Box \| GrowX | Reply Guy Extension for X: One-Click AI Replies \| GrowX |
| 18 | ai tweet generator | ai tweet writer, ai twitter post generator | /features/ai-tweet-writer | Retitle and optimize | AI Tweet Writer, On-Device: Private, No API Key \| GrowX | AI Tweet Generator for X: On-Device, No API Key \| GrowX |
| 19 | twitter scheduler extension | twitter scheduler free, free twitter scheduler, twitter post scheduler free | /features/twitter-post-scheduler | Retitle and optimize | Free Tweet Scheduler Extension: Posts & Threads on X \| GrowX | Twitter Scheduler Extension: Free Tweets & Threads \| GrowX |
| 20 | twitter thread scheduler | schedule twitter threads, twitter thread planner | /features/twitter-thread-scheduler | Optimize | Schedule Twitter Threads: Thread Scheduler for X \| GrowX | Twitter Thread Scheduler: Schedule Threads on X \| GrowX |
| 21 | x analytics free | twitter analytics free, twitter analytics extension | /features/twitter-analytics | Retitle and optimize | Twitter Analytics Chrome Extension: Free Post Stats \| GrowX | X Analytics Free: Twitter Analytics Extension \| GrowX |
| 22 | twitter shadowban checker | twitter shadowban test, x shadowban checker | /tools/twitter-shadowban-checker | Optimize | Free Twitter Shadowban Checker: Test Your X Account \| GrowX | Twitter Shadowban Checker: Free Test for X Accounts \| GrowX |
| 23 | twitter follow limit per day | does twitter have a follow limit, twitter follow limit reached, twitter follow limit 7500 | /blog/mass-follow-twitter-limits | Optimize with official facts | Twitter (X) Follow Limit Per Day: How Many Is Safe? \| GrowX | Twitter Follow Limit Per Day: How Many Is Safe? \| GrowX |
| 24 | how to grow on x | how to grow on x 2027, how to grow on x fast, how to grow x account | /blog/how-to-grow-on-x | New post | (new) | How to Grow on X in 2027: A Simple, Safe Plan \| GrowX |
| 25 | reply guy strategy | reply guy twitter, how to get followers by replying | /blog/twitter-reply-strategy | Retitle | Twitter Reply Strategy: Get Followers by Replying \| GrowX | Reply Guy Strategy on X: Get Followers by Replying \| GrowX |
| 26 | twitter tools extension | x tools extension, twitter tools chrome extension, twitter toolkit | /features/twitter-toolkit | New page (2.6.0) | (new) | Twitter Tools Extension: 11 X Tools in One Place \| GrowX |
| 27 | twitter following tracker | see who someone follows on twitter, twitter follow tracker | /features/twitter-following-tracker | New page (2.6.0) | (new) | Twitter Following Tracker: See Who They Follow \| GrowX |
| 28 | twitter mention tracker | x mention tracker, twitter keyword alerts | /features/twitter-mention-tracker | New page (2.6.0) | (new) | Twitter Mention Tracker and Keyword Alerts \| GrowX |
| 29 | remove followers on twitter | remove bot followers twitter, remove followers on x | /features/remove-twitter-followers | New page (2.6.0) | (new) | Remove Followers on Twitter Without Blocking \| GrowX |
| 30 | delete old tweets | bulk delete tweets, auto delete tweets | /features/delete-old-tweets | New page (2.6.0) | (new) | Delete Old Tweets in Bulk, With a Backup First \| GrowX |
| 31 | bulk schedule tweets | schedule tweets from csv, twitter csv scheduler | /features/bulk-schedule-tweets | New page (2.6.0) | (new) | Bulk Schedule Tweets From a CSV File \| GrowX |
| 32 | export twitter followers | export twitter followers to excel, export x followers to csv | /features/export-twitter-followers | New page (2.6.0) | (new) | Export Twitter Followers to CSV or Excel \| GrowX |
| 33 | twitter list manager | x list manager, add members to twitter list | /features/twitter-list-manager | New page (2.6.0) | (new) | Twitter List Manager: Bulk Add to X Lists \| GrowX |
| 34 | twitter bookmarks manager | export twitter bookmarks, search x bookmarks | /features/twitter-bookmarks-manager | New page (2.6.0) | (new) | Twitter Bookmarks Manager: Search and Export \| GrowX |
| 35 | twitter giveaway picker | twitter giveaway winner picker, random winner picker for x | /features/twitter-giveaway-picker | New page (2.6.0) | (new) | Twitter Giveaway Picker: Random Winners, Your Rules \| GrowX |
| 36 | twitter circle generator | x circle generator, twitter interaction circle | /features/twitter-circle-generator | New page (2.6.0) | (new) | Twitter Circle Generator: Your Top Interactions \| GrowX |
| 37 | twitter auto follow back | auto follow back on x, follow back new followers automatically | /features/twitter-auto-follow-back | New page (2.6.3) | (new) | Twitter Auto Follow Back: Follow Back New Followers \| GrowX |
| 38 | twitter auto dm | auto dm new followers on x, twitter welcome message for new followers | /features/twitter-auto-dm | New page (2.6.2) | (new) | Twitter Auto DM for New Followers: Welcome Messages \| GrowX |
| 39 | twitter growth hacks | twitter growth hack, growth hacking twitter, twitter growth hacking | /blog/twitter-growth-hacks | New post (25 Dec 2026) | (new; Google showed /blog) | Twitter Growth Hacks in 2027: What Works, What Backfires \| GrowX |
| 40 | circleboom alternatives | best circleboom alternatives, free circleboom alternative, circleboom alternatives for twitter | /blog/circleboom-alternatives | Bring back the post (1 Jan 2027) | (redirected to /alternatives/circleboom) | Best Circleboom Alternatives for X (Twitter) in 2027 \| GrowX |

## Other owners kept on purpose

- "how to get more followers on twitter": /blog/how-to-get-more-followers-on-twitter (the followers pillar). Its intro
  and FAQs also cover "on X" and "for free". The new /blog/how-to-grow-on-x does not target it.
- "best time to post on twitter": /blog/best-time-to-post-on-twitter. The feature page
  /features/best-time-to-post-on-twitter targets "best time to post on x tool" instead.
- "circleboom alternatives" and "circleboom alternative": two questions, so two pages. The plural (row 40) asks "what are
  my options?" and belongs to the list, /blog/circleboom-alternatives. The singular ("circleboom alternative for x",
  "growx vs circleboom") asks "GrowX or Circleboom?" and belongs to /alternatives/circleboom, which keeps its title and H1
  and links to the list. The checker matches whole words, so the two never count as the same keyword.

## Rank log

Check every two weeks in Google Search Console (Performance > Queries, filter "Query contains") and note the average
position here. "-" means not in the data yet.

| # | Keyword | 13 Dec 2026 | 27 Dec 2026 | 10 Jan 2027 | 24 Jan 2027 |
|---|---|---|---|---|---|
| 1 | who unfollowed me on twitter | - | - | - | - |
| 2 | twitter unfollow tracker | - | - | - | - |
| 3 | how to see who unfollowed you on x | - | - | - | - |
| 4 | twitter unfollow tool | - | - | - | - |
| 5 | unfollow non followers twitter | - | - | - | - |
| 6 | mass unfollow twitter | - | - | - | - |
| 7 | unfollow everyone on twitter at once | - | - | - | - |
| 8 | twitter auto unfollow non followers | - | - | - | - |
| 9 | twitter follow back checker | - | - | - | - |
| 10 | unfollow inactive twitter accounts | - | - | - | - |
| 11 | inactive twitter accounts i follow | - | - | - | - |
| 12 | twitter auto follow extension | - | - | - | - |
| 13 | twitter auto follow unfollow | - | - | - | - |
| 14 | twitter follower tracker | - | - | - | - |
| 15 | fake follower check twitter | - | - | - | - |
| 16 | ai twitter reply generator | - | - | - | - |
| 17 | reply guy extension | - | - | - | - |
| 18 | ai tweet generator | - | - | - | - |
| 19 | twitter scheduler extension | - | - | - | - |
| 20 | twitter thread scheduler | - | - | - | - |
| 21 | x analytics free | - | - | - | - |
| 22 | twitter shadowban checker | - | - | - | - |
| 23 | twitter follow limit per day | - | - | - | - |
| 24 | how to grow on x | - | - | - | - |
| 25 | reply guy strategy | - | - | - | - |
| 26 | twitter tools extension | - | - | - | - |
| 27 | twitter following tracker | - | - | - | - |
| 28 | twitter mention tracker | - | - | - | - |
| 29 | remove followers on twitter | - | - | - | - |
| 30 | delete old tweets | - | - | - | - |
| 31 | bulk schedule tweets | - | - | - | - |
| 32 | export twitter followers | - | - | - | - |
| 33 | twitter list manager | - | - | - | - |
| 34 | twitter bookmarks manager | - | - | - | - |
| 35 | twitter giveaway picker | - | - | - | - |
| 36 | twitter circle generator | - | - | - | - |
| 37 | twitter auto follow back | - | - | - | - |
| 38 | twitter auto dm | - | - | - | - |
| 39 | twitter growth hacks | - | - | - | - |
| 40 | circleboom alternatives | - | - | - | - |

From the round 5 audit, Google US on 1 January 2027: /features/twitter-auto-follow was number 4 for "twitter auto follow
extension", the old address of /blog/circleboom-alternatives was number 7 for "circleboom alternative for twitter", and
GrowX was not in the first 19 results for "circleboom alternative".
