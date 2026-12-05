import fs from 'node:fs';
import path from 'node:path';
import type * as BloxchainSdk from '@bloxchain/sdk';
import {
  createPublicClient,
  createWalletClient,
  http,
  isAddress,
  type Address,
  type Hex,
  type PublicClient,
  type WalletClient,
} from 'viem';
import { privateKeyToAccount, type PrivateKeyAccount } from 'viem/accounts';
import {
  TARGET_CHAIN,
  DEFAULT_PUBLIC_RPC_URL,
  OFFICIAL_CONTRACTS,
  OFFICIAL_MINT_GAS_LIMIT,
  PAY_INVOICE_SELECTOR,
  BUILT_IN_ROLE_HASHES,
  CUSTOM_ROLE_HASHES,
  PROTOCOL_SELECTORS,
} from './chains';

let sdkPromise: Promise<typeof BloxchainSdk> | null = null;
let cachedSdk: typeof BloxchainSdk | null = null;
let dotEnvLoaded = false;

/**
 * Loads `@bloxchain/sdk` dynamically via ESM `import()` so CLI scripts run under
 * `tsx` without hitting Node CJS `ERR_PACKAGE_PATH_NOT_EXPORTED` on the ESM-only SDK.
 */
export async function loadBloxchainSdk(): Promise<typeof BloxchainSdk> {
  if (!sdkPromise) {
    sdkPromise = import('@bloxchain/sdk').then((mod) => {
      cachedSdk = mod;
      return mod;
    });
  }
  return sdkPromise;
}

/**
 * Populates unset `process.env` entries from `.env.local` when running standalone
 * CLI scripts (`npm run mint`, `configure`, `prove`), without overwriting host env vars.
 */
function loadDotEnvLocalOnce(): void {
  if (dotEnvLoaded) return;
  dotEnvLoaded = true;
  try {
    const envPath = path.join(process.cwd(), '.env.local');
    if (!fs.existsSync(envPath)) return;
    const raw = fs.readFileSync(envPath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      if (!key || process.env[key]) continue;
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      process.env[key] = val;
    }
  } catch {
    // Ignore file-read errors in restricted/edge runtimes
  }
}

export interface LiveBloxchainEnv {
  rpcUrl: string;
  accountAddress?: Address;
  ownerAccount?: PrivateKeyAccount;
  agentAccount?: PrivateKeyAccount;
  checkerAccount?: PrivateKeyAccount;
  broadcasterAccount?: PrivateKeyAccount;
  recoveryAddress?: Address;
}

function parseOptionalKey(raw?: string): PrivateKeyAccount | undefined {
  if (!raw || !raw.trim()) return undefined;
  const normalized = raw.startsWith('0x') ? (raw.trim() as Hex) : (`0x${raw.trim()}` as Hex);
  if (!/^0x[0-9a-fA-F]{64}$/.test(normalized)) return undefined;
  return privateKeyToAccount(normalized);
}

export function loadLiveEnv(): LiveBloxchainEnv {
  loadDotEnvLocalOnce();
  const rpcUrl = process.env.RPC_URL?.trim() || DEFAULT_PUBLIC_RPC_URL;
  const rawAccount = process.env.ACCOUNT_ADDRESS?.trim();
  const rawRecovery = process.env.RECOVERY_ADDRESS?.trim();

  return {
    rpcUrl,
    accountAddress: rawAccount && isAddress(rawAccount) ? rawAccount : undefined,
    ownerAccount: parseOptionalKey(process.env.OWNER_PRIVATE_KEY),
    agentAccount: parseOptionalKey(process.env.AGENT_PRIVATE_KEY),
    checkerAccount: parseOptionalKey(process.env.CHECKER_PRIVATE_KEY),
    broadcasterAccount: parseOptionalKey(process.env.BROADCASTER_PRIVATE_KEY),
    recoveryAddress: rawRecovery && isAddress(rawRecovery) ? rawRecovery : undefined,
  };
}

export function createBaseSepoliaPublicClient(rpcUrl?: string): PublicClient {
  return createPublicClient({
    chain: TARGET_CHAIN,
    transport: http(rpcUrl || process.env.RPC_URL?.trim() || DEFAULT_PUBLIC_RPC_URL),
  }) as unknown as PublicClient;
}

export function createRoleWalletClient(account: PrivateKeyAccount, rpcUrl?: string): WalletClient {
  return createWalletClient({
    account,
    chain: TARGET_CHAIN,
    transport: http(rpcUrl || process.env.RPC_URL?.trim() || DEFAULT_PUBLIC_RPC_URL),
  }) as unknown as WalletClient;
}

export async function createOfficialBasicFactory(
  publicClient: PublicClient,
  walletClient?: WalletClient
) {
  const { BasicFactory } = await loadBloxchainSdk();
  return new BasicFactory(
    publicClient,
    walletClient,
    OFFICIAL_CONTRACTS.basicFactory,
    TARGET_CHAIN,
    OFFICIAL_MINT_GAS_LIMIT
  );
}

export async function createAccountClients(
  accountAddress: Address,
  publicClient: PublicClient,
  walletClient?: WalletClient,
  readAs?: Address
) {
  const { GuardController, RuntimeRBAC, SecureOwnable, MetaTransactionSigner } =
    await loadBloxchainSdk();
  return {
    guard: new GuardController(publicClient, walletClient, accountAddress, TARGET_CHAIN, readAs),
    rbac: new RuntimeRBAC(publicClient, walletClient, accountAddress, TARGET_CHAIN, readAs),
    ownable: new SecureOwnable(publicClient, walletClient, accountAddress, TARGET_CHAIN, readAs),
    metaSigner: new MetaTransactionSigner(publicClient, walletClient, accountAddress, TARGET_CHAIN),
  };
}

/**
 * Signs an existing PENDING transaction approval as CHECKER using raw EIP-712 digest
 * (`account.sign({ hash: unsigned.message })` — never `personal_sign` / `signMessage`).
 */
export async function signExistingApprovalAsChecker(params: {
  accountAddress: Address;
  txId: bigint;
  checkerAccount: PrivateKeyAccount;
  rpcUrl?: string;
  ttlSeconds?: bigint;
}) {
  const { TxAction, metaTxDeadlineFor } = await loadBloxchainSdk();
  const publicClient = createBaseSepoliaPublicClient(params.rpcUrl);
  const walletClient = createRoleWalletClient(params.checkerAccount, params.rpcUrl);
  const { guard, metaSigner } = await createAccountClients(
    params.accountAddress,
    publicClient,
    walletClient,
    params.checkerAccount.address
  );

  const deadlineDuration = await metaTxDeadlineFor(publicClient, params.ttlSeconds ?? BigInt(600));
  const metaTxParams = await guard.createMetaTxParams(
    params.accountAddress,
    PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR,
    TxAction.SIGN_META_APPROVE,
    deadlineDuration,
    BigInt(0),
    params.checkerAccount.address
  );

  const unsigned = await metaSigner.createUnsignedMetaTransactionForExisting(
    params.txId,
    metaTxParams
  );

  const signature = await params.checkerAccount.sign({ hash: unsigned.message });
  return metaSigner.createSignedMetaTransactionWithSignature(unsigned, signature);
}

/**
 * Read-only on-chain policy readiness probe using SDK `flowReadiness`.
 */
export async function probeLivePolicyReadiness(
  accountAddress: Address,
  readAs: Address,
  expectedVendors: Address[],
  rpcUrl?: string
) {
  const { flowReadiness, TxAction } = await loadBloxchainSdk();
  const publicClient = createBaseSepoliaPublicClient(rpcUrl);
  const { guard } = await createAccountClients(accountAddress, publicClient, undefined, readAs);

  const [owner, timelockSec, whitelist, readiness] = await Promise.all([
    guard.owner(),
    guard.getTimeLockPeriodSec(),
    guard.getFunctionWhitelistTargets(PAY_INVOICE_SELECTOR, readAs),
    flowReadiness(guard, {
      selector: PAY_INVOICE_SELECTOR,
      targets: expectedVendors,
      roles: [
        { role: CUSTOM_ROLE_HASHES.AGENT, actions: [TxAction.EXECUTE_TIME_DELAY_REQUEST] },
        { role: CUSTOM_ROLE_HASHES.CHECKER, actions: [TxAction.SIGN_META_APPROVE] },
        { role: BUILT_IN_ROLE_HASHES.BROADCASTER_ROLE, actions: [TxAction.EXECUTE_META_APPROVE] },
        { role: BUILT_IN_ROLE_HASHES.OWNER_ROLE, actions: [TxAction.EXECUTE_TIME_DELAY_CANCEL] },
      ],
      accountAddress,
    }),
  ]);

  return {
    owner,
    timelockSec: Number(timelockSec),
    whitelist,
    readiness,
  };
}

export function extractBloxchainRevertName(err: unknown): string {
  const rawHex =
    typeof err === 'object' &&
    err !== null &&
    'data' in err &&
    typeof (err as { data?: unknown }).data === 'string'
      ? (err as { data: string }).data
      : undefined;

  if (rawHex && cachedSdk) {
    try {
      const decoded = cachedSdk.decodeRevertReason(rawHex);
      if (decoded?.name) return decoded.name;
    } catch {
      // fall back to string inspection
    }
  }

  const msg = err instanceof Error ? err.message : String(err);
  const match = msg.match(
    /(TargetNotWhitelisted|NoPermission|ResourceNotFound|InvalidAddress|InvalidNonce|InvalidSignature|DeadlineExpired|HandlerSelectorMismatch|NotSupported|RestrictedOwner|ResourceAlreadyExists)/
  );
  return match ? match[1] : 'ContractReverted';
}
