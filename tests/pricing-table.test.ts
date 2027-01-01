import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { softwareOffers } from "@/components/json-ld";
import { PlanComparison } from "@/components/plan-comparison";
import { PlansTable } from "@/components/plans-table";
import { featureGroups } from "@/config/features";
import { planSummary, pricingTiers, TRIAL_DAYS } from "@/config/pricing";

describe("/pricing plans table and JSON-LD offers come from one config", () => {
  const html = renderToStaticMarkup(createElement(PlansTable)).replace(/<!-- -->/g, "");

  it("shows every plan with its price, length and renewal as HTML text in a real table", () => {
    expect(html).toContain("<table");
    for (const t of pricingTiers) {
      expect(html, t.name).toContain(`>${t.name}</th>`);
      expect(html, t.name).toContain(t.priceLabel);
    }
    expect(html).toContain(`${TRIAL_DAYS} days`);
    expect(html).toContain("never renew by themselves");
    expect(html).toMatch(/crypto/i);
    // The early-bird price is closed: only the live Lifetime card and the checkout may show it, from the server state.
    expect(html).not.toMatch(/early.?bird|29\.99/i);
  });

  it("the JSON-LD offers match the table: same names, prices and plan text", () => {
    expect(softwareOffers.map((o) => o.name)).toEqual(pricingTiers.map((t) => t.name));
    softwareOffers.forEach((o, i) => {
      const t = pricingTiers[i];
      expect(o.price).toBe(t.priceCents ? (t.priceCents / 100).toFixed(2) : "0");
      expect(o.description).toBe(planSummary(t));
      expect(html).toContain(t.priceLabel);
    });
  });
});

describe("/pricing: Free vs Premium", () => {
  const groups = featureGroups.map((g) => ({ id: g.id, title: g.title, features: g.features.map(({ id, title, description, tier }) => ({ id, title, description, tier })) }));
  const html = renderToStaticMarkup(createElement(PlanComparison, { groups }));
  const plain = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

  it("has one row for every feature, with its text and whether Free includes it", () => {
    const rows = html.split("<tr>").slice(1).filter((r) => r.includes('scope="row"'));
    const features = featureGroups.flatMap((g) => g.features);
    expect(rows).toHaveLength(features.length);
    rows.forEach((row, i) => {
      const f = features[i];
      expect(plain(row), f.title).toContain(f.title);
      expect(plain(row), f.title).toContain(f.description);
      expect(row.includes("Not included"), f.title).toBe(f.tier === "premium");
    });
    for (const g of featureGroups) expect(plain(html)).toContain(g.title);
  });

  it("is drawn from plain data in a client component, so the page does not carry the whole table a second time", () => {
    // A server component's markup is sent twice: as HTML and again in the page's hydration data (104 KB for this table).
    expect(readFileSync("src/components/plan-comparison.tsx", "utf8").startsWith('"use client";')).toBe(true);
    expect(JSON.parse(JSON.stringify(groups))).toEqual(groups);
    expect(JSON.stringify(groups).length).toBeLessThan(20_000);
  });
});
