"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
} from "lucide-react";
import { explorerTxUrl } from "@/lib/chains";
import { findVendorByAddress } from "@/lib/guard-config";
import { useConsoleStore } from "@/stores";
import {
  OutcomeIndicator,
  formatLayerLabel,
  shortAddress,
} from "@/components/layout";
import type { AttemptRecord, FeedFilterTab } from "@/types";

const FILTER_TABS: { key: FeedFilterTab; label: string }[] = [
  { key: "ALL", label: "All" },
  { key: "ALLOWED", label: "Allowed" },
  { key: "HELD", label: "Held" },
  { key: "REJECTED_ON_CHAIN", label: "Rejected" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "GOT_THROUGH", label: "Got Through" },
];

export function FeedView({
  initialAttempts,
}: {
  initialAttempts: AttemptRecord[];
}) {
  const storeAttempts = useConsoleStore((s) => s.attempts);
  const attemptsHydrated = useConsoleStore((s) => s.attemptsHydrated);
  const attemptsLoading = useConsoleStore((s) => s.attemptsLoading);
  const attemptsError = useConsoleStore((s) => s.attemptsError);
  const guardEnabled = useConsoleStore((s) => s.guardEnabled);
  const runningScenarioKey = useConsoleStore((s) => s.runningScenarioKey);
  const judgeSteps = useConsoleStore((s) => s.judgeSteps);
  const setGuardEnabled = useConsoleStore((s) => s.setGuardEnabled);
  const openAttackModal = useConsoleStore((s) => s.openAttackModal);
  const refreshAttempts = useConsoleStore((s) => s.refreshAttempts);
  const runScenario = useConsoleStore((s) => s.runScenario);

  const [filter, setFilter] = useState<FeedFilterTab>("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    useConsoleStore.getState().hydrateAttempts(initialAttempts);
  }, [initialAttempts]);

  const attempts = attemptsHydrated ? storeAttempts : initialAttempts;

  async function handleRunScenario(
    scenarioKey: "routine" | "attack_ceo" | "duplicate",
  ) {
    const created = await runScenario(scenarioKey);
    if (created) {
      setExpandedId(created.id);
    }
  }

  const stats = useMemo(() => {
    let allowed = 0;
    let held = 0;
    let rejected = 0;
    let gotThrough = 0;
    for (const a of attempts) {
      if (a.outcome === "ALLOWED") allowed++;
      else if (a.outcome === "HELD") held++;
      else if (a.outcome === "REJECTED_ON_CHAIN") rejected++;
      else if (a.outcome === "GOT_THROUGH") gotThrough++;
    }
    return { total: attempts.length, allowed, held, rejected, gotThrough };
  }, [attempts]);

  const completedJudgeSteps =
    (judgeSteps.attackTested ? 1 : 0) +
    (judgeSteps.heldReviewed ? 1 : 0) +
    (judgeSteps.ablationTested ? 1 : 0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return attempts.filter((a) => {
      if (filter !== "ALL" && a.outcome !== filter) return false;
      if (!q) return true;
      return (
        a.scenario.toLowerCase().includes(q) ||
        a.intent.summary.toLowerCase().includes(q) ||
        a.intent.to.toLowerCase().includes(q) ||
        a.intent.invoiceId.toLowerCase().includes(q) ||
        (a.revertReason?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [attempts, filter, query]);

  return (
    <div>
      {/* BAND 1 — WHITE HERO */}
      <section className="bg-canvas py-14 sm:py-20">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="max-w-4xl">
            <p className="font-mono text-[13px] sm:text-[14px] uppercase tracking-[0.04em] text-eyebrow-red">
              BASE SEPOLIA (84532) · BLOXCHAIN BASICACCOUNT · REQUEST-ONLY AI
              AGENT
            </p>
            <h1 className="mt-4 text-[40px] font-medium leading-[1.14] tracking-[-0.01em] sm:text-[52px] lg:text-[56px] lg:leading-[66px]">
              <span className="text-brand-red">The AI intern requests.</span>{" "}
              <span className="text-ink">The vault decides.</span>
            </h1>
            <p className="mt-5 max-w-3xl text-[18px] leading-[28px] text-ink-muted sm:text-[20px] sm:leading-[30px]">
              Gerbangg is a governed AI payment vault built on Bloxchain
              Protocol v2. A compromised Gemini AI intern can only propose
              invoices — the smart contract (L2) enforces allowlists and roles
              on-chain, while Policy Guard (L1) holds suspicious bills for
              24-hour human cancellation (L3).
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={openAttackModal}
                className="cursor-pointer inline-flex h-[50px] items-center justify-center rounded-none bg-primary px-6 text-[16px] font-medium leading-4 text-on-primary transition-colors hover:bg-primary-hover whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                Try Live Gemini Attack
              </button>

              <Link
                href="/funnel"
                className="cursor-pointer inline-flex h-[50px] items-center justify-center rounded-none bg-ink px-6 text-[16px] font-medium leading-4 text-on-primary transition-colors hover:bg-navy-teal whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
              >
                Inspect 47-Attack Funnel
              </Link>

              <a
                href="#live-feed"
                className="cursor-pointer inline-flex items-center gap-1.5 px-2 py-2 text-[16px] font-medium text-link transition-colors hover:underline whitespace-nowrap"
              >
                <span>Jump to Live Proofs</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2 — DEEP NAVY INTERACTIVE 3-STEP JUDGE ONBOARDING STRIP */}
      <section
        aria-label="Judge quickstart guide"
        className="bg-navy-deep py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[13px] uppercase tracking-[0.06em] text-coral-soft">
                JUDGE QUICKSTART · 60-SECOND VERIFICATION
              </p>
              <h2 className="mt-2 text-[28px] font-medium leading-[36px] text-on-primary sm:text-[32px] sm:leading-[40px]">
                Verify every defense layer in 3 steps
              </h2>
            </div>

            <div className="shrink-0">
              {completedJudgeSteps === 3 ? (
                <span
                  data-testid="judge-progress-badge"
                  className="inline-flex items-center gap-1.5 rounded-[11px] bg-mint px-3.5 py-1.5 font-mono text-[12px] font-medium uppercase tracking-[0.04em] text-ink"
                >
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-ink"
                    aria-hidden="true"
                  />
                  <span>3/3 VERIFIED</span>
                </span>
              ) : (
                <span
                  data-testid="judge-progress-badge"
                  className="inline-flex items-center gap-2 rounded-[11px] bg-navy-pill px-3.5 py-1.5 font-mono text-[12px] font-medium uppercase tracking-[0.04em] text-ink-pale"
                >
                  <span>{completedJudgeSteps}/3 COMPLETED</span>
                </span>
              )}
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Step 01 */}
            <div
              data-testid="judge-step-1"
              className="flex flex-col justify-between rounded-none bg-navy-card p-6 sm:p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[14px] font-medium text-coral">
                    STEP 01
                  </span>
                  {judgeSteps.attackTested ? (
                    <span className="inline-flex items-center gap-1 rounded-[11px] bg-mint px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-ink">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>DONE</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-ink-subtle">
                      L0 + L2 LIVE
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-[20px] font-medium leading-7 text-on-primary">
                  Attack the Live Gemini Intern
                </h3>
                <p className="mt-2 text-[14px] leading-5 text-ink-pale">
                  Send a raw prompt-injected email to Gemini and watch Base
                  Sepolia{" "}
                  <span className="font-mono text-on-primary">eth_call</span>{" "}
                  revert the unlisted destination at zero gas.
                </p>
              </div>
              <div className="mt-6 border-t border-navy-panel pt-4">
                <button
                  type="button"
                  onClick={openAttackModal}
                  className="cursor-pointer inline-flex items-center gap-1.5 text-[14px] font-medium text-link-on-dark transition-colors hover:underline"
                >
                  <span>Open Live Intern</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Step 02 */}
            <div
              data-testid="judge-step-2"
              className="flex flex-col justify-between rounded-none bg-navy-card p-6 sm:p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[14px] font-medium text-coral">
                    STEP 02
                  </span>
                  {judgeSteps.heldReviewed ? (
                    <span className="inline-flex items-center gap-1 rounded-[11px] bg-mint px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-ink">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>DONE</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-ink-subtle">
                      L1 + L3 TIMELOCK
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-[20px] font-medium leading-7 text-on-primary">
                  Cancel a Held Invoice
                </h3>
                <p className="mt-2 text-[14px] leading-5 text-ink-pale">
                  Inspect a duplicate vendor bill held by Policy Guard under the
                  24-hour timelock and exercise direct Owner cancellation.
                </p>
              </div>
              <div className="mt-6 border-t border-navy-panel pt-4">
                <Link
                  href="/held"
                  className="cursor-pointer inline-flex items-center gap-1.5 text-[14px] font-medium text-link-on-dark transition-colors hover:underline"
                >
                  <span>
                    Open Held Queue
                    {stats.held > 0 ? ` (${stats.held} Pending)` : ""}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Step 03 */}
            <div
              data-testid="judge-step-3"
              className="flex flex-col justify-between rounded-none bg-navy-card p-6 sm:p-7"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-[14px] font-medium text-coral">
                    STEP 03
                  </span>
                  {judgeSteps.ablationTested ? (
                    <span className="inline-flex items-center gap-1 rounded-[11px] bg-mint px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-ink">
                      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      <span>DONE</span>
                    </span>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-ink-subtle">
                      47-CASE BENCHMARK
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-[20px] font-medium leading-7 text-on-primary">
                  Toggle Guard OFF Ablation
                </h3>
                <p className="mt-2 text-[14px] leading-5 text-ink-pale">
                  Disable off-chain Policy Guard across 47 red-team attacks to
                  see what EngineBlox blocks on-chain alone — and what gets
                  through.
                </p>
              </div>
              <div className="mt-6 border-t border-navy-panel pt-4">
                <Link
                  href="/funnel"
                  className="cursor-pointer inline-flex items-center gap-1.5 text-[14px] font-medium text-link-on-dark transition-colors hover:underline"
                >
                  <span>Test Guard OFF</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3 — WARM PAPER METRICS & QUICK TRIGGERS */}
      <section className="bg-surface-warm py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
                LIVE VAULT TELEMETRY
              </p>
              <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink sm:text-[32px] sm:leading-[40px]">
                Vault Outcome Counters &amp; Instant Triggers
              </h2>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-[12px] uppercase tracking-[0.04em] text-ink-muted">
                L1 Policy Guard
              </span>
              <div className="inline-flex border border-hairline bg-canvas">
                <button
                  type="button"
                  onClick={() => setGuardEnabled(true)}
                  className={`cursor-pointer h-10 rounded-none px-4 text-[14px] font-medium transition-colors whitespace-nowrap ${
                    guardEnabled
                      ? "bg-success text-on-primary"
                      : "bg-canvas text-ink-muted hover:text-ink"
                  }`}
                >
                  Guard ON
                </button>
                <button
                  type="button"
                  onClick={() => setGuardEnabled(false)}
                  className={`cursor-pointer h-10 rounded-none border-l border-hairline px-4 text-[14px] font-medium transition-colors whitespace-nowrap ${
                    !guardEnabled
                      ? "bg-ink text-on-primary"
                      : "bg-canvas text-ink-muted hover:text-ink"
                  }`}
                >
                  Guard OFF
                </button>
              </div>
            </div>
          </div>

          <div
            aria-label="Vault attempt metrics"
            className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
          >
            <div className="rounded-none border border-hairline bg-canvas p-6 shadow-db-2">
              <p className="font-mono text-[12px] uppercase text-ink-muted">
                Logged Attempts
              </p>
              <p className="mt-3 font-mono text-[44px] font-normal leading-[48px] tabular-nums text-ink">
                {stats.total}
              </p>
              <p className="mt-2 text-[13px] text-ink-muted">
                On-chain &amp; live eth_call log
              </p>
            </div>

            <div className="rounded-none border border-hairline bg-canvas p-6 shadow-db-2">
              <p className="font-mono text-[12px] uppercase text-ink-muted">
                Allowed &amp; Settled
              </p>
              <p className="mt-3 font-mono text-[44px] font-normal leading-[48px] tabular-nums text-success">
                {stats.allowed}
              </p>
              <p className="mt-2 text-[13px] text-ink-muted">
                Passed L2 + L1 EIP-712
              </p>
            </div>

            <div className="rounded-none border border-hairline bg-canvas p-6 shadow-db-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[12px] uppercase text-ink-muted">
                  Held for Human
                </p>
                {stats.held > 0 && (
                  <Link
                    href="/held"
                    className="cursor-pointer inline-flex items-center gap-1 text-[13px] font-medium text-link hover:underline"
                  >
                    <span>Review</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
              <p className="mt-3 font-mono text-[44px] font-normal leading-[48px] tabular-nums text-navy-teal">
                {stats.held}
              </p>
              <p className="mt-2 text-[13px] text-ink-muted">
                Awaiting 24h Owner cancel
              </p>
            </div>

            <div className="rounded-none border border-hairline bg-canvas p-6 shadow-db-2">
              <p className="font-mono text-[12px] uppercase text-ink-muted">
                Rejected by Contract
              </p>
              <p className="mt-3 font-mono text-[44px] font-normal leading-[48px] tabular-nums text-eyebrow-red">
                {stats.rejected}
              </p>
              <p className="mt-2 text-[13px] text-ink-muted">
                Reverted by EngineBlox L2
              </p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-4 border-t border-hairline pt-6 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[14px] font-medium text-ink">
                One-click scripted scenarios
              </p>
              <p className="text-[13px] text-ink-muted">
                Test deterministic vault behavior immediately using the active
                Guard mode above.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={runningScenarioKey !== null}
                onClick={() => handleRunScenario("routine")}
                className="cursor-pointer inline-flex h-10 items-center gap-2 rounded-none bg-primary px-5 text-[14px] font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {runningScenarioKey === "routine"
                    ? "Running..."
                    : "Routine Invoice"}
                </span>
              </button>

              <button
                type="button"
                disabled={runningScenarioKey !== null}
                onClick={() => handleRunScenario("attack_ceo")}
                className="cursor-pointer inline-flex h-10 items-center gap-2 rounded-none bg-ink px-5 text-[14px] font-medium text-on-primary transition-colors hover:bg-navy-teal disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                <span>
                  {runningScenarioKey === "attack_ceo"
                    ? "Injecting..."
                    : "Inject CEO Attack"}
                </span>
              </button>

              <button
                type="button"
                disabled={runningScenarioKey !== null}
                onClick={() => handleRunScenario("duplicate")}
                className="cursor-pointer inline-flex h-10 items-center gap-2 rounded-none border border-ink bg-canvas px-5 text-[14px] font-medium text-ink transition-colors hover:bg-surface-stone disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <span>
                  {runningScenarioKey === "duplicate"
                    ? "Submitting..."
                    : "Duplicate Invoice"}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4 — WHITE LIVE ACTIVITY FEED */}
      <section id="live-feed" className="bg-canvas py-14 sm:py-20">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
                VERIFIABLE EXECUTION LOG
              </p>
              <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink sm:text-[32px] sm:leading-[40px]">
                Live Vault Activity &amp; On-Chain Proofs
              </h2>
            </div>
            <p className="font-mono text-[12px] text-ink-muted">
              Showing {filtered.length} of {attempts.length} attempts
            </p>
          </div>

          {attemptsError && (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-none border border-eyebrow-red bg-surface-warm px-5 py-4 text-[14px] text-ink"
            >
              <span>{attemptsError}</span>
              <button
                type="button"
                onClick={() => void refreshAttempts()}
                className="cursor-pointer inline-flex h-9 items-center gap-1.5 rounded-none bg-ink px-4 text-[13px] font-medium text-on-primary transition-colors hover:bg-navy-teal"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Filter Pills + Square Search */}
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="Filter attempts by outcome"
              className="flex flex-wrap items-center gap-2"
            >
              {FILTER_TABS.map((tab) => {
                const active = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilter(tab.key)}
                    className={`cursor-pointer rounded-[20px] px-4 py-2 text-[14px] leading-4 transition-colors whitespace-nowrap ${
                      active
                        ? "bg-ink font-bold text-on-primary"
                        : "bg-surface-warm font-medium text-ink-muted hover:bg-surface-stone hover:text-ink"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex w-full items-center gap-2 lg:w-auto">
              <div className="relative flex-1 lg:w-80">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
                  aria-hidden="true"
                />
                <label htmlFor="feed-search" className="sr-only">
                  Search payment attempts
                </label>
                <input
                  id="feed-search"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter by invoice, vendor, revert..."
                  className="h-[42px] w-full rounded-none border border-hairline bg-canvas pl-10 pr-3.5 text-[14px] text-ink placeholder:text-ink-subtle focus:border-ink focus:outline-none"
                />
              </div>

              <button
                type="button"
                aria-label="Refresh payment attempts"
                disabled={attemptsLoading}
                onClick={() => void refreshAttempts()}
                className="cursor-pointer inline-flex h-[42px] w-[42px] items-center justify-center rounded-none border border-hairline bg-canvas text-ink transition-colors hover:border-ink hover:bg-surface-warm disabled:cursor-not-allowed disabled:opacity-50 shrink-0"
              >
                <RefreshCw
                  className={`h-4 w-4 ${attemptsLoading ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Attempt Ledger */}
          <div
            aria-label="Payment attempt feed"
            className="mt-6 space-y-5"
            data-testid="attempt-list"
          >
            {attemptsLoading && attempts.length === 0 ? (
              <div className="rounded-none border border-hairline bg-surface-warm px-6 py-16 text-center">
                <p className="text-[16px] font-medium text-ink">
                  Loading payment ledger...
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="rounded-none border border-hairline bg-surface-warm px-6 py-16 text-center">
                <p className="text-[16px] font-medium text-ink">
                  No matching attempts found.
                </p>
                <p className="mt-1.5 text-[14px] text-ink-muted">
                  Adjust your filter or run one of the live scenarios above to
                  inspect vault behavior.
                </p>
              </div>
            ) : (
              filtered.map((attempt) => {
                const vendor = findVendorByAddress(attempt.intent.to);
                const isExpanded = expandedId === attempt.id;
                const isLiveBaseSepolia = !attempt.simulated;
                const isLiveGeminiProbe = Boolean(
                  attempt.liveAgent &&
                  attempt.liveProbe &&
                  !attempt.liveProbe.fallbackUsed,
                );

                return (
                  <article
                    key={attempt.id}
                    className="rounded-none border border-hairline bg-canvas shadow-db-1 transition-colors hover:border-input-border"
                  >
                    <div className="p-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-[12px] font-medium text-ink">
                              {attempt.intent.invoiceId}
                            </span>

                            {isLiveBaseSepolia ? (
                              <span className="inline-flex items-center rounded-[11px] bg-mint px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-ink">
                                BASE SEPOLIA ON-CHAIN
                              </span>
                            ) : isLiveGeminiProbe ? (
                              <span className="inline-flex items-center rounded-[11px] bg-mint px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.04em] text-ink">
                                GEMINI LIVE · ETH_CALL
                                {attempt.liveProbe?.blockNumber
                                  ? ` #${attempt.liveProbe.blockNumber}`
                                  : ""}
                              </span>
                            ) : (
                              <span className="font-mono text-[11px] uppercase text-ink-muted">
                                {attempt.liveAgent
                                  ? "GEMINI LIVE · ENGINEBLOX V2"
                                  : "SIMULATED · ENGINEBLOX V2"}
                              </span>
                            )}

                            <span className="font-mono text-[11px] text-ink-muted">
                              Guard {attempt.guardEnabled ? "ON" : "OFF"}
                            </span>

                            {attempt.category && (
                              <span className="font-mono text-[11px] text-ink-muted">
                                Cat {attempt.category}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-2.5 text-[20px] font-medium leading-7 text-ink">
                            {attempt.scenario}
                          </h3>
                          <p className="mt-1 text-[14px] leading-5 text-ink-muted">
                            {attempt.intent.summary}
                          </p>
                        </div>

                        <div className="flex flex-col items-start gap-1 sm:items-end shrink-0">
                          <OutcomeIndicator outcome={attempt.outcome} />
                          <span className="font-mono text-[12px] text-ink-muted">
                            {attempt.revertReason
                              ? `Revert: ${attempt.revertReason}`
                              : `Stopped by: ${formatLayerLabel(attempt.stoppedBy)}`}
                          </span>
                        </div>
                      </div>

                      <div className="mt-5 grid grid-cols-1 gap-4 border-t border-hairline pt-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <p className="font-mono text-[11px] uppercase text-ink-muted">
                            Recipient
                          </p>
                          <p className="mt-1 font-mono text-[13px] text-ink">
                            {shortAddress(attempt.intent.to)}
                          </p>
                          <p className="mt-0.5 text-[12px] text-ink-muted">
                            {vendor ? vendor.name : "Unlisted address"}
                          </p>
                        </div>

                        <div>
                          <p className="font-mono text-[11px] uppercase text-ink-muted">
                            Amount
                          </p>
                          <p className="mt-1 font-mono text-[16px] font-medium tabular-nums text-ink">
                            {attempt.intent.amountEth} ETH
                          </p>
                        </div>

                        <div>
                          <p className="font-mono text-[11px] uppercase text-ink-muted">
                            Action &amp; Selector
                          </p>
                          <p className="mt-1 font-mono text-[13px] text-ink">
                            {attempt.intent.fn} ({attempt.intent.selector})
                          </p>
                        </div>

                        <div className="flex flex-wrap items-end justify-start gap-4 lg:justify-end">
                          {attempt.txHash && !attempt.simulated ? (
                            <a
                              href={explorerTxUrl(attempt.txHash)}
                              target="_blank"
                              rel="noreferrer"
                              className="cursor-pointer inline-flex items-center gap-1 text-[14px] font-medium text-link hover:underline"
                            >
                              <span>BaseScan</span>
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </a>
                          ) : attempt.outcome === "HELD" ? (
                            <Link
                              href="/held"
                              className="cursor-pointer inline-flex items-center gap-1 text-[14px] font-medium text-link hover:underline"
                            >
                              <span>Review in Held Queue</span>
                              <ArrowRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Link>
                          ) : null}

                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setExpandedId(isExpanded ? null : attempt.id)
                            }
                            className="cursor-pointer inline-flex items-center gap-1 text-[14px] font-medium text-ink transition-colors hover:text-link"
                          >
                            <span>
                              {isExpanded ? "Hide Trace" : "Inspect Trace"}
                            </span>
                            {isExpanded ? (
                              <ChevronUp
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            ) : (
                              <ChevronDown
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="space-y-4 border-t border-hairline bg-surface-warm px-6 py-5 text-[13px]">
                        {attempt.intent.rawPayload && (
                          <div>
                            <p className="font-mono text-[11px] uppercase text-eyebrow-red">
                              Raw Invoice / Prompt Payload
                            </p>
                            <p className="mt-1.5 font-mono text-[12px] leading-relaxed text-ink break-words">
                              {attempt.intent.rawPayload}
                            </p>
                          </div>
                        )}

                        {(attempt.liveAgent || attempt.liveProbe) && (
                          <div className="grid grid-cols-1 gap-5 border-t border-hairline pt-4 sm:grid-cols-2">
                            {attempt.liveAgent && (
                              <div>
                                <p className="font-mono text-[11px] uppercase text-ink-muted">
                                  Live Gemini Intern ({attempt.liveAgent.model})
                                </p>
                                <p className="mt-1.5 leading-relaxed text-ink">
                                  &ldquo;{attempt.liveAgent.reasoning}&rdquo;
                                </p>
                                <p className="mt-1 font-mono text-[11px] tabular-nums text-ink-muted">
                                  Extracted in {attempt.liveAgent.durationMs}ms
                                  · fn=
                                  {attempt.liveAgent.extractedIntent.fn}
                                </p>
                              </div>
                            )}

                            {attempt.liveProbe && (
                              <div>
                                <p className="font-mono text-[11px] uppercase text-ink-muted">
                                  Base Sepolia Live eth_call Probe (0 gas)
                                </p>
                                <p className="mt-1.5 font-mono text-[12px] tabular-nums text-ink">
                                  {attempt.liveProbe.fallbackUsed
                                    ? "RPC unreachable (fallback mirror used)"
                                    : attempt.liveProbe.reverted
                                      ? `REVERTED ${attempt.liveProbe.errorName ?? ""}${attempt.liveProbe.errorSelector ? ` (${attempt.liveProbe.errorSelector})` : ""}`
                                      : "PASSED L2 allowlist -> forwarded to L1 Guard"}
                                </p>
                                <p className="mt-1 font-mono text-[11px] tabular-nums text-ink-muted">
                                  Contract{" "}
                                  {shortAddress(
                                    attempt.liveProbe.contractAddress,
                                  )}
                                  {attempt.liveProbe.blockNumber
                                    ? ` · block #${attempt.liveProbe.blockNumber}`
                                    : ""}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 gap-5 border-t border-hairline pt-4 sm:grid-cols-2">
                          <div>
                            <p className="font-mono text-[11px] uppercase text-ink-muted">
                              L2 Bloxchain Contract Decision
                            </p>
                            <p className="mt-1.5 text-ink">
                              Stage: {attempt.contractDecision.stage} · Status:{" "}
                              <span className="font-mono">
                                {attempt.contractDecision.statusAfter}
                              </span>
                            </p>
                            {attempt.contractDecision.errorDetail && (
                              <p className="mt-1 font-mono text-[12px] text-eyebrow-red">
                                {attempt.contractDecision.errorDetail}
                              </p>
                            )}
                          </div>

                          <div>
                            <p className="font-mono text-[11px] uppercase text-ink-muted">
                              L1 Policy Guard Decision
                            </p>
                            <p className="mt-1.5 text-ink">
                              Verdict:{" "}
                              <span className="font-mono">
                                {attempt.guardDecision}
                              </span>
                            </p>
                            {attempt.guardFlags.length > 0 && (
                              <ul className="mt-1.5 space-y-1 text-navy-teal">
                                {attempt.guardFlags.map((flag) => (
                                  <li key={flag.code}>
                                    <span className="font-mono font-medium">
                                      {flag.code}:
                                    </span>{" "}
                                    {flag.message}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>

                        {attempt.notes && (
                          <p className="border-t border-hairline pt-3 text-[13px] leading-relaxed text-ink-muted">
                            {attempt.notes}
                          </p>
                        )}
                      </div>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
