import officialAddresses from '@bloxchain/contracts/official-deployed-addresses.json';
import { defineChain, getAddress, keccak256, toBytes, toFunctionSelector, type Address, type Hex } from 'viem';

export const TARGET_CHAIN = defineChain({
  id: 84532,
  name: 'Base Sepolia',
  nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: {
      http: ['https://sepolia.base.org'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Basescan',
      url: 'https://sepolia.basescan.org',
      apiUrl: 'https://api-sepolia.basescan.org/api',
    },
  },
  testnet: true,
});
export const TARGET_CHAIN_KEY = 'base-sepolia' as const;
export const TARGET_CHAIN_ID = 84532;
export const DEFAULT_PUBLIC_RPC_URL = 'https://sepolia.base.org';
export const EXPLORER_BASE_URL = 'https://sepolia.basescan.org';

type OfficialContractsMap = typeof officialAddresses.catalog.contracts;

function readOfficialCatalogAddress(name: keyof OfficialContractsMap): Address {
  const row = officialAddresses.catalog.contracts[name];
  if (!row?.address) {
    throw new Error(`Official contract ${name} missing from official-deployed-addresses.json`);
  }
  return getAddress(row.address);
}

const baseSepoliaEntry = officialAddresses.networks['base-sepolia'];
if (!baseSepoliaEntry || baseSepoliaEntry.chainId !== TARGET_CHAIN_ID) {
  throw new Error('base-sepolia entry missing or mismatched in official-deployed-addresses.json');
}

export const OFFICIAL_MINT_GAS_LIMIT = BigInt(
  officialAddresses.catalog.contracts.BasicFactory.gas.sendWithGasLimit
);

/**
 * Official CreateX v1.1.0 catalog resolved directly from
 * `@bloxchain/contracts/official-deployed-addresses.json` (never hard-coded).
 */
export const OFFICIAL_CONTRACTS = {
  catalogId: baseSepoliaEntry.catalog,
  basicFactory: readOfficialCatalogAddress('BasicFactory'),
  basicAccountTemplate: readOfficialCatalogAddress('BasicAccount'),
  engineBlox: readOfficialCatalogAddress('EngineBlox'),
  guardControllerDefinitions: readOfficialCatalogAddress('GuardControllerDefinitions'),
  runtimeRBACDefinitions: readOfficialCatalogAddress('RuntimeRBACDefinitions'),
  secureOwnableDefinitions: readOfficialCatalogAddress('SecureOwnableDefinitions'),
} as const;

export const OFFICIAL_MINT = {
  factory: OFFICIAL_CONTRACTS.basicFactory,
  implementation: OFFICIAL_CONTRACTS.basicAccountTemplate,
} as const;

/**
 * Custom guarded vendor-payment schema registered on BasicAccount via REGISTER_FUNCTION.
 *
 * Verified in `@bloxchain/contracts@2.0.0` (`EngineBlox.sol` L1398 & L1483):
 * `NATIVE_TRANSFER_SELECTOR` is explicitly NOT whitelist-gated (`addTargetToWhitelist`
 * reverts `NotSupported`), and `BasicAccount.sol` L62–94 disables attached payments.
 * Registering `payInvoice(bytes32)` enforces strict per-recipient on-chain allowlisting
 * (`TargetNotWhitelisted` at Request) while forwarding native ETH cleanly to approved vendor EOAs.
 */
export const PAY_INVOICE_SIGNATURE = 'payInvoice(bytes32)' as const;
export const PAY_INVOICE_OPERATION_NAME = 'VENDOR_PAYMENT' as const;
export const PAY_INVOICE_SELECTOR: Hex = toFunctionSelector(PAY_INVOICE_SIGNATURE);
export const PAY_INVOICE_OPERATION_TYPE: Hex = keccak256(toBytes(PAY_INVOICE_OPERATION_NAME));

/** Custom RBAC role hashes */
export const ROLE_NAMES = {
  AGENT: 'AGENT',
  CHECKER: 'CHECKER',
} as const;

/**
 * Built-in Bloxchain RBAC role hashes (bytes32).
 * Computed directly via keccak256 because `@bloxchain/sdk@2.0.2`'s `ROLES.*`
 * constants are double-hex-encoded into 66-byte strings (bytes66).
 */
export const BUILT_IN_ROLE_HASHES = {
  OWNER_ROLE: keccak256(toBytes('OWNER_ROLE')),
  BROADCASTER_ROLE: keccak256(toBytes('BROADCASTER_ROLE')),
  RECOVERY_ROLE: keccak256(toBytes('RECOVERY_ROLE')),
} as const;

export const CUSTOM_ROLE_HASHES = {
  AGENT: keccak256(toBytes(ROLE_NAMES.AGENT)),
  CHECKER: keccak256(toBytes(ROLE_NAMES.CHECKER)),
} as const;

/** Official 1-day minimum timelock for BasicAccount (86,400 seconds) */
export const TIMELOCK_PERIOD_SEC = BigInt(86_400);

/** Explicit gas limit used when sending intentional revert txs for on-chain evidence */
export const REJECTED_TX_EXPLICIT_GAS = BigInt(500_000);

/**
 * Verified selectors matching `@bloxchain/sdk@2.0.2`
 * (`GUARD_CONTROLLER_FUNCTION_SELECTORS` & `RUNTIME_RBAC_FUNCTION_SELECTORS`).
 */
export const PROTOCOL_SELECTORS = {
  EXECUTE_WITH_TIMELOCK_SELECTOR: '0xe85b3c5e' as Hex,
  EXECUTE_WITH_PAYMENT_SELECTOR: '0x6b15b619' as Hex,
  APPROVE_TIMELOCK_EXECUTION_SELECTOR: '0x805f14ab' as Hex,
  CANCEL_TIMELOCK_EXECUTION_SELECTOR: '0x97b292fa' as Hex,
  APPROVE_TIMELOCK_EXECUTION_META_SELECTOR: '0x532abced' as Hex,
  CANCEL_TIMELOCK_EXECUTION_META_SELECTOR: '0x4420bbdc' as Hex,
  GUARD_CONFIG_BATCH_EXECUTE_SELECTOR: '0x0be9292f' as Hex,
  GUARD_CONFIG_BATCH_META_SELECTOR: '0xc696bdee' as Hex,
  REQUEST_AND_APPROVE_EXECUTION_SELECTOR: '0xde0df793' as Hex,
  NATIVE_TRANSFER_SELECTOR: '0xd8cb519d' as Hex,
  ROLE_CONFIG_BATCH_EXECUTE_SELECTOR: '0xb8fa7b40' as Hex,
  ROLE_CONFIG_BATCH_META_SELECTOR: '0xdfcd4035' as Hex,
  PAY_INVOICE_SELECTOR,
} as const;

/** Verified gas envelopes matching `@bloxchain/sdk@2.0.2` (`GAS_ENVELOPE`) */
export const PROTOCOL_GAS_ENVELOPE = {
  cloneOfTestAccount: BigInt(16_183_550),
  cloneSendGasLimit: OFFICIAL_MINT_GAS_LIMIT,
  cloneGasFloor: BigInt(15_000_000),
  guardConfigBatch: BigInt(1_000_000),
  roleConfigBatch: BigInt(2_000_000),
  mintSendGasLimit: OFFICIAL_MINT_GAS_LIMIT,
  rejectedTxExplicitGas: REJECTED_TX_EXPLICIT_GAS,
} as const;

export function explorerTxUrl(txHash: string): string {
  return `${EXPLORER_BASE_URL}/tx/${txHash}`;
}

export function explorerAddressUrl(address: Address | string): string {
  return `${EXPLORER_BASE_URL}/address/${address}`;
}
