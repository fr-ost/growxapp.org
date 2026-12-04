import { sha256 } from "@noble/hashes/sha2.js";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { payoutNetwork, type PayoutNetworkId } from "@/config/referrals";

/**
 * Payout address and transaction hash checks (pure; usable in the browser and on the server). The database repeats the
 * format regexes in referral_request_withdrawal and the admin functions; the checksums are checked only here.
 *   EVM (BNB Smart Chain, Base, Ethereum): ^0x[0-9a-fA-F]{40}$, mixed case must pass EIP-55; stored lower case.
 *   TRON: ^T + 33 base58 characters, base58check with version byte 0x41.
 *   Solana: 32 to 44 base58 characters that decode to exactly 32 bytes.
 */

export type PayoutNetwork = PayoutNetworkId;

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B58_MAP = new Map([...B58].map((c, i) => [c, i]));

/** Base58 (Bitcoin alphabet) to bytes; null on a character outside the alphabet. */
export function base58Decode(s: string): Uint8Array | null {
  const bytes: number[] = [];
  for (const ch of s) {
    let carry = B58_MAP.get(ch);
    if (carry === undefined) return null;
    for (let i = 0; i < bytes.length; i++) {
      carry += bytes[i] * 58;
      bytes[i] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  for (const ch of s) {
    if (ch !== "1") break;
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}

const EVM_RE = /^0x[0-9a-fA-F]{40}$/;
const TRON_RE = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const SOL_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** EIP-55 mixed-case checksum form of an EVM address (input in any case, with 0x). */
export function checksumEvmAddress(lower: string): string {
  const hex = lower.toLowerCase().replace(/^0x/, "");
  const hash = bytesToHex(keccak_256(utf8ToBytes(hex)));
  let out = "0x";
  for (let i = 0; i < hex.length; i++) out += parseInt(hash[i], 16) >= 8 ? hex[i].toUpperCase() : hex[i];
  return out;
}

function evm(raw: string): { ok: true; address: string; display: string } | { ok: false } {
  if (!EVM_RE.test(raw)) return { ok: false };
  const body = raw.slice(2);
  const mixed = body !== body.toLowerCase() && body !== body.toUpperCase();
  const display = checksumEvmAddress(raw);
  if (mixed && display !== `0x${body}`) return { ok: false };
  return { ok: true, address: raw.toLowerCase(), display };
}

function tron(raw: string): { ok: true; address: string; display: string } | { ok: false } {
  if (!TRON_RE.test(raw)) return { ok: false };
  const bytes = base58Decode(raw);
  if (!bytes || bytes.length !== 25 || bytes[0] !== 0x41) return { ok: false };
  const check = sha256(sha256(bytes.subarray(0, 21)));
  for (let i = 0; i < 4; i++) if (check[i] !== bytes[21 + i]) return { ok: false };
  return { ok: true, address: raw, display: raw };
}

function solana(raw: string): { ok: true; address: string; display: string } | { ok: false } {
  if (!SOL_RE.test(raw)) return { ok: false };
  const bytes = base58Decode(raw);
  if (!bytes || bytes.length !== 32) return { ok: false };
  return { ok: true, address: raw, display: raw };
}

/** `address` is the canonical form sent to the database (EVM lower case); `display` is what to show (EIP-55 for EVM). */
export function validatePayoutAddress(network: PayoutNetwork, raw: string): { ok: true; address: string; display: string } | { ok: false } {
  const info = payoutNetwork(network);
  if (!info || typeof raw !== "string") return { ok: false };
  const value = raw.trim();
  return info.family === "evm" ? evm(value) : info.family === "tron" ? tron(value) : solana(value);
}

/** How an address is shown: EIP-55 for EVM networks, as stored otherwise. */
export function displayPayoutAddress(network: string, address: string): string {
  return payoutNetwork(network)?.family === "evm" && EVM_RE.test(address) ? checksumEvmAddress(address) : address;
}

const TX_RE = { evm: /^0x[0-9a-fA-F]{64}$/, tron: /^(0x)?[0-9a-fA-F]{64}$/, solana: /^[1-9A-HJ-NP-Za-km-z]{64,88}$/ } as const;

/** A transaction hash in the network's format (trimmed). The database derives the duplicate key (tx_key) itself. */
export function validateTxHash(network: PayoutNetwork, raw: string): { ok: true; txHash: string } | { ok: false } {
  const info = payoutNetwork(network);
  if (!info || typeof raw !== "string") return { ok: false };
  const value = raw.trim();
  return TX_RE[info.family].test(value) ? { ok: true, txHash: value } : { ok: false };
}
