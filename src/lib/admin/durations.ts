// Client-safe constants for the admin UI and API validation.
export type GiftDuration = "7d" | "30d" | "90d" | "1y" | "lifetime";
export const GIFT_DURATIONS: { id: GiftDuration; label: string }[] = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
  { id: "1y", label: "1 year" },
  { id: "lifetime", label: "Lifetime" },
];
export const GIFT_DURATION_IDS = GIFT_DURATIONS.map((d) => d.id) as [GiftDuration, ...GiftDuration[]];
export const durationLabel = (id: string) => GIFT_DURATIONS.find((d) => d.id === id)?.label ?? id;

/** Extra X account slots one gift can add (the database enforces the same 1..20 range). */
export const MAX_SLOT_GIFT = 20;
/** Quick picks in the admin form. */
export const SLOT_GIFT_CHOICES = [1, 2, 3, 5, 10] as const;
/** "1 extra X account slot", "3 extra X account slots". */
export const slotsLabel = (n: number) => `${n} extra X account slot${n === 1 ? "" : "s"}`;
