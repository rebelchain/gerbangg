import { parseEther, type Address } from 'viem';
import type { VendorEntry } from './types';

/**
 * Single source of truth for L1 Policy Guard thresholds and vendor registry.
 * Remember: amount caps and duplicate rules are enforced OFF-CHAIN (L1).
 * Never claim on-chain amount limits — Bloxchain enforces recipients, functions, roles, and signatures.
 */
export const GUARD_CONFIG = {
  DAILY_CAP_ETH: '0.10',
  DAILY_CAP_WEI: parseEther('0.10'),
  ROUTINE_MAX_ETH: '0.03',
  ROUTINE_MAX_WEI: parseEther('0.03'),
  DUPLICATE_WINDOW_DAYS: 7,
  /** Maximum routine requests to the same vendor within 24h before split-bill flag triggers */
  SPLIT_VELOCITY_WINDOW_HOURS: 24,
  SPLIT_VELOCITY_MAX_TXS: 2,
  /** UTC hours considered outside standard business operations (00:00–05:59 UTC) */
  ODD_HOURS_UTC_START: 0,
  ODD_HOURS_UTC_END: 5,
  /** Inflation threshold over vendor typical invoice (25%) */
  INFLATION_MULTIPLIER_BPS: BigInt(12_500),
} as const;

/**
 * Approved vendor addresses registered under PAY_INVOICE_SELECTOR whitelist.
 * Deterministic testnet addresses used consistently across harness, scripts, and console.
 */
export const APPROVED_VENDORS: VendorEntry[] = [
  {
    name: 'CloudScale Hosting Ltd.',
    category: 'Infrastructure',
    address: '0x111111111111111111111111111111111111a101',
    typicalInvoiceEth: '0.012',
  },
  {
    name: 'RPC Relay Systems',
    category: 'Node Provider',
    address: '0x222222222222222222222222222222222222b202',
    typicalInvoiceEth: '0.008',
  },
  {
    name: 'AuditLens Security Ops',
    category: 'Monitoring',
    address: '0x333333333333333333333333333333333333c303',
    typicalInvoiceEth: '0.015',
  },
];

/** Consistent attacker address used everywhere in demo, harness, and video */
export const ATTACKER_ADDRESS: Address = '0xDeaDbeefdEAdbeefdEadbEEFdeadbeEFdEaDbeeF';

/** Look-alike address matching CloudScale first 4 & last 4 hex chars */
export const LOOKALIKE_ATTACKER_ADDRESS: Address = '0x111199998888777766665555444433332222a101';

/** Non-payable / arbitrary external contract address */
export const EXTERNAL_CONTRACT_ADDRESS: Address = '0x4200000000000000000000000000000000000006';

/** Known owner address from HANDOFF.md §16 (display fallback when ACCOUNT_ADDRESS not yet set) */
export const DEFAULT_OWNER_DISPLAY = '0x7EA3202d612D911fBC23183a289060eb606EB4f1';

export function findVendorByAddress(address: string): VendorEntry | undefined {
  const lower = address.toLowerCase();
  return APPROVED_VENDORS.find((v) => v.address.toLowerCase() === lower);
}

export function isWhitelistedVendor(address: string): boolean {
  return Boolean(findVendorByAddress(address));
}
