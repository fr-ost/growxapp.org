import { BIO_LIMIT, bioLength } from "@/lib/bio";

/**
 * The free X profile self-check (/tools/x-profile-checker). The person answers six questions about their own profile;
 * nothing is fetched or scraped. The score is GrowX's own checklist, out of 100, not a number from X.
 */
export type Photo = "face" | "logo" | "none";
export type Banner = "custom" | "generic" | "none";
export type Pinned = "best" | "old" | "none";
export type LinkChoice = "yes" | "no";
export type Frequency = "daily" | "few" | "weekly" | "rare";

export interface ProfileInput {
  photo?: Photo;
  banner?: Banner;
  bio: string;
  pinned?: Pinned;
  link?: LinkChoice;
  frequency?: Frequency;
}

export interface ProfileFix {
  area: string;
  text: string;
  /** Points this fix would add. */
  points: number;
}

export type ProfileResult =
  | { status: "incomplete"; answered: number; total: number }
  | { status: "ok"; score: number; fixes: ProfileFix[]; good: string[] };

/** How many points each part is worth (sums to 100), shown on the page. */
export const WEIGHTS = { photo: 15, banner: 10, bio: 25, pinned: 15, link: 10, frequency: 25 } as const;

const PHOTO: Record<Photo, number> = { face: 15, logo: 12, none: 0 };
const BANNER: Record<Banner, number> = { custom: 10, generic: 5, none: 0 };
const PINNED: Record<Pinned, number> = { best: 15, old: 6, none: 0 };
const LINK: Record<LinkChoice, number> = { yes: 10, no: 0 };
const FREQUENCY: Record<Frequency, number> = { daily: 25, few: 18, weekly: 10, rare: 3 };

/** Points for the bio and the fixes it needs. */
export function bioPoints(bio: string): { points: number; fixes: string[] } {
  const text = bio.trim();
  if (!text) return { points: 0, fixes: ["Write a bio: what you do, who you help and what you post about."] };
  const fixes: string[] = [];
  let points: number = WEIGHTS.bio;
  const n = bioLength(text);
  if (n > BIO_LIMIT) {
    points = 10;
    fixes.push(`Shorten your bio: it has ${n} characters and X allows ${BIO_LIMIT}.`);
  } else if (n < 50) {
    points = 12;
    fixes.push("Your bio is short. Add who you help or what you post about.");
  }
  const tags = (text.match(/#\w+/g) ?? []).length;
  if (tags > 2) {
    points = Math.max(0, points - 5);
    fixes.push(`Use one or two hashtags at most; your bio has ${tags}.`);
  }
  return { points, fixes };
}

export function profileCheck(input: ProfileInput): ProfileResult {
  const answers = [input.photo, input.banner, input.pinned, input.link, input.frequency];
  const answered = answers.filter(Boolean).length + (input.bio.trim() ? 1 : 0);
  if (answers.some((a) => !a)) return { status: "incomplete", answered, total: 6 };
  const { photo, banner, pinned, link, frequency } = input as Required<ProfileInput>;
  const fixes: ProfileFix[] = [];
  const good: string[] = [];

  if (photo === "none") fixes.push({ area: "Photo", text: "Add a profile photo. A default avatar makes many people skip a profile.", points: WEIGHTS.photo });
  else if (photo === "logo") fixes.push({ area: "Photo", text: "If this is a personal account, a clear photo of your face usually works better than a logo.", points: WEIGHTS.photo - PHOTO.logo });
  else good.push("A clear photo of your face.");

  if (banner === "none") fixes.push({ area: "Banner", text: "Add a header image that says what you do or what people get by following.", points: WEIGHTS.banner });
  else if (banner === "generic") fixes.push({ area: "Banner", text: "Replace the generic header with one that says what you do.", points: WEIGHTS.banner - BANNER.generic });
  else good.push("A header that says what you do.");

  const b = bioPoints(input.bio);
  if (b.points < WEIGHTS.bio) fixes.push({ area: "Bio", text: b.fixes.join(" "), points: WEIGHTS.bio - b.points });
  else good.push("A bio of a good length.");

  if (pinned === "none") fixes.push({ area: "Pinned post", text: "Pin a post that shows your best work or what you offer.", points: WEIGHTS.pinned });
  else if (pinned === "old") fixes.push({ area: "Pinned post", text: "Swap your pinned post for a recent one that shows your best work.", points: WEIGHTS.pinned - PINNED.old });
  else good.push("A pinned post that shows your best work.");

  if (link === "no") fixes.push({ area: "Link", text: "Add a link to your site, newsletter or product, so interested visitors have somewhere to go.", points: WEIGHTS.link });
  else good.push("A link for visitors who want more.");

  if (frequency !== "daily") {
    const text =
      frequency === "rare"
        ? "Post more often. Even two or three posts a week tell visitors the account is alive."
        : frequency === "weekly"
          ? "Post a few times a week instead of once. A steady rhythm helps people decide to follow."
          : "Try posting most days. A queue of scheduled posts makes it easy.";
    fixes.push({ area: "Posting", text, points: WEIGHTS.frequency - FREQUENCY[frequency] });
  } else good.push("Posting daily or almost daily.");

  const score = PHOTO[photo] + BANNER[banner] + b.points + PINNED[pinned] + LINK[link] + FREQUENCY[frequency];
  fixes.sort((a, b2) => b2.points - a.points);
  return { status: "ok", score, fixes, good };
}
