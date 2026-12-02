import { OG_SIZE, OG_TYPE, ogImage } from "@/lib/og";
import { byCard } from "@/config/payment-copy";

export const alt = "GrowX refund policy";
export const size = OG_SIZE;
export const contentType = OG_TYPE;

export default function Image() {
  return ogImage({
    kicker: "GrowX · Refunds",
    title: "Refund policy",
    subtitle: byCard("How refunds work for GrowX Premium, paid in crypto and prepaid, with no automatic renewal.", "How refunds and cancellations work for GrowX Premium, paid by card or in crypto."),
    chips: byCard(["Prepaid", "No auto-renew", "Paid in crypto"], ["Cancel any time", "Card or crypto", "14-day refund window"]),
  });
}
