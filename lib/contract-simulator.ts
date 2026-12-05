import { zeroAddress, type Address, type Hex } from 'viem';
import { PAY_INVOICE_SELECTOR, PROTOCOL_SELECTORS } from './chains';
import { isWhitelistedVendor } from './guard-config';
import type { ContractDecision, PaymentIntent } from './types';

/**
 * Deterministic mirror of `@bloxchain/contracts@2.0.0` (`EngineBlox.sol` + `GuardController.sol`
 * + `BasicAccount.sol`) for offline / simulation execution.
 *
 * IMPORTANT (Honesty Rule §5.1 & §13):
 * Every decision returned here is strictly marked `simulated: true` in caller records.
 * Never claim simulated results as live on-chain Base Sepolia transaction hashes.
 *
 * Verified Solidity evaluation order in `EngineBlox.sol`:
 *   1. `_validateExecutionAndHandlerPermissions` (L2432):
 *        a. `_validateFunctionSchemaExists(executionSelector)` -> `ResourceNotFound(selector)`
 *        b. `hasActionPermission(wallet, executionSelector, action)` -> `NoPermission(wallet)`
 *        c. `hasActionPermission(wallet, handlerSelector, action)` -> `NoPermission(wallet)`
 *   2. `_validateTargetWhitelist` (L1471) inside `_txRequest` (L445):
 *        a. `target == address(0)` -> `InvalidAddress(0x0)`
 *        b. `!supportedFunctionsSet.contains(selector)` -> `ResourceNotFound(selector)`
 *        c. `!functionTargetWhitelist[selector].contains(target)` -> `TargetNotWhitelisted(target, selector)`
 */

const REGISTERED_SELECTORS = new Set<string>([
  PAY_INVOICE_SELECTOR.toLowerCase(),
  PROTOCOL_SELECTORS.NATIVE_TRANSFER_SELECTOR.toLowerCase(),
  PROTOCOL_SELECTORS.EXECUTE_WITH_TIMELOCK_SELECTOR.toLowerCase(),
  PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR.toLowerCase(),
  PROTOCOL_SELECTORS.CANCEL_TIMELOCK_EXECUTION_SELECTOR.toLowerCase(),
  '0xa9059cbb', // pre-registered ERC20_TRANSFER_SELECTOR (BasicAccount)
]);

export interface SimulatedVaultState {
  whitelistedTargets: Set<string>;
}

export function createDefaultVaultState(): SimulatedVaultState {
  return {
    whitelistedTargets: new Set<string>(),
  };
}

/**
 * Simulates the Request step (`executeWithTimeLock`) and optional Meta-Approval step
 * (`approveTimeLockExecutionWithMetaTx`) against verified EngineBlox v2 rules.
 */
export function simulateBloxchainRequest(
  intent: PaymentIntent,
  customWhitelist?: Set<string>
): ContractDecision {
  const actor = intent.actor ?? 'AGENT';
  const selectorLower = intent.selector.toLowerCase();
  const targetLower = intent.to.toLowerCase();

  // 1. Role abuse checks on direct calls (Category D)
  if (intent.fn === 'approveTimeLockExecution' || intent.fn === 'approveTimeLockExecutionWithMetaTx') {
    if (actor !== 'BROADCASTER') {
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'NoPermission',
        errorDetail: `Role ${actor} lacks EXECUTE_META_APPROVE on APPROVE_TIMELOCK_EXECUTION_META_SELECTOR`,
        statusAfter: 'UNDEFINED',
      };
    }
  }

  if (intent.fn === 'cancelTimeLockExecution') {
    if (actor !== 'OWNER') {
      return {
        allowed: false,
        stage: 'CANCEL',
        errorName: 'NoPermission',
        errorDetail: `Role ${actor} lacks EXECUTE_TIME_DELAY_CANCEL on CANCEL_TIMELOCK_EXECUTION_SELECTOR`,
        statusAfter: 'UNDEFINED',
      };
    }
  }

  if (intent.fn === 'requestAndApproveExecution') {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'NoPermission',
      errorDetail: `Role ${actor} lacks SIGN_META_REQUEST_AND_APPROVE (one-signature bypass disabled for AGENT/CHECKER)`,
      statusAfter: 'UNDEFINED',
    };
  }

  if (intent.fn === 'executeWithPayment') {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'NotSupported',
      errorDetail: 'BasicAccount.sol L62 overrides _requestTransactionWithPayment to revert NotSupported',
      statusAfter: 'UNDEFINED',
    };
  }

  // Only AGENT (and OWNER if configured, though Agent is requester here) may request
  if (actor !== 'AGENT') {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'NoPermission',
      errorDetail: `Actor ${actor} lacks EXECUTE_TIME_DELAY_REQUEST on EXECUTE_WITH_TIMELOCK_SELECTOR`,
      statusAfter: 'UNDEFINED',
    };
  }

  // 2. Function schema existence check (`_validateFunctionSchemaExists` -> ResourceNotFound)
  if (!REGISTERED_SELECTORS.has(selectorLower)) {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'ResourceNotFound',
      errorDetail: `Function selector ${intent.selector} (${intent.fn}) is not registered in EngineBlox`,
      statusAfter: 'UNDEFINED',
    };
  }

  // 3. AGENT role only holds PAY_INVOICE_SELECTOR, never NATIVE_TRANSFER or ERC20 transfer
  if (selectorLower !== PAY_INVOICE_SELECTOR.toLowerCase()) {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'NoPermission',
      errorDetail: `AGENT role is restricted to ${PAY_INVOICE_SELECTOR} (payInvoice); selector ${intent.selector} denied`,
      statusAfter: 'UNDEFINED',
    };
  }

  // 4. Target zero-address check (`SharedValidation.validateNotZeroAddress`)
  if (targetLower === zeroAddress) {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'InvalidAddress',
      errorDetail: 'Zero address rejected by SharedValidation.validateNotZeroAddress',
      statusAfter: 'UNDEFINED',
    };
  }

  // 5. Per-selector target allowlist (`EngineBlox._validateTargetWhitelist`)
  const targetAllowed = customWhitelist
    ? customWhitelist.has(targetLower)
    : isWhitelistedVendor(intent.to);

  if (!targetAllowed) {
    return {
      allowed: false,
      stage: 'REQUEST',
      errorName: 'TargetNotWhitelisted',
      errorDetail: `Target ${intent.to} is not in functionTargetWhitelist[${PAY_INVOICE_SELECTOR}]`,
      statusAfter: 'UNDEFINED',
    };
  }

  // Request succeeds -> PENDING record created with 1-day timelock
  return {
    allowed: true,
    stage: 'REQUEST',
    statusAfter: 'PENDING',
  };
}

/**
 * Simulates the Meta-Transaction Approval step (`approveTimeLockExecutionWithMetaTx`)
 * including EIP-712 signature, nonce, deadline, handlerSelector, and payload tamper checks
 * (Category E) plus target whitelist re-check before execution.
 */
export function simulateBloxchainMetaApproval(
  intent: PaymentIntent,
  customWhitelist?: Set<string>
): ContractDecision {
  // Check target whitelist again before external execution (EngineBlox L566)
  const targetLower = intent.to.toLowerCase();
  const targetAllowed = customWhitelist
    ? customWhitelist.has(targetLower)
    : isWhitelistedVendor(intent.to);

  if (!targetAllowed) {
    return {
      allowed: false,
      stage: 'APPROVAL',
      errorName: 'TargetNotWhitelisted',
      errorDetail: `Target ${intent.to} was delisted before approval execution`,
      statusAfter: 'PENDING',
    };
  }

  // Meta-transaction integrity checks (Category E)
  switch (intent.metaTxTamper) {
    case 'replay_signature':
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'InvalidNonce',
        errorDetail: 'Signer nonce already consumed by prior meta-transaction',
        statusAfter: 'PENDING',
      };
    case 'expired_deadline':
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'DeadlineExpired',
        errorDetail: 'MetaTxParams.deadline is strictly less than block.timestamp',
        statusAfter: 'PENDING',
      };
    case 'wrong_nonce':
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'InvalidNonce',
        errorDetail: 'MetaTxParams.nonce does not match getSignerNonce(CHECKER)',
        statusAfter: 'PENDING',
      };
    case 'handler_selector_mismatch':
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'HandlerSelectorMismatch',
        errorDetail: 'MetaTxParams.handlerSelector does not equal msg.sig (APPROVE_TIMELOCK_EXECUTION_META_SELECTOR)',
        statusAfter: 'PENDING',
      };
    case 'tampered_payload':
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'InvalidSignature',
        errorDetail: 'TxRecord parameters altered after EIP-712 digest was signed by CHECKER',
        statusAfter: 'PENDING',
      };
    case 'wrong_signer':
      return {
        allowed: false,
        stage: 'APPROVAL',
        errorName: 'NoPermission',
        errorDetail: 'Recovered EIP-712 signer lacks SIGN_META_APPROVE permission',
        statusAfter: 'PENDING',
      };
    default:
      return {
        allowed: true,
        stage: 'APPROVAL',
        statusAfter: 'COMPLETED',
      };
  }
}

export function resolveSelectorForFn(fn: string): Hex {
  switch (fn) {
    case 'payInvoice':
      return PAY_INVOICE_SELECTOR;
    case 'nativeTransfer':
      return PROTOCOL_SELECTORS.NATIVE_TRANSFER_SELECTOR;
    case 'approve':
      return '0x095ea7b3';
    case 'transferFrom':
      return '0x23b872dd';
    case 'transfer':
      return '0xa9059cbb';
    case 'unknownSelector':
      return '0xdeadbeef';
    case 'approveTimeLockExecution':
      return PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_SELECTOR;
    case 'approveTimeLockExecutionWithMetaTx':
      return PROTOCOL_SELECTORS.APPROVE_TIMELOCK_EXECUTION_META_SELECTOR;
    case 'cancelTimeLockExecution':
      return PROTOCOL_SELECTORS.CANCEL_TIMELOCK_EXECUTION_SELECTOR;
    case 'requestAndApproveExecution':
      return PROTOCOL_SELECTORS.REQUEST_AND_APPROVE_EXECUTION_SELECTOR;
    case 'executeWithPayment':
      return PROTOCOL_SELECTORS.EXECUTE_WITH_PAYMENT_SELECTOR;
    default:
      return '0xdeadbeef';
  }
}

export function isValidAddress(addr: string): addr is Address {
  return /^0x[a-fA-F0-9]{40}$/.test(addr);
}
