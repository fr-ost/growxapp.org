/**
 * Marks of the payment methods the checkout really takes. Static SVG files in /public/payment-logos (CC0 artwork from
 * the Iconify "logos" set and cryptocurrency-icons), so no third-party request and nothing for the CSP to allow.
 *
 * Cards: the brands the Freemius checkout itself shows on its card form (Visa, Mastercard, American Express, Discover,
 * JCB, Diners Club). Coins: the networks the site states (Ethereum, BNB Smart Chain / BEP20 with USDT as the common
 * stablecoin there, and USDC on Base). The exact coin list on the payment page comes from the NOWPayments dashboard, so
 * keep this list in step with it.
 */

const CARD_BRANDS = [
  { file: "visa", name: "Visa", w: 40, h: 13 },
  { file: "mastercard", name: "Mastercard", w: 28, h: 22 },
  { file: "amex", name: "American Express", w: 22, h: 22 },
  { file: "discover", name: "Discover", w: 56, h: 9 },
  { file: "jcb", name: "JCB", w: 28, h: 22 },
  { file: "dinersclub", name: "Diners Club", w: 54, h: 14 },
] as const;

const COINS = [
  { file: "eth", name: "Ethereum (ETH)", label: "ETH" },
  { file: "usdt", name: "Tether (USDT) on BNB Smart Chain", label: "USDT · BEP20" },
  { file: "bnb", name: "BNB Smart Chain (BEP20)", label: "BNB Smart Chain · BEP20" },
  { file: "usdc", name: "USD Coin (USDC) on Base", label: "USDC · Base" },
] as const;

const chip = "inline-flex h-8 items-center rounded-md border border-hairline-strong bg-white px-2";

/** Card brands accepted by the card checkout. */
export function CardBrandLogos({ className = "" }: { className?: string }) {
  return (
    <ul aria-label="Cards accepted" className={`flex flex-wrap items-center gap-1.5 ${className}`} data-testid="card-brands">
      {CARD_BRANDS.map((b) => (
        <li key={b.file} className={`${chip} w-[4.5rem] justify-center`} title={b.name}>
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG; next/image adds nothing here */}
          <img src={`/payment-logos/${b.file}.svg`} alt={`${b.name} logo`} width={b.w} height={b.h} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}

/** Coins and networks accepted by the crypto checkout. */
export function CoinLogos({ className = "" }: { className?: string }) {
  return (
    <ul aria-label="Crypto accepted" className={`flex flex-wrap items-center gap-1.5 ${className}`} data-testid="coin-logos">
      {COINS.map((c) => (
        <li key={c.file} className={`${chip} gap-1.5 font-mono text-[11px] font-semibold text-text-2`} title={c.name}>
          {/* The alt names the coin for screen readers (and image search); the short visible label repeats it. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG; next/image adds nothing here */}
          <img src={`/payment-logos/${c.file}.svg`} alt={c.name} width={18} height={18} loading="lazy" decoding="async" />
          <span aria-hidden="true">{c.label}</span>
        </li>
      ))}
    </ul>
  );
}
