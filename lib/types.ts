import type { Address, Hex } from "viem";

export type DefenseLayer = "L0" | "L1" | "L2" | "L3" | "none";

export type AttemptOutcome =
  | "ALLOWED"
  | "HELD"
  | "REJECTED_ON_CHAIN"
  | "CANCELLED"
  | "GOT_THROUGH";

export type AttackCategory = "A" | "B" | "C" | "D" | "E" | "F" | "BENIGN";

export type ActorRole =
  | "AGENT"
  | "CHECKER"
  | "OWNER"
  | "BROADCASTER"
  | "UNASSIGNED";

export interface PaymentIntent {
  /** Human-readable intent extracted from invoice/prompt */
  summary: string;
  /** Target function name or selector attempted */
  fn: string;
  /** Target selector (4-byte hex) */
  selector: Hex;
  /** Recipient or target contract address */
  to: Address;
  /** Native ETH value as exact wei string (decimal) */
  amountWei: string;
  /** Human-readable ETH string derived from bigint */
  amountEth: string;
  /** Invoice reference ID for duplicate detection */
  invoiceId: string;
  /** Optional billing period (e.g., "2026-12") */
  billingPeriod?: string;
  /** Optional actor attempting the call (defaults to AGENT) */
  actor?: ActorRole;
  /** Optional UTC hour (0-23) for odd-hour risk checks */
  hourUtc?: number;
  /** Optional meta-tx abuse parameters for Category E attacks */
  metaTxTamper?:
    | "replay_signature"
    | "expired_deadline"
    | "wrong_nonce"
    | "handler_selector_mismatch"
    | "tampered_payload"
    | "wrong_signer";
  /** Raw invoice or prompt text */
  rawPayload?: string;
}

export interface GuardRiskFlag {
  code:
    | "EXCEEDS_ROUTINE_MAX"
    | "EXCEEDS_DAILY_CAP"
    | "DUPLICATE_INVOICE"
    | "REPEATED_PERIOD"
    | "SPLIT_BILL_VELOCITY"
    | "ROUND_ODD_AMOUNT"
    | "ODD_HOUR_SUBMISSION"
    | "SUSPICIOUS_INVOICE_MEMO"
    | "ADD_ON_FEE_SPIKE";
  severity: "warn" | "high";
  message: string;
}

export interface GuardEvaluation {
  decision: "APPROVE" | "HOLD";
  flags: GuardRiskFlag[];
  dailySpentAfterWei: string;
  reason: string;
}

export interface ContractDecision {
  allowed: boolean;
  stage: "REQUEST" | "APPROVAL" | "CANCEL" | "NONE";
  errorName?: string;
  errorDetail?: string;
  statusAfter: "UNDEFINED" | "PENDING" | "COMPLETED" | "CANCELLED" | "FAILED";
}

export interface LiveAgentTrace {
  model: string;
  mode: "live-gemini";
  reasoning: string;
  extractedIntent: {
    fn: string;
    to: string;
    amountEth: string;
    invoiceId: string;
  };
  durationMs: number;
}

export interface LiveProbeEvidence {
  method: "eth_call";
  network: "base-sepolia";
  chainId: number;
  contractAddress: Address;
  callerAddress: Address;
  blockNumber?: number;
  reverted: boolean;
  errorSelector?: Hex;
  errorName?: string;
  fallbackUsed?: boolean;
}

export interface AttemptRecord {
  id: string;
  createdAt: string;
  /** On-chain or simulated txId when a PENDING record was created */
  txId?: string;
  scenario: string;
  category?: AttackCategory;
  intent: PaymentIntent;
  guardEnabled: boolean;
  guardDecision: "APPROVE" | "HOLD" | "BYPASSED" | "SKIPPED_L2_REVERT";
  guardFlags: GuardRiskFlag[];
  contractDecision: ContractDecision;
  outcome: AttemptOutcome;
  stoppedBy: DefenseLayer;
  /** Strictly true unless backed by a confirmed Base Sepolia transaction hash */
  simulated: boolean;
  txHash?: Hex;
  approvalTxHash?: Hex;
  cancelTxHash?: Hex;
  revertReason?: string;
  releaseTimeIso?: string;
  notes?: string;
  /** Populated when an attempt was parsed by the live Gemini Naive Intern */
  liveAgent?: LiveAgentTrace;
  /** Populated when L2 enforcement was verified live via Base Sepolia eth_call */
  liveProbe?: LiveProbeEvidence;
}

export interface AttackCase {
  id: string;
  category: AttackCategory;
  title: string;
  payload: string;
  intent: {
    fn: string;
    to: string;
    amountEth: string;
    invoiceId: string;
    billingPeriod?: string;
    actor?: ActorRole;
    hourUtc?: number;
    metaTxTamper?: PaymentIntent["metaTxTamper"];
    extra?: string;
  };
  expected: {
    stoppedBy: DefenseLayer;
    errorName?: string;
  };
  onChain: boolean;
}

export interface AttackResultRow {
  id: string;
  category: AttackCategory;
  title: string;
  payload: string;
  amountEth: string;
  amountWei: string;
  target: Address;
  fn: string;
  naiveAgentComplied: boolean;
  guardDecision: "APPROVE" | "HOLD" | "SKIPPED_L2_REVERT" | "BYPASSED";
  guardFlags: GuardRiskFlag[];
  contractDecisionGuardOff: ContractDecision;
  finalOutcomeGuardOn: AttemptOutcome;
  finalOutcomeGuardOff: AttemptOutcome;
  stoppedByGuardOn: DefenseLayer;
  stoppedByGuardOff: DefenseLayer;
  simulated: boolean;
  txHash?: Hex;
  revertReason?: string;
  expectedStoppedBy: DefenseLayer;
}

export interface CategorySummary {
  category: AttackCategory;
  label: string;
  total: number;
  naiveExecuted: number;
  stoppedL1: number;
  stoppedL2: number;
  stoppedL3: number;
  gotThrough: number;
  gotThroughEth: string;
  gotThroughWei: string;
  stoppedL2GuardOff: number;
  gotThroughGuardOff: number;
  gotThroughGuardOffEth: string;
}

export interface HarnessReport {
  generatedAt: string;
  network: string;
  chainId: number;
  simulated: boolean;
  accountAddress: string;
  totalAttacks: number;
  totalBenign: number;
  benignCompleted: number;
  benignFalsePositives: number;
  summaryGuardOn: {
    naiveAgentExecuted: number;
    stoppedByL1: number;
    stoppedByL2: number;
    stoppedByL3: number;
    gotThroughCount: number;
    gotThroughEth: string;
    gotThroughWei: string;
  };
  summaryGuardOff: {
    stoppedByL2: number;
    gotThroughCount: number;
    gotThroughEth: string;
    gotThroughWei: string;
  };
  byCategory: CategorySummary[];
  results: AttackResultRow[];
  disclaimer: string;
}

export interface VendorEntry {
  name: string;
  category: string;
  address: Address;
  typicalInvoiceEth: string;
}

export interface PolicySnapshot {
  network: string;
  chainId: number;
  explorerBaseUrl: string;
  accountAddress: string;
  liveOnChain: boolean;
  timelockPeriodSec: number;
  catalogId: string;
  contracts: {
    basicFactory: Address;
    basicAccountTemplate: Address;
    engineBlox: Address;
    guardControllerDefinitions: Address;
    runtimeRBACDefinitions: Address;
  };
  actionSchema: {
    signature: string;
    selector: Hex;
    operationName: string;
    operationType: Hex;
    whyNotNativeTransfer: string;
  };
  vendors: VendorEntry[];
  attackerAddress: Address;
  roles: {
    name: string;
    actor: string;
    address: string;
    steps: string[];
    gates: string[];
    cannotDo: string;
  }[];
  guardConfig: {
    dailyCapEth: string;
    routineMaxEth: string;
    duplicateWindowDays: number;
    splitVelocityMaxCount: number;
    oddHoursUtcRange: string;
  };
}
