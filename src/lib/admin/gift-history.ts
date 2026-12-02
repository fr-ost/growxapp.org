import type { AuditRow, GiftRow, SlotGiftAuditRow, SlotGiftRow } from "./data";

/** Pure helpers for the admin gift pages: counts, the revoked list and one merged activity log for both gift kinds. */

export const HISTORY_TABS = ["premium", "slots", "revoked", "activity"] as const;
export type HistoryTab = (typeof HISTORY_TABS)[number];
export const HISTORY_TAB_LABELS: Record<HistoryTab, string> = { premium: "Premium gifts", slots: "Slot gifts", revoked: "Revoked", activity: "Activity log" };
export const parseHistoryTab = (v: unknown): HistoryTab => (typeof v === "string" && (HISTORY_TABS as readonly string[]).includes(v) ? (v as HistoryTab) : "premium");

type Gifts = { gifts: GiftRow[]; audit: AuditRow[] } | null;
type SlotGifts = { gifts: SlotGiftRow[]; audit: SlotGiftAuditRow[] } | null;

export function giftSummary(gifts: Gifts, slots: SlotGifts) {
  const g = gifts?.gifts ?? [];
  const s = slots?.gifts ?? [];
  const activeSlots = s.filter((x) => x.status === "active");
  return {
    premiumActive: g.filter((x) => x.status === "active").length,
    premiumExpired: g.filter((x) => x.status === "expired").length,
    slotsActive: activeSlots.length,
    slotsActiveTotal: activeSlots.reduce((n, x) => n + x.slots, 0),
    revoked: g.filter((x) => x.status === "revoked").length + s.filter((x) => x.status === "revoked").length,
    events: (gifts?.audit.length ?? 0) + (slots?.audit.length ?? 0),
  };
}

/** Case-insensitive match on the recipient's email (an empty query matches everything). */
export const matchesRecipient = (recipient: string | null, q: string) => !q || (recipient ?? "").toLowerCase().includes(q.toLowerCase());

export interface RevokedEntry {
  key: string;
  kind: "Premium" | "Slots";
  recipient: string | null;
  userId: string;
  what: string;
  grantedAt: string;
  grantedBy: string | null;
  revokedAt: string | null;
  revokedBy: string | null;
  revokeReason: string | null;
  reason: string | null;
}

/** Revoked Premium and slot gifts together, most recently revoked first. */
export function revokedEntries(gifts: Gifts, slots: SlotGifts, premiumLabel: (duration: string) => string, slotsLabel: (n: number) => string): RevokedEntry[] {
  const out: RevokedEntry[] = [
    ...(gifts?.gifts ?? [])
      .filter((x) => x.status === "revoked")
      .map<RevokedEntry>((x) => ({ key: `p${x.id}`, kind: "Premium", recipient: x.recipient, userId: x.userId, what: premiumLabel(x.duration), grantedAt: x.startsAt, grantedBy: x.grantedBy, revokedAt: x.revokedAt, revokedBy: x.revokedBy, revokeReason: x.revokeReason, reason: x.reason })),
    ...(slots?.gifts ?? [])
      .filter((x) => x.status === "revoked")
      .map<RevokedEntry>((x) => ({ key: `s${x.id}`, kind: "Slots", recipient: x.recipient, userId: x.userId, what: slotsLabel(x.slots), grantedAt: x.createdAt, grantedBy: x.grantedBy, revokedAt: x.revokedAt, revokedBy: x.revokedBy, revokeReason: x.revokeReason, reason: x.reason })),
  ];
  return out.sort((a, b) => cmpDesc(a.revokedAt ?? a.grantedAt, b.revokedAt ?? b.grantedAt));
}

export interface ActivityEntry {
  key: string;
  kind: "Premium" | "Slots";
  action: string;
  what: string;
  recipient: string | null;
  admin: string | null;
  change: string | null;
  reason: string | null;
  createdAt: string;
}

/** Every grant, extension and revocation of both gift kinds, newest first. */
export function activityEntries(
  gifts: Gifts,
  slots: SlotGifts,
  premiumLabel: (duration: string) => string,
  slotsLabel: (n: number) => string,
  expiry: (iso: string | null) => string,
): ActivityEntry[] {
  const out: ActivityEntry[] = [
    ...(gifts?.audit ?? []).map<ActivityEntry>((x) => ({
      key: `p${x.id}`,
      kind: "Premium",
      action: x.action,
      what: x.duration ? premiumLabel(x.duration) : "",
      recipient: x.recipient,
      admin: x.admin,
      change: x.action === "grant" ? null : `expiry ${expiry(x.prevExpiresAt)} → ${expiry(x.newExpiresAt)}`,
      reason: x.reason,
      createdAt: x.createdAt,
    })),
    ...(slots?.audit ?? []).map<ActivityEntry>((x) => ({ key: `s${x.id}`, kind: "Slots", action: x.action, what: slotsLabel(x.slots), recipient: x.recipient, admin: x.admin, change: null, reason: x.reason, createdAt: x.createdAt })),
  ];
  return out.sort((a, b) => cmpDesc(a.createdAt, b.createdAt) || (a.key < b.key ? 1 : -1));
}

const cmpDesc = (a: string, b: string) => (a < b ? 1 : a > b ? -1 : 0);
