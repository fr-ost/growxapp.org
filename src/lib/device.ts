type Nav = { userAgent?: string; maxTouchPoints?: number; userAgentData?: { mobile?: boolean } };

/** A phone or tablet, where the extension cannot be installed. iPadOS calls itself a Mac, so its touch points tell. */
export function isMobileDevice(nav: Nav | undefined = typeof navigator === "undefined" ? undefined : (navigator as Nav)): boolean {
  if (!nav) return false;
  if (nav.userAgentData?.mobile) return true;
  const ua = nav.userAgent ?? "";
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || (/Macintosh/.test(ua) && (nav.maxTouchPoints ?? 0) > 1);
}
