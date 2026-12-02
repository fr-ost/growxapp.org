/**
 * Public wording about how to pay. Card payments (Freemius) are named only once they are open to everyone; until then
 * every page keeps its crypto-only wording, word for word. NEXT_PUBLIC_CARD_PAYMENTS is set by next.config.ts at build
 * time from the Freemius settings (src/config/card-live.ts), so server and browser render the same text. Going live is
 * FREEMIUS_SANDBOX=false plus a redeploy.
 */
export const CARD_PAYMENTS_LIVE = process.env.NEXT_PUBLIC_CARD_PAYMENTS === "1";

/** The crypto-only wording today, the card-and-crypto wording once card payments are live. */
export const byCard = <T,>(cryptoOnly: T, withCard: T): T => (CARD_PAYMENTS_LIVE ? withCard : cryptoOnly);
