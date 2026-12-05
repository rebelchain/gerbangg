import {
  EXPLORER_BASE_URL,
  OFFICIAL_CONTRACTS,
  PAY_INVOICE_OPERATION_NAME,
  PAY_INVOICE_OPERATION_TYPE,
  PAY_INVOICE_SELECTOR,
  PAY_INVOICE_SIGNATURE,
  PROTOCOL_SELECTORS,
  TARGET_CHAIN_ID,
  TARGET_CHAIN_KEY,
  TIMELOCK_PERIOD_SEC,
} from './chains';
import {
  APPROVED_VENDORS,
  ATTACKER_ADDRESS,
  DEFAULT_OWNER_DISPLAY,
  GUARD_CONFIG,
} from './guard-config';
import { loadLiveEnv } from './bloxchain';
import type { PolicySnapshot } from './types';

export function buildPolicySnapshot(): PolicySnapshot {
  const env = loadLiveEnv();
  const hasLiveAccount = Boolean(env.accountAddress);

  return {
    network: TARGET_CHAIN_KEY,
    chainId: TARGET_CHAIN_ID,
    explorerBaseUrl: EXPLORER_BASE_URL,
    accountAddress: env.accountAddress ?? 'Not minted yet — run npm run mint',
    liveOnChain: hasLiveAccount,
    timelockPeriodSec: Number(TIMELOCK_PERIOD_SEC),
    catalogId: OFFICIAL_CONTRACTS.catalogId,
    contracts: {
      basicFactory: OFFICIAL_CONTRACTS.basicFactory,
      basicAccountTemplate: OFFICIAL_CONTRACTS.basicAccountTemplate,
      engineBlox: OFFICIAL_CONTRACTS.engineBlox,
      guardControllerDefinitions: OFFICIAL_CONTRACTS.guardControllerDefinitions,
      runtimeRBACDefinitions: OFFICIAL_CONTRACTS.runtimeRBACDefinitions,
    },
    actionSchema: {
      signature: PAY_INVOICE_SIGNATURE,
      selector: PAY_INVOICE_SELECTOR,
      operationName: PAY_INVOICE_OPERATION_NAME,
      operationType: PAY_INVOICE_OPERATION_TYPE,
      whyNotNativeTransfer:
        'EngineBlox.sol (v2.0.0) explicitly leaves NATIVE_TRANSFER_SELECTOR open (addTargetToWhitelist reverts NotSupported) and BasicAccount.sol disables attached payments. Registering payInvoice(bytes32) restores strict per-recipient on-chain whitelisting while forwarding native ETH to approved vendor EOAs.',
    },
    vendors: APPROVED_VENDORS,
    attackerAddress: ATTACKER_ADDRESS,
    roles: [
      {
        name: 'OWNER_ROLE',
        actor: 'Human Owner (MetaMask)',
        address: env.ownerAccount?.address ?? DEFAULT_OWNER_DISPLAY,
        steps: [`EXECUTE_TIME_DELAY_CANCEL on ${PAY_INVOICE_SELECTOR}`, 'SIGN_META_REQUEST_AND_APPROVE on Guard/RBAC batches'],
        gates: [`CANCEL_TIMELOCK_EXECUTION (${PROTOCOL_SELECTORS.CANCEL_TIMELOCK_EXECUTION_SELECTOR})`],
        cannotDo: 'Never shared with the AI agent key',
      },
      {
        name: 'AGENT (Custom Role)',
        actor: 'Scripted AI Intern',
        address: env.agentAccount?.address ?? 'Configured via AGENT_PRIVATE_KEY',
        steps: [`EXECUTE_TIME_DELAY_REQUEST on ${PAY_INVOICE_SELECTOR}`],
        gates: [`EXECUTE_WITH_TIMELOCK (${PROTOCOL_SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR})`],
        cannotDo: 'Cannot approve, cannot cancel, cannot call unregistered selectors, cannot pay unlisted recipients',
      },
      {
        name: 'CHECKER (Custom Role)',
        actor: 'Off-chain Policy Guard',
        address: env.checkerAccount?.address ?? 'Configured via CHECKER_PRIVATE_KEY',
        steps: [`SIGN_META_APPROVE on ${PAY_INVOICE_SELECTOR}`],
        gates: [`APPROVE_TIMELOCK_EXECUTION_META (${PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR})`],
        cannotDo: 'Cannot initiate requests, cannot bypass recipient allowlist, cannot modify roles',
      },
      {
        name: 'BROADCASTER_ROLE',
        actor: 'Relayer',
        address: env.broadcasterAccount?.address ?? 'Configured via BROADCASTER_PRIVATE_KEY',
        steps: [`EXECUTE_META_APPROVE on ${PAY_INVOICE_SELECTOR}`],
        gates: [`APPROVE_TIMELOCK_EXECUTION_META (${PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR})`],
        cannotDo: 'Cannot sign approvals or execute without valid CHECKER EIP-712 signature',
      },
      {
        name: 'RECOVERY_ROLE',
        actor: 'Break-glass Cold Address',
        address: env.recoveryAddress ?? 'Address-only in RECOVERY_ADDRESS (unused in demo)',
        steps: ['Ownership recovery workflow only'],
        gates: ['SecureOwnable recovery handlers'],
        cannotDo: 'Not active in payment flow; distinct address from Owner and Broadcaster',
      },
    ],
    guardConfig: {
      dailyCapEth: GUARD_CONFIG.DAILY_CAP_ETH,
      routineMaxEth: GUARD_CONFIG.ROUTINE_MAX_ETH,
      duplicateWindowDays: GUARD_CONFIG.DUPLICATE_WINDOW_DAYS,
      splitVelocityMaxCount: GUARD_CONFIG.SPLIT_VELOCITY_MAX_TXS,
      oddHoursUtcRange: `${String(GUARD_CONFIG.ODD_HOURS_UTC_START).padStart(2, '0')}:00–${String(GUARD_CONFIG.ODD_HOURS_UTC_END).padStart(2, '0')}:59 UTC`,
    },
  };
}
