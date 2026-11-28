import type { FeatureIcon, FeaturePage, JobPage } from "./feature-types";
import type { LandingSlug } from "./feature-slugs";
import { featurePages, getFeaturePage } from "./feature-pages";
import { getJobPage, jobPages } from "./job-pages";

/** Every page under /features/<slug>: the eight feature pages, then the job pages. */
export const landingPages: readonly (FeaturePage | JobPage)[] = [...featurePages, ...jobPages];

export type Landing = { kind: "feature"; page: FeaturePage } | { kind: "job"; page: JobPage };

export function getLanding(slug: string): Landing | undefined {
  const feature = getFeaturePage(slug);
  if (feature) return { kind: "feature", page: feature };
  const job = getJobPage(slug);
  return job ? { kind: "job", page: job } : undefined;
}

/** Card data for any landing page (menus, hubs and "More from GrowX"). */
export function landingCard(slug: LandingSlug): { href: string; label: string; blurb: string; icon: FeatureIcon } | undefined {
  const p = getFeaturePage(slug) ?? getJobPage(slug);
  return p ? { href: `/features/${p.slug}`, label: p.nav, blurb: p.blurb, icon: p.icon } : undefined;
}
