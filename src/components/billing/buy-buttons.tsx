"use client";

import { Button, LinkButton } from "@/components/ui/button";
import type { ProductId } from "@/lib/billing/catalog";
import { useBillingOptions } from "./use-billing-options";

/** The plan button names every way the product can be paid right now (card only counts once card payments are live). */
export function payLabel(card: boolean, crypto: boolean): string {
  if (card && crypto) return "Pay with Card/Crypto";
  return card ? "Pay with card" : "Pay with crypto";
}

/** Purchase control for one product. Enabled when the server reports card (live) or crypto checkout as available. */
export function BuyButtons({ product, primary = false }: { product: ProductId; primary?: boolean }) {
  const opts = useBillingOptions();

  if (opts === undefined) return <Button variant="secondary" className="w-full" disabled>Checking…</Button>;
  const crypto = !!opts?.crypto.products.includes(product);
  const card = !!opts?.card?.products.includes(product);

  if (!opts || (!crypto && !card)) {
    return (
      <Button variant="secondary" className="w-full" disabled aria-disabled="true" title="Checkout is temporarily unavailable">
        Currently unavailable
      </Button>
    );
  }
  return (
    <div className="grid gap-2">
      <LinkButton href={`/checkout?plan=${product}`} variant={primary ? "primary" : "secondary"} className="w-full">
        {payLabel(card, crypto)}
      </LinkButton>
      {crypto && opts.crypto.environment === "sandbox" ? <p className="text-center text-[11px] font-semibold uppercase tracking-wider text-warn">Test mode: no real charges</p> : null}
    </div>
  );
}
