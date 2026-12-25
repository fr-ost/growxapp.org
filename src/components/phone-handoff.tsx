"use client";

import { useState } from "react";
import { IconCopy, IconMail, IconSend } from "@/components/icons";
import { Button, buttonClasses } from "@/components/ui/button";
import { BROWSERS } from "@/config/browsers";
import { AD_LANDING_PATH } from "@/config/nav";
import { PRODUCTION_URL } from "@/config/site";
import { currentAdVisit } from "@/lib/ad-visit";

/** The link a phone visitor sends to their computer. It keeps the ad's campaign, so the install is still credited to it. */
function handoffUrl(): string {
  const url = new URL(AD_LANDING_PATH, PRODUCTION_URL);
  const ad = currentAdVisit();
  if (ad) {
    url.searchParams.set("utm_source", ad.source);
    url.searchParams.set("utm_medium", "cpc");
    url.searchParams.set("utm_campaign", ad.campaign);
  }
  return url.toString();
}

/**
 * Shown on touch devices only (CSS, so it never flashes on a computer): GrowX is a desktop extension, so instead of a
 * dead end a phone visitor gets a link to open on their computer. Nothing is sent to GrowX.
 */
export function PhoneHandoff({ className = "" }: { className?: string }) {
  const [note, setNote] = useState("");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(handoffUrl());
      setNote("Link copied. Open it on your computer.");
    } catch {
      setNote(`Open ${new URL(PRODUCTION_URL).host}${AD_LANDING_PATH} on your computer.`);
    }
  };
  const share = async () => {
    if (typeof navigator.share !== "function") return copy();
    try {
      await navigator.share({ title: "Add GrowX to your browser", url: handoffUrl() });
    } catch (e) {
      // Closing the share sheet is not an error.
      if (!(e instanceof DOMException && e.name === "AbortError")) await copy();
    }
  };
  return (
    <div className={`mx-auto hidden max-w-md rounded-3xl border border-hairline-strong bg-white p-5 text-center shadow-[var(--shadow-hair)] pointer-coarse:block ${className}`}>
      <p className="font-bold">GrowX installs on a computer</p>
      <p className="mt-1 text-sm text-text-2">It is an extension for {BROWSERS} on a computer. Send yourself the link and add it when you are at your computer.</p>
      <div className="mt-4 grid gap-2">
        <Button type="button" onClick={share}>
          <IconSend size={18} /> Send to my computer
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="secondary" onClick={copy}>
            <IconCopy size={18} /> Copy link
          </Button>
          <a
            href={`mailto:?subject=${encodeURIComponent("Add GrowX to your browser")}&body=${encodeURIComponent(PRODUCTION_URL + AD_LANDING_PATH)}`}
            onClick={(e) => {
              e.currentTarget.href = `mailto:?subject=${encodeURIComponent("Add GrowX to your browser")}&body=${encodeURIComponent(handoffUrl())}`;
            }}
            className={buttonClasses("secondary")}
          >
            <IconMail size={18} /> Email it
          </a>
        </div>
      </div>
      <p role="status" className="mt-3 text-sm font-medium text-text-2 empty:hidden">
        {note}
      </p>
    </div>
  );
}
