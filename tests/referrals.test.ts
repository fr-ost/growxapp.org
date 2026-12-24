import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { PAYOUT_NETWORKS, REFERRAL, REFERRAL_SHARE_TEXT, RESERVED_REFERRAL_NAMES } from "@/config/referrals";
import { base58Decode, checksumEvmAddress, displayPayoutAddress, validatePayoutAddress, validateTxHash } from "@/lib/referrals/address";
import { AUTO_REFERRAL_CODE_RE, isReservedReferralName, normalizeReferralCode } from "@/lib/referrals/code";
import { parseSeenTokens, referralCookieOptions, seenCookieOptions, seenToken, withSeenToken, writeSeenCookie } from "@/lib/referrals/cookies";
import { metadataTrusted, referralCodeForActivation } from "@/lib/referrals/metadata";
import { withReferralNotice } from "@/lib/referrals/notice";
import { referralLink, xShareUrl } from "@/lib/referrals/share";

describe("referral code helpers", () => {
  it("normalizes case and spaces and enforces 4 to 16 letters or digits", () => {
    expect(normalizeReferralCode(" gx7k 2q ")).toBe("GX7K2Q");
    expect(normalizeReferralCode("abcd")).toBe("ABCD");
    expect(normalizeReferralCode("ABCDEFGHIJKLMNOP")).toBe("ABCDEFGHIJKLMNOP");
    for (const bad of ["abc", "ABCDEFGHIJKLMNOPQ", "GX-7K2Q", "GX_7K2Q", "", "ÄBCD", null, undefined]) expect(normalizeReferralCode(bad as string)).toBeNull();
  });

  it("reserves brands, staff words and directories, but never the automatic GX codes", () => {
    expect(isReservedReferralName("ADMIN")).toBe(true);
    expect(isReservedReferralName("producthunt")).toBe(true);
    expect(isReservedReferralName("MYGROWXCODE")).toBe(true);
    expect(isReservedReferralName("XFOLLOW1")).toBe(true);
    expect(isReservedReferralName("GX7K2Q")).toBe(false);
    expect(isReservedReferralName("NOPE22")).toBe(false);
    // directory and launch-site ?ref= source tags (docs/BACKLINKS.md section 3) can never be claimed or captured
    for (const tag of ["betalist", "SAASHUB", "uneed", "MICROLAUNCH", "PEERLIST", "TOOLIFY", "TAAFT", "FUTURETOOLS", "ALTERNATIVETO", "HACKERNEWS", "REDDIT", "NEWSLETTER", "TOOLFOUND"]) {
      expect(isReservedReferralName(tag), tag).toBe(true);
    }
    for (const name of RESERVED_REFERRAL_NAMES) {
      expect(normalizeReferralCode(name)).toBe(name);
      expect(isReservedReferralName(name)).toBe(true);
    }
  });

  it("matches the automatic code pattern (no 0, 1, I, L or O)", () => {
    expect(AUTO_REFERRAL_CODE_RE.test("GX7K2Q")).toBe(true);
    for (const bad of ["GX0K2Q", "GX1K2Q", "GXIK2Q", "GXLK2Q", "GXOK2Q", "GX7K2", "GX7K2QQ", "XX7K2Q"]) expect(AUTO_REFERRAL_CODE_RE.test(bad)).toBe(false);
  });
});

describe("payout address validation", () => {
  const EIP55 = ["0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed", "0xfB6916095ca1df60bB79Ce92cE3Ea74c37c5d359", "0xdbF03B407c01E7cD3CBea99509d93f8DDDC8C6FB", "0xD1220A0cf47c7B9Be7A2E6BA89F429762e7b9aDb"];

  it("computes EIP-55 checksums (reference vectors)", () => {
    for (const a of EIP55) expect(checksumEvmAddress(a.toLowerCase())).toBe(a);
  });

  it("accepts EIP-55, all-lower and all-upper EVM addresses and stores them lower case", () => {
    for (const network of ["bsc_usdt", "base_usdc", "eth_usdt"] as const) {
      for (const a of EIP55) {
        expect(validatePayoutAddress(network, `  ${a} `)).toEqual({ ok: true, address: a.toLowerCase(), display: a });
        expect(validatePayoutAddress(network, a.toLowerCase())).toEqual({ ok: true, address: a.toLowerCase(), display: a });
        expect(validatePayoutAddress(network, `0x${a.slice(2).toUpperCase()}`)).toEqual({ ok: true, address: a.toLowerCase(), display: a });
      }
    }
  });

  it("rejects a mixed-case EVM address with a wrong checksum and malformed ones", () => {
    const wrong = "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAeD"; // last letter case flipped
    expect(validatePayoutAddress("eth_usdt", wrong)).toEqual({ ok: false });
    for (const bad of ["5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed", "0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAe", "0xZaAeb6053F3E94C9b9A09f33669435E7Ef1BeAed", ""]) {
      expect(validatePayoutAddress("bsc_usdt", bad)).toEqual({ ok: false });
    }
  });

  it("checks TRON base58check (version 0x41, double sha256)", () => {
    const usdt = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
    expect(validatePayoutAddress("tron_usdt", usdt)).toEqual({ ok: true, address: usdt, display: usdt });
    const decoded = base58Decode(usdt)!;
    expect(decoded.length).toBe(25);
    expect(decoded[0]).toBe(0x41);
    expect(validatePayoutAddress("tron_usdt", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6u")).toEqual({ ok: false }); // checksum broken
    expect(validatePayoutAddress("tron_usdt", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6")).toEqual({ ok: false }); // too short
    expect(validatePayoutAddress("tron_usdt", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj60")).toEqual({ ok: false }); // 0 is not base58
    expect(validatePayoutAddress("tron_usdt", EIP55[0])).toEqual({ ok: false });
  });

  it("accepts Solana addresses that decode to exactly 32 bytes", () => {
    for (const a of ["So11111111111111111111111111111111111111112", "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", "11111111111111111111111111111111"]) {
      expect(base58Decode(a)?.length).toBe(32);
      expect(validatePayoutAddress("sol_usdt", a)).toEqual({ ok: true, address: a, display: a });
    }
    expect(validatePayoutAddress("sol_usdt", "1".repeat(34))).toEqual({ ok: false }); // 34 bytes
    expect(validatePayoutAddress("sol_usdt", "So1111111111111111111111111111111111111111I")).toEqual({ ok: false }); // I is not base58
    expect(validatePayoutAddress("sol_usdt", EIP55[0])).toEqual({ ok: false });
  });

  it("rejects unknown networks and shows EVM addresses in EIP-55 form", () => {
    expect(validatePayoutAddress("btc" as never, "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t")).toEqual({ ok: false });
    expect(displayPayoutAddress("eth_usdt", EIP55[0].toLowerCase())).toBe(EIP55[0]);
    expect(displayPayoutAddress("tron_usdt", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t")).toBe("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
    expect(PAYOUT_NETWORKS.map((n) => n.id)).toEqual(["tron_usdt", "bsc_usdt", "base_usdc", "sol_usdt", "eth_usdt"]);
  });

  it("validates transaction hashes per network", () => {
    const hex = "a".repeat(64);
    expect(validateTxHash("eth_usdt", ` 0x${hex} `)).toEqual({ ok: true, txHash: `0x${hex}` });
    expect(validateTxHash("eth_usdt", hex)).toEqual({ ok: false });
    expect(validateTxHash("tron_usdt", hex)).toEqual({ ok: true, txHash: hex });
    expect(validateTxHash("tron_usdt", `0x${hex}`)).toEqual({ ok: true, txHash: `0x${hex}` });
    expect(validateTxHash("tron_usdt", "a".repeat(63))).toEqual({ ok: false });
    const sig = "5".repeat(87) + "J";
    expect(validateTxHash("sol_usdt", sig)).toEqual({ ok: true, txHash: sig });
    expect(validateTxHash("sol_usdt", `0x${hex}`)).toEqual({ ok: false });
  });
});

describe("gx_seen tokens", () => {
  const ids = ["11111111-1111-4111-8111-111111111111", "22222222-2222-4222-8222-222222222222", "33333333-3333-4333-8333-333333333333", "44444444-4444-4444-8444-444444444444", "55555555-5555-4555-8555-555555555555", "66666666-6666-4666-8666-666666666666"];

  it("is the first 16 hex characters of sha256('growx-seen:' + lower-case id)", () => {
    const expected = createHash("sha256").update(`growx-seen:${ids[0]}`).digest("hex").slice(0, 16);
    expect(seenToken(ids[0])).toBe(expected);
    expect(seenToken(ids[0].toUpperCase())).toBe(expected);
    expect(seenToken(ids[0])).toMatch(/^[0-9a-f]{16}$/);
  });

  it("puts the newest account first, deduplicates and keeps at most 5", () => {
    let v: string | undefined;
    for (const id of ids) v = withSeenToken(v, id);
    const tokens = parseSeenTokens(v);
    expect(tokens).toEqual(ids.slice(1).reverse().map(seenToken));
    expect(tokens).toHaveLength(REFERRAL.seenMax);
    const again = withSeenToken(v, ids[3]);
    expect(parseSeenTokens(again)[0]).toBe(seenToken(ids[3]));
    expect(parseSeenTokens(again)).toHaveLength(5);
    expect(new Set(parseSeenTokens(again)).size).toBe(5);
  });

  it("drops junk from a tampered cookie", () => {
    expect(parseSeenTokens(`zz.${seenToken(ids[0])}.${"a".repeat(17)}.${seenToken(ids[0])}`)).toEqual([seenToken(ids[0])]);
    expect(withSeenToken("garbage", ids[1])).toBe(seenToken(ids[1]));
  });

  it("writes the cookie only when it changes, with the section 5.2 options", () => {
    const set: unknown[][] = [];
    const store = { set: (...a: unknown[]) => set.push(a) };
    writeSeenCookie(store, undefined, ids[0], true);
    expect(set).toEqual([["gx_seen", seenToken(ids[0]), { path: "/", maxAge: 365 * 86400, sameSite: "lax", secure: true, httpOnly: true }]]);
    writeSeenCookie(store, seenToken(ids[0]), ids[0], true);
    expect(set).toHaveLength(1);
    expect(referralCookieOptions(false)).toEqual({ path: "/", maxAge: 60 * 86400, sameSite: "lax", secure: false, httpOnly: true });
    expect(seenCookieOptions(false).maxAge).toBe(365 * 86400);
  });
});

describe("trusted sign-up metadata", () => {
  const created = "2026-12-01T10:00:00.000Z";
  const plus = (s: number) => new Date(Date.parse(created) + s * 1000).toISOString();
  const emailUser = (over: Record<string, unknown> = {}) => ({
    created_at: created,
    identities: [{ provider: "email" }],
    user_metadata: { growx_referral_code: "gx7k2q", growx_referral_at: plus(1) },
    confirmation_sent_at: plus(1),
    ...over,
  });

  it("trusts a code written with the account (confirmation pending or auto-confirm)", () => {
    expect(metadataTrusted(emailUser())).toBe(true);
    expect(metadataTrusted(emailUser({ confirmation_sent_at: null }))).toBe(true);
    expect(referralCodeForActivation(emailUser(), "OTHER1")).toEqual({ code: "GX7K2Q", typed: true, metadataIgnored: false });
  });

  it("ignores a planted code after a repeated sign-up of an unconfirmed address (confirmation_sent_at bumped)", () => {
    const repeated = emailUser({ confirmation_sent_at: plus(3 * 3600) });
    expect(metadataTrusted(repeated)).toBe(false);
    expect(referralCodeForActivation(repeated, null)).toEqual({ code: null, typed: false, metadataIgnored: true });
    expect(referralCodeForActivation(repeated, "abcd12")).toEqual({ code: "ABCD12", typed: false, metadataIgnored: true });
  });

  it("ignores a planted code when a password reset confirmed the address (recovery_sent_at before email_confirmed_at)", () => {
    // The attacker signed up once (confirmation_sent_at ~ created_at); the victim got in with Forgot password days later.
    const viaReset = emailUser({ recovery_sent_at: plus(2 * 86400), email_confirmed_at: plus(2 * 86400 + 90) });
    expect(metadataTrusted(viaReset)).toBe(false);
    expect(referralCodeForActivation(viaReset, null)).toEqual({ code: null, typed: false, metadataIgnored: true });
    // a reset requested while the address is still unconfirmed: the reset (or a later confirmation) cannot prove the code
    expect(metadataTrusted(emailUser({ recovery_sent_at: plus(60), email_confirmed_at: null }))).toBe(false);
    expect(metadataTrusted(emailUser({ recovery_sent_at: plus(60) }))).toBe(false);
  });

  it("ignores a planted code once an administrator confirmed the address or changed the email (app_metadata flag)", () => {
    const adminConfirmed = { app_metadata: { provider: "email", growx_referral_untrusted: true }, email_confirmed_at: plus(2 * 86400) };
    // admin confirm, then a password reset a minute later (recovery_sent_at > email_confirmed_at + slack)
    const thenReset = emailUser({ ...adminConfirmed, recovery_sent_at: plus(2 * 86400 + 60) });
    expect(metadataTrusted(thenReset)).toBe(false);
    expect(referralCodeForActivation(thenReset, null)).toEqual({ code: null, typed: false, metadataIgnored: true });
    // admin confirm, then the pre-registering attacker signs in with the password (or a Google link): no recovery at all
    const thenSignIn = emailUser({ ...adminConfirmed, recovery_sent_at: null });
    expect(metadataTrusted(thenSignIn)).toBe(false);
    expect(referralCodeForActivation(thenSignIn, "abcd12")).toEqual({ code: "ABCD12", typed: false, metadataIgnored: true });
    // the same account without the flag would have been trusted: the flag is what refuses it
    expect(metadataTrusted(emailUser({ email_confirmed_at: plus(2 * 86400), recovery_sent_at: plus(2 * 86400 + 60) }))).toBe(true);
    expect(metadataTrusted(emailUser({ app_metadata: { growx_referral_untrusted: "true" } }))).toBe(true);
  });

  it("keeps the code for a real user who confirmed late, or who reset the password after confirming", () => {
    expect(metadataTrusted(emailUser({ email_confirmed_at: plus(20 * 3600) }))).toBe(true);
    expect(metadataTrusted(emailUser({ email_confirmed_at: plus(300), recovery_sent_at: plus(3 * 86400) }))).toBe(true);
    expect(metadataTrusted(emailUser({ confirmation_sent_at: null, email_confirmed_at: plus(1), recovery_sent_at: plus(86400) }))).toBe(true);
  });

  it("ignores metadata written outside the window or without an email identity", () => {
    expect(metadataTrusted(emailUser({ user_metadata: { growx_referral_code: "GX7K2Q", growx_referral_at: plus(121) } }))).toBe(false);
    expect(metadataTrusted(emailUser({ user_metadata: { growx_referral_code: "GX7K2Q", growx_referral_at: plus(120) } }))).toBe(true);
    expect(metadataTrusted(emailUser({ user_metadata: { growx_referral_code: "GX7K2Q" } }))).toBe(false);
    expect(referralCodeForActivation(emailUser({ identities: [{ provider: "google" }] }), null)).toEqual({ code: null, typed: false, metadataIgnored: true });
  });

  it("uses the caller's code when there is no metadata code", () => {
    expect(referralCodeForActivation({ created_at: created, identities: [{ provider: "google" }], user_metadata: {} }, " gx7k2q")).toEqual({ code: "GX7K2Q", typed: false, metadataIgnored: false });
    expect(referralCodeForActivation({ created_at: created }, "bad!")).toEqual({ code: null, typed: false, metadataIgnored: false });
    // the callback says the person typed the gx_ref code in the /signup box (typed_ref)
    expect(referralCodeForActivation({ created_at: created, identities: [{ provider: "google" }], user_metadata: {} }, "nope22", true)).toEqual({ code: "NOPE22", typed: true, metadataIgnored: false });
    expect(referralCodeForActivation({ created_at: created }, "bad!", true)).toEqual({ code: null, typed: false, metadataIgnored: false });
  });
});

describe("activation notice", () => {
  it("adds referral= only when the trial started, the target is /dashboard and the status is known", () => {
    expect(withReferralNotice("/dashboard", "started", "attached")).toBe("/dashboard?referral=attached");
    expect(withReferralNotice("/dashboard?x=1", "started", "same_device")).toBe("/dashboard?x=1&referral=same_device");
    expect(withReferralNotice("/dashboard", "exists", "attached")).toBe("/dashboard");
    expect(withReferralNotice("/dashboard", "started", null)).toBe("/dashboard");
    expect(withReferralNotice("/dashboard", "started", "weird")).toBe("/dashboard");
    expect(withReferralNotice("/checkout?plan=x", "started", "attached")).toBe("/checkout?plan=x");
  });
});

describe("share helpers", () => {
  it("builds the canonical link and an X post draft", () => {
    expect(referralLink("GX7K2Q", "https://example.com/")).toBe("https://example.com/r/GX7K2Q");
    const u = new URL(xShareUrl("https://example.com/r/GX7K2Q"));
    expect(u.origin + u.pathname).toBe("https://x.com/intent/post");
    expect(u.searchParams.get("text")).toBe(REFERRAL_SHARE_TEXT);
    expect(u.searchParams.get("url")).toBe("https://example.com/r/GX7K2Q");
    expect(REFERRAL_SHARE_TEXT).not.toMatch(/[–—]/);
    // the draft says who earns from the link, and promises the reader nothing
    expect(REFERRAL_SHARE_TEXT).toContain("I earn a commission if you buy");
    expect(REFERRAL_SHARE_TEXT).not.toMatch(/free|days|trial|discount/i);
  });
});
