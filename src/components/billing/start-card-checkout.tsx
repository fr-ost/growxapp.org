"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Spinner } from "@/components/auth-form";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";

export type CardProduct = "PRO_MONTHLY" | "PRO_YEARLY" | "PRO_LIFETIME" | "X_ACCOUNT_SLOT";

interface StartResponse {
  orderId: string;
  checkout: { options: Record<string, unknown>; link: string; baseUrl: string };
}

/**
 * "Pay by card": the server creates the order and a Freemius checkout locked to this account, then the Freemius overlay
 * opens on this page (the library loads only on click). After a purchase the license id is sent to the server, which
 * re-fetches it from Freemius before anything is granted, and the browser moves to the order status page. If the
 * overlay cannot open, the hosted Freemius checkout page is used instead.
 */
export function StartCardCheckout({
  product,
  returnTo,
  label = "Pay by card",
  variant = "primary",
  size = "lg",
  className,
}: {
  product: CardProduct;
  /** Where to come back after signing in again. */
  returnTo: string;
  label?: string;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    let data: StartResponse;
    try {
      const res = await fetch("/api/billing/card/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product }), cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(returnTo)}`);
        return;
      }
      if (!res.ok || typeof json.checkout?.link !== "string" || !json.checkout.link.startsWith("https://")) {
        setError(json.error?.message ?? "Could not start card checkout. Please try again.");
        setBusy(false);
        return;
      }
      data = json as StartResponse;
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
      return;
    }

    const orderPage = `/checkout/${data.orderId}`;
    try {
      const { Checkout } = await import("@freemius/checkout");
      const overlay = new Checkout(data.checkout.options as ConstructorParameters<typeof Checkout>[0], false, data.checkout.baseUrl);
      let purchased = false;
      await overlay.open({
        purchaseCompleted: (result) => {
          purchased = true;
          const licenseId = result?.purchase?.license_id;
          const confirm = licenseId
            ? fetch("/api/billing/card/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ licenseId: String(licenseId) }), cache: "no-store" }).catch(() => null)
            : Promise.resolve(null);
          void confirm.finally(() => router.push(orderPage));
        },
        afterClose: () => {
          if (!purchased) setBusy(false);
        },
      });
    } catch {
      window.location.assign(data.checkout.link); // the overlay could not open: use the hosted checkout page
    }
  };

  return (
    <div className="space-y-3">
      {error ? <Notice tone="error">{error}</Notice> : null}
      <Button size={size} variant={variant} className={className ?? "w-full"} onClick={start} disabled={busy}>
        {busy ? (
          <>
            <Spinner /> Opening secure card checkout…
          </>
        ) : (
          label
        )}
      </Button>
    </div>
  );
}
