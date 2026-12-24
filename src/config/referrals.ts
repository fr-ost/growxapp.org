/**
 * The affiliate (referral) program's numbers and fixed lists (docs/REFERRALS.md section 2). The program pays commission
 * only: no Premium days and no longer trial. The database has its own copy in public.referral_settings() and
 * public.referral_reserved_names(); tests/referrals-db.test.ts checks the two agree.
 *
 * No "server-only" here: the proxy, the /r/ route and client components import this file. It holds no secrets.
 */

export const REFERRAL = {
  /** Commission in basis points of what the friend paid before tax (1000 = 10%). */
  commissionBps: 1000,
  /** Commission is earned on purchases made within this many months of the friend's sign-up. */
  commissionMonths: 12,
  /** Days a commission stays pending (the refund window) before it becomes available. */
  pendingDays: 14,
  /** A code can be attached within this many days of the friend's sign-up. */
  attachWindowDays: 7,
  /** Smallest withdrawal, in US cents. */
  minWithdrawalCents: 1000,
  /** A payout to an address that was never paid before waits this long before an admin can start it. */
  newAddressHoldHours: 24,
  /** TS only: the gx_ref cookie lifetime. */
  cookieDays: 60,
  /** TS only: the gx_seen cookie lifetime. */
  seenCookieDays: 365,
  /** TS only: how many account tokens gx_seen keeps (newest first). */
  seenMax: 5,
  /** TS only: a code in the sign-up metadata is trusted only when written within this window of the account's creation. */
  metadataWindowSeconds: 120,
} as const;

/**
 * The old rule, for referrals made before the program became commission only (`referrals.reward_days_promised` in the
 * database): the Premium days a referrer gets when such a referral is verified, and the most one referrer could get.
 * Only Terms 7.4 and the tests use it. No new referral brings days.
 */
export const OLD_REWARD = { days: 7, capDays: 90 } as const;

/**
 * How admin notices name the referral migration while it is not installed. No version in it: apply_migration records the
 * call time as the version and the file is renamed to it afterwards (docs/SUPABASE_PRODUCTION.md), so a rename must not
 * leave a stale path on screen.
 */
export const REFERRAL_MIGRATION = "the referral migration (supabase/migrations/*_referrals.sql, docs/REFERRALS.md section 1)";

/** The commission on one payment, in cents: rounded down to the cent, exactly as public.referral_accrue does. */
export const commissionCents = (paidCents: number): number => Math.floor((paidCents * REFERRAL.commissionBps) / 10_000);

export type PayoutNetworkId = "tron_usdt" | "bsc_usdt" | "base_usdc" | "sol_usdt" | "eth_usdt";

export interface PayoutNetworkInfo {
  id: PayoutNetworkId;
  label: string;
  asset: "USDT" | "USDC";
  family: "evm" | "tron" | "solana";
  /** Block explorer prefix; append the transaction hash. */
  explorerTx: string;
}

/** Networks a referral balance can be paid out on, in display order. We pay the network fee. */
export const PAYOUT_NETWORKS: readonly PayoutNetworkInfo[] = [
  { id: "tron_usdt", label: "USDT on TRON (TRC20)", asset: "USDT", family: "tron", explorerTx: "https://tronscan.org/#/transaction/" },
  { id: "bsc_usdt", label: "USDT on BNB Smart Chain (BEP20)", asset: "USDT", family: "evm", explorerTx: "https://bscscan.com/tx/" },
  { id: "base_usdc", label: "USDC on Base", asset: "USDC", family: "evm", explorerTx: "https://basescan.org/tx/" },
  { id: "sol_usdt", label: "USDT on Solana", asset: "USDT", family: "solana", explorerTx: "https://solscan.io/tx/" },
  { id: "eth_usdt", label: "USDT on Ethereum (ERC20)", asset: "USDT", family: "evm", explorerTx: "https://etherscan.io/tx/" },
];

export const PAYOUT_NETWORK_IDS = PAYOUT_NETWORKS.map((n) => n.id) as [PayoutNetworkId, ...PayoutNetworkId[]];

export const isPayoutNetwork = (v: unknown): v is PayoutNetworkId => typeof v === "string" && (PAYOUT_NETWORK_IDS as string[]).includes(v);

export const payoutNetwork = (id: string): PayoutNetworkInfo | undefined => PAYOUT_NETWORKS.find((n) => n.id === id);

/**
 * Explorer link for a payout transaction, or null for an unknown network. The stored tx_hash keeps what the admin
 * entered (trimmed, docs/REFERRALS.md section 7); a TRON id may carry a 0x prefix that Tronscan does not resolve, so the
 * link uses the bare id for the tron family. EVM hashes keep their 0x. The hash is URL-encoded.
 */
export const txExplorerUrl = (network: string, txHash: string): string | null => {
  const n = payoutNetwork(network);
  if (!n) return null;
  const hash = txHash.trim();
  return n.explorerTx + encodeURIComponent(n.family === "tron" ? hash.replace(/^0x/i, "") : hash);
};

/** Plans a referral balance can buy, at the regular price from getBillable(). */
export const BALANCE_PLANS = ["PRO_MONTHLY", "PRO_YEARLY"] as const;
export type BalancePlan = (typeof BALANCE_PLANS)[number];
/** Days each balance plan adds (mirrors referral_settings().plans). */
export const BALANCE_PLAN_DAYS: Record<BalancePlan, number> = { PRO_MONTHLY: 30, PRO_YEARLY: 365 };

/**
 * Custom codes that are refused (and ?ref= values the proxy ignores): brands, staff words, and the directories, launch
 * sites and other referrers that add their own ?ref=<site> source tag to outbound links (src/data/badges.ts,
 * docs/BACKLINKS.md section 3, live listings), so nobody can claim such a tag as a custom code and collect organic
 * traffic. Adding a listing adds its tag here and in SQL. The TS mirror of the SQL list in public.referral_reserved_names() (the offensive list and the
 * automatic-code pattern live only in SQL). Upper case, 4 to 16 letters or digits.
 */
export const RESERVED_REFERRAL_NAMES: readonly string[] = [
  "ADMIN",
  "ADMINISTRATOR",
  "SUPPORT",
  "HELP",
  "HELPDESK",
  "STAFF",
  "TEAM",
  "OFFICIAL",
  "MODERATOR",
  "SYSTEM",
  "ROOT",
  "OWNER",
  "FOUNDER",
  "BILLING",
  "PAYMENT",
  "PAYMENTS",
  "PAYOUT",
  "REFUND",
  "SECURITY",
  "ABUSE",
  "CONTACT",
  "INFO",
  "SALES",
  "PRESS",
  "NEWS",
  "TEST",
  "NULL",
  "UNDEFINED",
  "PREMIUM",
  "TRIAL",
  "FREE",
  "TWITTER",
  "XCOM",
  "XCORP",
  "ELONMUSK",
  "CHROME",
  "GOOGLE",
  "FREEMIUS",
  "NOWPAYMENTS",
  // directories, launch sites and other ?ref=<site> source tags
  "PRODUCTHUNT",
  "TOOLFOUND",
  "ALTERNATIVETO",
  "SAASHUB",
  "BETALIST",
  "UNEED",
  "MICROLAUNCH",
  "FAZIER",
  "PEERLIST",
  "INDIEHACKERS",
  "SIDEPROJECTORS",
  "LAUNCHINGNEXT",
  "CRUNCHBASE",
  "CAPTERRA",
  "TAAFT",
  "FUTURETOOLS",
  "TOOLIFY",
  "FUTUREPEDIA",
  "HACKERNEWS",
  "REDDIT",
  "NEWSLETTER",
];

/** Any code containing one of these is refused. */
export const RESERVED_REFERRAL_SUBSTRINGS: readonly string[] = ["GROWX", "XFOLLOW"];

/** The Share on X draft (section 8.4). The link goes in the intent's `url` parameter, never in this text. */
export const REFERRAL_SHARE_TEXT = "I use GrowX, a Chrome extension for X (Twitter). Try it with my link. I earn a commission if you buy Premium.";
