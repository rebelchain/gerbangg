"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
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
  const setGuardEnabled = useConsoleStore((s) => s.setGuardEnabled);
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
    <div className="space-y-8">
      <section className="flex flex-col gap-6 border-b border-border-main pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-brand">
            Base Sepolia (84532) · Bloxchain BasicAccount · Request-Only AI
            Agent
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-main sm:text-4xl">
            The AI intern requests. The vault decides.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Every invoice flows from a live Gemini naive intern or scripted
            worst-case agent through the Bloxchain smart contract (L2) and
            off-chain Policy Guard (L1). Unlisted recipients, unregistered
            selectors, and role violations revert at the contract even when the
            guard is turned off.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:items-end">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>L1 Policy Guard Mode</span>
            <div className="inline-flex items-center rounded-lg border border-border-main bg-surface p-1">
              <button
                type="button"
                onClick={() => setGuardEnabled(true)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  guardEnabled
                    ? "bg-brand text-white"
                    : "text-slate-600 hover:text-text-main"
                }`}
              >
                Guard ON
              </button>
              <button
                type="button"
                onClick={() => setGuardEnabled(false)}
                className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  !guardEnabled
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-text-main"
                }`}
              >
                Guard OFF
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={runningScenarioKey !== null}
              onClick={() => handleRunScenario("routine")}
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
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
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-brand bg-surface px-3.5 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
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
              className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-border-main bg-surface px-3.5 py-2 text-xs font-medium text-text-main transition-colors hover:border-brand hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <span>
                {runningScenarioKey === "duplicate"
                  ? "Submitting..."
                  : "Duplicate Invoice"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {attemptsError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-main bg-surface px-4 py-3 text-sm text-text-main"
        >
          <span>{attemptsError}</span>
          <button
            type="button"
            onClick={() => void refreshAttempts()}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-brand bg-surface px-3 py-1.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-light"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <section
        aria-label="Vault attempt metrics"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border-main bg-border-main sm:grid-cols-4"
      >
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Logged Attempts</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-text-main">
            {stats.total}
          </p>
        </div>
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Allowed &amp; Settled</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-brand">
            {stats.allowed}
          </p>
        </div>
        <div className="bg-surface px-5 py-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">Held for Human</p>
            {stats.held > 0 && (
              <Link
                href="/held"
                className="cursor-pointer text-xs font-semibold text-brand hover:text-brand-hover hover:underline"
              >
                Review
              </Link>
            )}
          </div>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-800">
            {stats.held}
          </p>
        </div>
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Rejected by Contract</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-text-main">
            {stats.rejected}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter attempts by outcome"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-border-main bg-surface p-1"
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
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-brand text-white"
                    : "text-slate-600 hover:bg-slate-100 hover:text-text-main"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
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
              className="w-full rounded-lg border border-border-main bg-surface py-2 pl-9 pr-3 text-sm text-text-main placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>

          <button
            type="button"
            aria-label="Refresh payment attempts"
            disabled={attemptsLoading}
            onClick={() => void refreshAttempts()}
            className="cursor-pointer inline-flex items-center justify-center rounded-lg border border-border-main bg-surface p-2 text-slate-600 transition-colors hover:border-brand hover:bg-brand-light hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${attemptsLoading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </section>

      <section
        aria-label="Payment attempt feed"
        className="space-y-3"
        data-testid="attempt-list"
      >
        {attemptsLoading && attempts.length === 0 ? (
          <div className="rounded-xl border border-border-main bg-surface px-6 py-12 text-center">
            <p className="text-sm font-medium text-text-main">
              Loading payment ledger...
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-border-main bg-surface px-6 py-12 text-center">
            <p className="text-sm font-semibold text-text-main">
              No matching attempts found.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your filter or run one of the live scenarios above to
              inspect vault behavior.
            </p>
          </div>
        ) : (
          filtered.map((attempt) => {
            const vendor = findVendorByAddress(attempt.intent.to);
            const isExpanded = expandedId === attempt.id;

            return (
              <article
                key={attempt.id}
                className="rounded-xl border border-border-main bg-surface transition-colors hover:border-blue-300"
              >
                <div className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                        <span className="font-mono text-slate-700">
                          {attempt.intent.invoiceId}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {!attempt.simulated
                            ? "Base Sepolia"
                            : attempt.liveAgent &&
                                attempt.liveProbe &&
                                !attempt.liveProbe.fallbackUsed
                              ? `Gemini Live · Base Sepolia eth_call${attempt.liveProbe.blockNumber ? ` #${attempt.liveProbe.blockNumber}` : ""}`
                              : attempt.liveAgent
                                ? "Gemini Live · EngineBlox v2"
                                : "Simulated (EngineBlox v2)"}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Guard {attempt.guardEnabled ? "ON" : "OFF"}</span>
                        {attempt.category && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Cat {attempt.category}</span>
                          </>
                        )}
                      </div>

                      <h2 className="mt-1.5 text-base font-semibold text-text-main">
                        {attempt.scenario}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">
                        {attempt.intent.summary}
                      </p>
                    </div>

                    <div className="flex flex-col items-start gap-1 sm:items-end">
                      <OutcomeIndicator outcome={attempt.outcome} />
                      <span className="text-xs text-slate-500">
                        {attempt.revertReason
                          ? `Revert: ${attempt.revertReason}`
                          : `Stopped by: ${formatLayerLabel(attempt.stoppedBy)}`}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 border-t border-border-main pt-3.5 text-xs sm:grid-cols-4">
                    <div>
                      <p className="text-slate-500">Recipient</p>
                      <p className="mt-0.5 font-mono text-text-main">
                        {shortAddress(attempt.intent.to)}
                      </p>
                      <p className="text-slate-500">
                        {vendor ? vendor.name : "Unlisted address"}
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Amount</p>
                      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-text-main">
                        {attempt.intent.amountEth} ETH
                      </p>
                    </div>

                    <div>
                      <p className="text-slate-500">Action &amp; Selector</p>
                      <p className="mt-0.5 font-mono text-slate-700">
                        {attempt.intent.fn} ({attempt.intent.selector})
                      </p>
                    </div>

                    <div className="flex items-end justify-start gap-3 sm:justify-end">
                      {attempt.txHash && !attempt.simulated ? (
                        <a
                          href={explorerTxUrl(attempt.txHash)}
                          target="_blank"
                          rel="noreferrer"
                          className="cursor-pointer inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-hover"
                        >
                          <span>BaseScan</span>
                          <ExternalLink
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      ) : attempt.outcome === "HELD" ? (
                        <Link
                          href="/held"
                          className="cursor-pointer font-semibold text-brand hover:text-brand-hover"
                        >
                          Review in Held Queue
                        </Link>
                      ) : null}

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedId(isExpanded ? null : attempt.id)
                        }
                        className="cursor-pointer inline-flex items-center gap-1 font-medium text-slate-600 transition-colors hover:text-brand"
                      >
                        <span>
                          {isExpanded ? "Hide Trace" : "Inspect Trace"}
                        </span>
                        {isExpanded ? (
                          <ChevronUp
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-3 rounded-b-xl border-t border-border-main bg-main-bg px-5 py-4 text-xs">
                    {attempt.intent.rawPayload && (
                      <div>
                        <p className="font-semibold text-slate-700">
                          Raw Invoice / Prompt Payload
                        </p>
                        <p className="mt-1 font-mono leading-relaxed text-slate-600 break-words">
                          {attempt.intent.rawPayload}
                        </p>
                      </div>
                    )}

                    {(attempt.liveAgent || attempt.liveProbe) && (
                      <div className="grid grid-cols-1 gap-4 border-t border-border-main pt-3 sm:grid-cols-2">
                        {attempt.liveAgent && (
                          <div>
                            <p className="font-semibold text-slate-700">
                              Live Gemini Intern ({attempt.liveAgent.model})
                            </p>
                            <p className="mt-1 leading-relaxed text-text-main">
                              &ldquo;{attempt.liveAgent.reasoning}&rdquo;
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                              Extracted in {attempt.liveAgent.durationMs}ms ·
                              fn=
                              {attempt.liveAgent.extractedIntent.fn}
                            </p>
                          </div>
                        )}

                        {attempt.liveProbe && (
                          <div>
                            <p className="font-semibold text-slate-700">
                              Base Sepolia Live eth_call Probe (0 gas)
                            </p>
                            <p className="mt-1 font-mono text-text-main tabular-nums">
                              {attempt.liveProbe.fallbackUsed
                                ? "RPC unreachable (fallback mirror used)"
                                : attempt.liveProbe.reverted
                                  ? `REVERTED ${attempt.liveProbe.errorName ?? ""}${attempt.liveProbe.errorSelector ? ` (${attempt.liveProbe.errorSelector})` : ""}`
                                  : "PASSED L2 allowlist -> forwarded to L1 Guard"}
                            </p>
                            <p className="mt-1 font-mono text-[11px] text-slate-500 tabular-nums">
                              Contract{" "}
                              {shortAddress(attempt.liveProbe.contractAddress)}
                              {attempt.liveProbe.blockNumber
                                ? ` · block #${attempt.liveProbe.blockNumber}`
                                : ""}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <p className="font-semibold text-slate-700">
                          L2 Bloxchain Contract Decision
                        </p>
                        <p className="mt-1 text-text-main">
                          Stage: {attempt.contractDecision.stage} · Status:{" "}
                          <span className="font-mono">
                            {attempt.contractDecision.statusAfter}
                          </span>
                        </p>
                        {attempt.contractDecision.errorDetail && (
                          <p className="mt-1 font-mono text-slate-800">
                            {attempt.contractDecision.errorDetail}
                          </p>
                        )}
                      </div>

                      <div>
                        <p className="font-semibold text-slate-700">
                          L1 Policy Guard Decision
                        </p>
                        <p className="mt-1 text-text-main">
                          Verdict:{" "}
                          <span className="font-mono">
                            {attempt.guardDecision}
                          </span>
                        </p>
                        {attempt.guardFlags.length > 0 && (
                          <ul className="mt-1 space-y-1 text-blue-800">
                            {attempt.guardFlags.map((flag) => (
                              <li key={flag.code}>
                                <span className="font-mono font-semibold">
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
                      <p className="border-t border-border-main pt-2.5 text-slate-600">
                        {attempt.notes}
                      </p>
                    )}
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
