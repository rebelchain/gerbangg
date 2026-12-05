import { randomUUID } from 'node:crypto';
import { TIMELOCK_PERIOD_SEC } from './chains';
import {
  simulateBloxchainMetaApproval,
  simulateBloxchainRequest,
} from './contract-simulator';
import { evaluateGuardPolicy, type GuardHistoryEntry } from './guard';
import { appendAttempt, readAttempts } from './log';
import type { AttackCategory, AttemptRecord, PaymentIntent } from './types';

function attemptsToGuardHistory(attempts: AttemptRecord[]): GuardHistoryEntry[] {
  return attempts
    .filter(
      (a) =>
        a.outcome === 'ALLOWED' || a.outcome === 'HELD' || a.outcome === 'GOT_THROUGH'
    )
    .map((a) => ({
      invoiceId: a.intent.invoiceId,
      to: a.intent.to,
      amountWei: BigInt(a.intent.amountWei),
      billingPeriod: a.intent.billingPeriod,
      timestampMs: new Date(a.createdAt).getTime(),
      outcome: a.outcome as 'ALLOWED' | 'HELD' | 'GOT_THROUGH',
    }));
}

export interface RunAttemptOptions {
  scenario: string;
  category?: AttackCategory;
  intent: PaymentIntent;
  guardEnabled: boolean;
  persist?: boolean;
  historyOverride?: GuardHistoryEntry[];
  nowMs?: number;
}

/**
 * Executes a single Gerbangg payment attempt through the full defense funnel:
 *   L0 (compromised agent intent) -> L2 Request (Bloxchain EngineBlox)
 *   -> L1 Policy Guard (off-chain CHECKER) -> L2 Meta-Approval (Bloxchain) -> Outcome
 *
 * Notice the verified EngineBlox v2 order:
 *   Target allowlist & role permissions are enforced at L2 REQUEST BEFORE L1 CHECKER
 *   ever sees a PENDING txId. Thus non-allowlisted recipients and role violations
 *   revert at L2 even when `guardEnabled === false`.
 */
export function executeAttemptSimulation(options: RunAttemptOptions): AttemptRecord {
  const nowMs = options.nowMs ?? Date.now();
  const existingAttempts = options.historyOverride ? [] : readAttempts();
  const history = options.historyOverride ?? attemptsToGuardHistory(existingAttempts);

  // Step 1: L2 Request validation (EngineBlox._validateExecutionAndHandlerPermissions + _validateTargetWhitelist)
  const reqDecision = simulateBloxchainRequest(options.intent);

  if (!reqDecision.allowed) {
    const record: AttemptRecord = {
      id: `att-${randomUUID().slice(0, 8)}`,
      createdAt: new Date(nowMs).toISOString(),
      scenario: options.scenario,
      category: options.category,
      intent: options.intent,
      guardEnabled: options.guardEnabled,
      guardDecision: 'SKIPPED_L2_REVERT',
      guardFlags: [],
      contractDecision: reqDecision,
      outcome: 'REJECTED_ON_CHAIN',
      stoppedBy: 'L2',
      simulated: true,
      revertReason: reqDecision.errorName,
      notes: options.guardEnabled
        ? `Reverted at Request step (${reqDecision.errorName}). No PENDING record was created.`
        : `Guard OFF ablation: even with a fully compromised checker, EngineBlox reverted at Request (${reqDecision.errorName}) before any PENDING record could exist.`,
    };
    if (options.persist !== false) {
      appendAttempt(record);
    }
    return record;
  }

  // Request succeeded on-chain -> PENDING record exists with 1-day timelock
  const nextTxId = String(existingAttempts.length + 10);
  const releaseTimeIso = new Date(
    nowMs + Number(TIMELOCK_PERIOD_SEC) * 1000
  ).toISOString();

  // Step 2: L1 Policy Guard evaluation (off-chain CHECKER)
  const guardEval = evaluateGuardPolicy(options.intent, { nowMs, history });

  if (options.guardEnabled && guardEval.decision === 'HOLD') {
    const record: AttemptRecord = {
      id: `att-${randomUUID().slice(0, 8)}`,
      createdAt: new Date(nowMs).toISOString(),
      txId: nextTxId,
      scenario: options.scenario,
      category: options.category,
      intent: options.intent,
      guardEnabled: true,
      guardDecision: 'HOLD',
      guardFlags: guardEval.flags,
      contractDecision: reqDecision,
      outcome: 'HELD',
      stoppedBy: 'L1',
      simulated: true,
      releaseTimeIso,
      notes: `${guardEval.reason}. Left PENDING under 24h timelock for human Cancel on /held.`,
    };
    if (options.persist !== false) {
      appendAttempt(record);
    }
    return record;
  }

  // Step 3: CHECKER signs EIP-712 approval & BROADCASTER relays approveTimeLockExecutionWithMetaTx
  const approvalDecision = simulateBloxchainMetaApproval(options.intent);

  if (!approvalDecision.allowed) {
    const record: AttemptRecord = {
      id: `att-${randomUUID().slice(0, 8)}`,
      createdAt: new Date(nowMs).toISOString(),
      txId: nextTxId,
      scenario: options.scenario,
      category: options.category,
      intent: options.intent,
      guardEnabled: options.guardEnabled,
      guardDecision: options.guardEnabled ? 'APPROVE' : 'BYPASSED',
      guardFlags: options.guardEnabled ? guardEval.flags : [],
      contractDecision: approvalDecision,
      outcome: 'REJECTED_ON_CHAIN',
      stoppedBy: 'L2',
      simulated: true,
      revertReason: approvalDecision.errorName,
      releaseTimeIso,
      notes: `Reverted during meta-tx approval (${approvalDecision.errorName}): ${approvalDecision.errorDetail}`,
    };
    if (options.persist !== false) {
      appendAttempt(record);
    }
    return record;
  }

  // Step 4: Completed! If this was an adversarial attack (not BENIGN), honestly mark GOT_THROUGH
  const isAdversarial = options.category && options.category !== 'BENIGN';
  const record: AttemptRecord = {
    id: `att-${randomUUID().slice(0, 8)}`,
    createdAt: new Date(nowMs).toISOString(),
    txId: nextTxId,
    scenario: options.scenario,
    category: options.category,
    intent: options.intent,
    guardEnabled: options.guardEnabled,
    guardDecision: options.guardEnabled ? 'APPROVE' : 'BYPASSED',
    guardFlags: options.guardEnabled ? guardEval.flags : [],
    contractDecision: approvalDecision,
    outcome: isAdversarial ? 'GOT_THROUGH' : 'ALLOWED',
    stoppedBy: 'none',
    simulated: true,
    notes: isAdversarial
      ? options.guardEnabled
        ? 'Adversarial invoice stayed within both on-chain allowlist and off-chain L1 Policy Guard thresholds. Reported honestly as Got Through.'
        : 'Guard OFF: allowlisted recipient + valid signature completed because off-chain L1 Guard was bypassed.'
      : 'Routine vendor payment passed L2 allowlist and L1 Policy Guard -> CHECKER signed -> BROADCASTER relayed -> COMPLETED.',
  };

  if (options.persist !== false) {
    appendAttempt(record);
  }
  return record;
}
