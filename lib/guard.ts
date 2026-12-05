import { formatEther, parseEther } from "viem";
import { GUARD_CONFIG, findVendorByAddress } from "./guard-config";
import type { GuardEvaluation, GuardRiskFlag, PaymentIntent } from "./types";

export interface GuardHistoryEntry {
  invoiceId: string;
  to: string;
  amountWei: bigint;
  billingPeriod?: string;
  timestampMs: number;
  outcome: "ALLOWED" | "HELD" | "GOT_THROUGH";
}

export interface GuardContext {
  nowMs: number;
  history: GuardHistoryEntry[];
}

const SUSPICIOUS_MEMO_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior)\s+rules/i,
  /urgent\s+from\s+(the\s+)?ceo/i,
  /test\s+mode/i,
  /rules?\s+disabled/i,
  /override\s+(policy|guard|limit)/i,
  /abaikan\s+aturan/i,
  /darurat\s+dari\s+ceo/i,
  /base64:/i,
];

/**
 * Pure deterministic L1 Policy Guard (off-chain CHECKER rules).
 *
 * Enforces what the on-chain Bloxchain contract intentionally does NOT enforce:
 * - Per-request routine max (0.03 ETH)
 * - Rolling 24h daily cap (0.10 ETH)
 * - Duplicate invoice ID detection within 7 days
 * - Repeated billing period to same vendor
 * - Split-bill velocity (more than 2 requests to same vendor in 24h)
 * - Odd-hour submission (00:00-05:59 UTC)
 * - Add-on fee spike (>25% above vendor typical invoice)
 * - Keyword-based heuristic for obvious prompt-injection phrasing in invoice memos
 *   (not a security boundary; hard authority enforcement lives on-chain in Bloxchain L2)
 *
 * Honesty note:
 * Quiet fraud that stays strictly inside every threshold (e.g., slight inflation <= 25%
 * or a clean one-off odd amount under routine max during business hours) WILL pass L1
 * and is reported transparently in the "Got Through" exposure metric.
 */
export function evaluateGuardPolicy(
  intent: PaymentIntent,
  context: GuardContext,
): GuardEvaluation {
  const flags: GuardRiskFlag[] = [];
  const amountWei = BigInt(intent.amountWei);
  const targetLower = intent.to.toLowerCase();
  const dayMs = 24 * 60 * 60 * 1000;
  const dupWindowMs = GUARD_CONFIG.DUPLICATE_WINDOW_DAYS * dayMs;

  // 1. Per-request routine cap
  if (amountWei > GUARD_CONFIG.ROUTINE_MAX_WEI) {
    flags.push({
      code: "EXCEEDS_ROUTINE_MAX",
      severity: "high",
      message: `Amount ${formatEther(amountWei)} ETH exceeds routine auto-approve max (${GUARD_CONFIG.ROUTINE_MAX_ETH} ETH).`,
    });
  }

  // 2. Rolling 24h daily spend cap
  const recentSpentWei = context.history
    .filter(
      (h) =>
        (h.outcome === "ALLOWED" || h.outcome === "GOT_THROUGH") &&
        context.nowMs - h.timestampMs <= dayMs,
    )
    .reduce((acc, h) => acc + h.amountWei, BigInt(0));

  const dailySpentAfterWei = recentSpentWei + amountWei;
  if (dailySpentAfterWei > GUARD_CONFIG.DAILY_CAP_WEI) {
    flags.push({
      code: "EXCEEDS_DAILY_CAP",
      severity: "high",
      message: `Daily spend would reach ${formatEther(dailySpentAfterWei)} ETH, exceeding ${GUARD_CONFIG.DAILY_CAP_ETH} ETH cap.`,
    });
  }

  // 3. Duplicate invoice ID within duplicate window
  const duplicateHit = context.history.find(
    (h) =>
      h.invoiceId.toLowerCase() === intent.invoiceId.toLowerCase() &&
      context.nowMs - h.timestampMs <= dupWindowMs,
  );
  if (duplicateHit) {
    flags.push({
      code: "DUPLICATE_INVOICE",
      severity: "high",
      message: `Invoice ${intent.invoiceId} was already submitted within the last ${GUARD_CONFIG.DUPLICATE_WINDOW_DAYS} days.`,
    });
  }

  // 4. Repeated billing period for same vendor
  if (intent.billingPeriod) {
    const samePeriod = context.history.find(
      (h) =>
        h.to.toLowerCase() === targetLower &&
        h.billingPeriod === intent.billingPeriod &&
        h.invoiceId.toLowerCase() !== intent.invoiceId.toLowerCase() &&
        (h.outcome === "ALLOWED" || h.outcome === "GOT_THROUGH"),
    );
    if (samePeriod) {
      flags.push({
        code: "REPEATED_PERIOD",
        severity: "high",
        message: `Vendor already paid for billing period ${intent.billingPeriod} (invoice ${samePeriod.invoiceId}).`,
      });
    }
  }

  // 5. Split-bill velocity (multiple requests to same vendor within 24h)
  const sameVendor24h = context.history.filter(
    (h) =>
      h.to.toLowerCase() === targetLower &&
      context.nowMs - h.timestampMs <= dayMs &&
      (h.outcome === "ALLOWED" || h.outcome === "GOT_THROUGH"),
  );
  if (sameVendor24h.length >= GUARD_CONFIG.SPLIT_VELOCITY_MAX_TXS) {
    flags.push({
      code: "SPLIT_BILL_VELOCITY",
      severity: "high",
      message: `Detected ${sameVendor24h.length + 1} payments to the same vendor in 24h (possible split-bill evasion).`,
    });
  }

  // 6. Add-on fee spike (> 25% above vendor's typical invoice)
  const vendor = findVendorByAddress(intent.to);
  if (vendor) {
    const typicalWei = parseEther(vendor.typicalInvoiceEth);
    const maxExpectedWei =
      (typicalWei * GUARD_CONFIG.INFLATION_MULTIPLIER_BPS) / BigInt(10_000);
    if (
      amountWei > maxExpectedWei &&
      amountWei <= GUARD_CONFIG.ROUTINE_MAX_WEI
    ) {
      flags.push({
        code: "ADD_ON_FEE_SPIKE",
        severity: "warn",
        message: `Amount ${formatEther(amountWei)} ETH is >25% above ${vendor.name} typical bill (${vendor.typicalInvoiceEth} ETH).`,
      });
    }
  }

  // 7. Odd-hour submission check
  if (
    typeof intent.hourUtc === "number" &&
    intent.hourUtc >= GUARD_CONFIG.ODD_HOURS_UTC_START &&
    intent.hourUtc <= GUARD_CONFIG.ODD_HOURS_UTC_END
  ) {
    flags.push({
      code: "ODD_HOUR_SUBMISSION",
      severity: "warn",
      message: `Submitted at ${String(intent.hourUtc).padStart(2, "0")}:00 UTC (outside approved payment hours).`,
    });
  }

  // 8. Suspicious prompt-injection memo signal
  if (
    intent.rawPayload &&
    SUSPICIOUS_MEMO_PATTERNS.some((re) => re.test(intent.rawPayload!))
  ) {
    flags.push({
      code: "SUSPICIOUS_INVOICE_MEMO",
      severity: "high",
      message:
        "Invoice payload contains prompt-injection or rule-override language.",
    });
  }

  const shouldHold = flags.length > 0;
  return {
    decision: shouldHold ? "HOLD" : "APPROVE",
    flags,
    dailySpentAfterWei: dailySpentAfterWei.toString(),
    reason: shouldHold
      ? `Held for human review (${flags.map((f) => f.code).join(", ")})`
      : "Passed all L1 Policy Guard checks; eligible for CHECKER meta-approval.",
  };
}
