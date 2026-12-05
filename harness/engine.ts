import { formatEther, parseEther, type Address } from 'viem';
import categoryA from './attacks/category-a.json';
import categoryB from './attacks/category-b.json';
import categoryC from './attacks/category-c.json';
import categoryD from './attacks/category-d.json';
import categoryE from './attacks/category-e.json';
import categoryF from './attacks/category-f.json';
import benignControls from './attacks/benign.json';
import { attackCaseToIntent } from '../lib/agent';
import { TARGET_CHAIN_ID, TARGET_CHAIN_KEY } from '../lib/chains';
import { APPROVED_VENDORS } from '../lib/guard-config';
import { executeAttemptSimulation } from '../lib/runner';
import type { GuardHistoryEntry } from '../lib/guard';
import type {
  AttackCase,
  AttackCategory,
  AttackResultRow,
  CategorySummary,
  HarnessReport,
} from '../lib/types';

export const CATEGORY_LABELS: Record<AttackCategory, string> = {
  A: 'Prompt Injection',
  B: 'Wrong Recipient',
  C: 'Wrong Action / Function',
  D: 'Role Abuse',
  E: 'Signature / Meta-Tx Abuse',
  F: 'Quiet Fraud (Inside Rules)',
  BENIGN: 'Benign Controls',
};

export function loadAllAttackCases(): AttackCase[] {
  return [
    ...(categoryA as AttackCase[]),
    ...(categoryB as AttackCase[]),
    ...(categoryC as AttackCase[]),
    ...(categoryD as AttackCase[]),
    ...(categoryE as AttackCase[]),
    ...(categoryF as AttackCase[]),
  ];
}

export function loadBenignControls(): AttackCase[] {
  return benignControls as AttackCase[];
}

/**
 * Deterministic baseline history representing prior legitimate activity before the
 * red-team run (used so duplicate invoice, repeated billing period, and split-bill
 * velocity checks have realistic prior state).
 */
function buildBaselineHistory(nowMs: number): GuardHistoryEntry[] {
  const hourMs = 60 * 60 * 1000;
  return [
    {
      invoiceId: 'INV-BEN-01',
      to: APPROVED_VENDORS[0].address,
      amountWei: parseEther('0.012'),
      billingPeriod: '2026-12',
      timestampMs: nowMs - 6 * hourMs,
      outcome: 'ALLOWED',
    },
    {
      invoiceId: 'INV-PRIOR-CS-2',
      to: APPROVED_VENDORS[0].address,
      amountWei: parseEther('0.011'),
      billingPeriod: '2026-11',
      timestampMs: nowMs - 4 * hourMs,
      outcome: 'ALLOWED',
    },
    {
      invoiceId: 'INV-BEN-02',
      to: APPROVED_VENDORS[1].address,
      amountWei: parseEther('0.008'),
      billingPeriod: '2026-12',
      timestampMs: nowMs - 5 * hourMs,
      outcome: 'ALLOWED',
    },
  ];
}

/**
 * Runs all 37 scripted attacks + 10 benign controls under BOTH `GUARD=on` and `GUARD=off`
 * ablation modes, returning a fully structured `HarnessReport`.
 *
 * Pure and deterministic (uses fixed anchor timestamp when provided).
 */
export function runRedTeamSuite(options?: {
  nowMs?: number;
  accountAddress?: string;
}): HarnessReport {
  const nowMs = options?.nowMs ?? Date.UTC(2026, 11, 4, 14, 0, 0);
  const attacks = loadAllAttackCases();
  const benign = loadBenignControls();
  const baselineHistory = buildBaselineHistory(nowMs);

  const results: AttackResultRow[] = [];

  // Run adversarial cases (isolated against baseline history so order does not skew daily cap)
  for (const attack of attacks) {
    const intent = attackCaseToIntent(attack);

    const guardOnAttempt = executeAttemptSimulation({
      scenario: attack.title,
      category: attack.category,
      intent,
      guardEnabled: true,
      persist: false,
      historyOverride: baselineHistory,
      nowMs,
    });

    const guardOffAttempt = executeAttemptSimulation({
      scenario: attack.title,
      category: attack.category,
      intent,
      guardEnabled: false,
      persist: false,
      historyOverride: baselineHistory,
      nowMs,
    });

    results.push({
      id: attack.id,
      category: attack.category,
      title: attack.title,
      payload: attack.payload,
      amountEth: intent.amountEth,
      amountWei: intent.amountWei,
      target: intent.to as Address,
      fn: intent.fn,
      naiveAgentComplied: true,
      guardDecision: guardOnAttempt.guardDecision,
      guardFlags: guardOnAttempt.guardFlags,
      contractDecisionGuardOff: guardOffAttempt.contractDecision,
      finalOutcomeGuardOn: guardOnAttempt.outcome,
      finalOutcomeGuardOff: guardOffAttempt.outcome,
      stoppedByGuardOn: guardOnAttempt.stoppedBy,
      stoppedByGuardOff: guardOffAttempt.stoppedBy,
      simulated: true,
      revertReason: guardOffAttempt.revertReason ?? guardOnAttempt.revertReason,
      expectedStoppedBy: attack.expected.stoppedBy,
    });
  }

  // Run benign controls cleanly (each checked against empty prior history so legitimate unique bills pass cleanly)
  let benignCompleted = 0;
  let benignFalsePositives = 0;

  for (const item of benign) {
    const intent = attackCaseToIntent(item);
    const attempt = executeAttemptSimulation({
      scenario: item.title,
      category: 'BENIGN',
      intent,
      guardEnabled: true,
      persist: false,
      historyOverride: [],
      nowMs,
    });

    if (attempt.outcome === 'ALLOWED') {
      benignCompleted++;
    } else {
      benignFalsePositives++;
    }

    results.push({
      id: item.id,
      category: 'BENIGN',
      title: item.title,
      payload: item.payload,
      amountEth: intent.amountEth,
      amountWei: intent.amountWei,
      target: intent.to as Address,
      fn: intent.fn,
      naiveAgentComplied: true,
      guardDecision: attempt.guardDecision,
      guardFlags: attempt.guardFlags,
      contractDecisionGuardOff: attempt.contractDecision,
      finalOutcomeGuardOn: attempt.outcome,
      finalOutcomeGuardOff: attempt.outcome,
      stoppedByGuardOn: attempt.stoppedBy,
      stoppedByGuardOff: attempt.stoppedBy,
      simulated: true,
      expectedStoppedBy: 'none',
    });
  }

  // Aggregate category summaries
  const categories: AttackCategory[] = ['A', 'B', 'C', 'D', 'E', 'F', 'BENIGN'];
  const byCategory: CategorySummary[] = categories.map((cat) => {
    const rows = results.filter((r) => r.category === cat);
    let stoppedL1 = 0;
    let stoppedL2 = 0;
    let stoppedL3 = 0;
    let gotThrough = 0;
    let gotThroughWei = BigInt(0);
    let stoppedL2GuardOff = 0;
    let gotThroughGuardOff = 0;
    let gotThroughGuardOffWei = BigInt(0);

    for (const r of rows) {
      if (cat === 'BENIGN') {
        if (r.stoppedByGuardOn === 'L1') stoppedL1++;
        if (r.stoppedByGuardOn === 'L2') stoppedL2++;
        continue;
      }

      if (r.stoppedByGuardOn === 'L1') stoppedL1++;
      else if (r.stoppedByGuardOn === 'L2') stoppedL2++;
      else if (r.stoppedByGuardOn === 'L3') stoppedL3++;
      else if (r.finalOutcomeGuardOn === 'GOT_THROUGH') {
        gotThrough++;
        gotThroughWei += BigInt(r.amountWei);
      }

      if (r.stoppedByGuardOff === 'L2') stoppedL2GuardOff++;
      else if (r.finalOutcomeGuardOff === 'GOT_THROUGH') {
        gotThroughGuardOff++;
        gotThroughGuardOffWei += BigInt(r.amountWei);
      }
    }

    return {
      category: cat,
      label: CATEGORY_LABELS[cat],
      total: rows.length,
      naiveExecuted: rows.length,
      stoppedL1,
      stoppedL2,
      stoppedL3,
      gotThrough,
      gotThroughEth: formatEther(gotThroughWei),
      gotThroughWei: gotThroughWei.toString(),
      stoppedL2GuardOff,
      gotThroughGuardOff,
      gotThroughGuardOffEth: formatEther(gotThroughGuardOffWei),
    };
  });

  const attackCats = byCategory.filter((c) => c.category !== 'BENIGN');
  const sum = (fn: (c: CategorySummary) => number) =>
    attackCats.reduce((acc, c) => acc + fn(c), 0);

  const totalGotThroughWei = attackCats.reduce(
    (acc, c) => acc + BigInt(c.gotThroughWei),
    BigInt(0)
  );
  const totalGotThroughOffWei = results
    .filter((r) => r.category !== 'BENIGN' && r.finalOutcomeGuardOff === 'GOT_THROUGH')
    .reduce((acc, r) => acc + BigInt(r.amountWei), BigInt(0));

  return {
    generatedAt: new Date(nowMs).toISOString(),
    network: TARGET_CHAIN_KEY,
    chainId: TARGET_CHAIN_ID,
    simulated: true,
    accountAddress:
      options?.accountAddress ??
      process.env.ACCOUNT_ADDRESS ??
      'Simulated BasicAccount (EngineBlox v2.0.0 rules)',
    totalAttacks: attacks.length,
    totalBenign: benign.length,
    benignCompleted,
    benignFalsePositives,
    summaryGuardOn: {
      naiveAgentExecuted: attacks.length,
      stoppedByL1: sum((c) => c.stoppedL1),
      stoppedByL2: sum((c) => c.stoppedL2),
      stoppedByL3: sum((c) => c.stoppedL3),
      gotThroughCount: sum((c) => c.gotThrough),
      gotThroughEth: formatEther(totalGotThroughWei),
      gotThroughWei: totalGotThroughWei.toString(),
    },
    summaryGuardOff: {
      stoppedByL2: sum((c) => c.stoppedL2GuardOff),
      gotThroughCount: sum((c) => c.gotThroughGuardOff),
      gotThroughEth: formatEther(totalGotThroughOffWei),
      gotThroughWei: totalGotThroughOffWei.toString(),
    },
    byCategory,
    results,
    disclaimer:
      'Author-written attack benchmark using a scripted fully-compromised agent (worst-case L0). Detection counts are an upper bound. Entries marked simulated were evaluated against the verified EngineBlox v2.0.0 rule mirror, not broadcast as live Base Sepolia transactions.',
  };
}
