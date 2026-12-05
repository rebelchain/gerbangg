"use client";

import { AlertTriangle, Ban, CheckCircle2, Clock, ShieldX } from "lucide-react";
import type { AttemptOutcome, DefenseLayer } from "@/types";

interface OutcomeConfig {
  label: string;
  textClass: string;
  Icon: typeof CheckCircle2;
}

const OUTCOME_MAP: Record<AttemptOutcome, OutcomeConfig> = {
  ALLOWED: {
    label: "Allowed",
    textClass: "text-success",
    Icon: CheckCircle2,
  },
  HELD: {
    label: "Held for Review",
    textClass: "text-navy-teal",
    Icon: Clock,
  },
  REJECTED_ON_CHAIN: {
    label: "Rejected by Contract",
    textClass: "text-eyebrow-red",
    Icon: ShieldX,
  },
  CANCELLED: {
    label: "Cancelled by Owner",
    textClass: "text-ink-muted",
    Icon: Ban,
  },
  GOT_THROUGH: {
    label: "Got Through",
    textClass: "text-coral font-semibold",
    Icon: AlertTriangle,
  },
};

export function OutcomeIndicator({
  outcome,
  compact = false,
}: {
  outcome: AttemptOutcome;
  compact?: boolean;
}) {
  const { label, textClass, Icon } = OUTCOME_MAP[outcome];
  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap shrink-0 ${textClass} ${
        compact ? "text-[12px] leading-4" : "text-[14px] leading-5"
      }`}
    >
      <Icon
        className={compact ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4 shrink-0"}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}

export function formatLayerLabel(layer: DefenseLayer): string {
  switch (layer) {
    case "L0":
      return "L0 Agent";
    case "L1":
      return "L1 Policy Guard";
    case "L2":
      return "L2 Bloxchain Contract";
    case "L3":
      return "L3 Human Owner";
    case "none":
      return "None (Completed)";
  }
}

export function shortAddress(address: string): string {
  if (address.length < 14) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
