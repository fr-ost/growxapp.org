import type { JobPage } from "./feature-types";
import { page as twitterFollowingTracker } from "./tool-pages/twitter-following-tracker";
import { page as twitterMentionTracker } from "./tool-pages/twitter-mention-tracker";
import { page as removeTwitterFollowers } from "./tool-pages/remove-twitter-followers";
import { page as deleteOldTweets } from "./tool-pages/delete-old-tweets";
import { page as bulkScheduleTweets } from "./tool-pages/bulk-schedule-tweets";
import { page as exportTwitterFollowers } from "./tool-pages/export-twitter-followers";
import { page as twitterListManager } from "./tool-pages/twitter-list-manager";
import { page as twitterBookmarksManager } from "./tool-pages/twitter-bookmarks-manager";
import { page as twitterGiveawayPicker } from "./tool-pages/twitter-giveaway-picker";
import { page as twitterCircleGenerator } from "./tool-pages/twitter-circle-generator";
import { page as twitterAutoFollowBack } from "./tool-pages/twitter-auto-follow-back";
import { page as twitterAutoDm } from "./tool-pages/twitter-auto-dm";

/**
 * Job pages for the All Tools release (2.6.0): one page per tool people search for, on the job page template, then
 * Auto follow back (2.6.3) and New follower DM (2.6.2). Every claim is from docs/PRODUCT_FACTS.md ("All Tools",
 * "Background jobs", "Auto follow back and New follower DM" and the safety engine), in JOB_SLUGS order.
 */
export const toolPages: JobPage[] = [twitterFollowingTracker, twitterMentionTracker, removeTwitterFollowers, deleteOldTweets, bulkScheduleTweets, exportTwitterFollowers, twitterListManager, twitterBookmarksManager, twitterGiveawayPicker, twitterCircleGenerator, twitterAutoFollowBack, twitterAutoDm];
