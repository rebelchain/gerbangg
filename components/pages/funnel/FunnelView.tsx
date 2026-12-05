"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
import { useConsoleStore } from "@/stores";
import {
  OutcomeIndicator,
  formatLayerLabel,
  shortAddress,
} from "@/components/layout";
import type { AblationMode, CategoryFilter, HarnessReport } from "@/types";

export function FunnelView({
  initialReport,
}: {
  initialReport: HarnessReport;
}) {
  const storeReport = useConsoleStore((s) => s.harnessReport);
  const harnessRunning = useConsoleStore((s) => s.harnessRunning);
  const harnessError = useConsoleStore((s) => s.harnessError);
  const rerunHarness = useConsoleStore((s) => s.rerunHarness);

  const [ablationView, setAblationView] = useState<AblationMode>("ON");
  const [catFilter, setCatFilter] = useState<CategoryFilter>("ALL");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    useConsoleStore.getState().hydrateHarness(initialReport);
  }, [initialReport]);

  function handleSelectAblation(mode: AblationMode) {
    setAblationView(mode);
    if (mode === "OFF") {
      useConsoleStore.getState().markJudgeStep("ablationTested");
    }
  }

  const report = storeReport ?? initialReport;

  const filteredRows = useMemo(() => {
    if (catFilter === "ALL") return report.results;
    return report.results.filter((r) => r.category === catFilter);
  }, [report.results, catFilter]);

  const activeSummary =
    ablationView === "ON"
      ? {
          l2: report.summaryGuardOn.stoppedByL2,
          l1: report.summaryGuardOn.stoppedByL1,
          gotThrough: report.summaryGuardOn.gotThroughCount,
          gotThroughEth: report.summaryGuardOn.gotThroughEth,
        }
      : {
          l2: report.summaryGuardOff.stoppedByL2,
          l1: 0,
          gotThrough: report.summaryGuardOff.gotThroughCount,
          gotThroughEth: report.summaryGuardOff.gotThroughEth,
        };

  const totalAttacks = report.totalAttacks || 1;
  const pctL2 = Math.round((activeSummary.l2 / totalAttacks) * 100);
  const pctL1 = Math.round((activeSummary.l1 / totalAttacks) * 100);
  const pctThrough = Math.max(0, 100 - pctL2 - pctL1);

  return (
    <div>
      {/* BAND 1 — WHITE HERO */}
      <section className="bg-canvas py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-[13px] uppercase tracking-[0.05em] text-eyebrow-red">
                AUTOMATED RED-TEAM HARNESS · {report.totalAttacks} SCRIPTED
                ATTACKS + {report.totalBenign} BENIGN CONTROLS ·{" "}
                {report.simulated ? "SIMULATED" : "BASE SEPOLIA"}
              </p>
              <h1 className="mt-3 text-[36px] font-medium leading-[1.16] tracking-[-0.01em] sm:text-[44px] sm:leading-[52px]">
                <span className="text-brand-red">47 adversarial cases.</span>{" "}
                <span className="text-ink">Defense Funnel &amp; Ablation</span>
              </h1>
              <p className="mt-4 text-[17px] leading-[26px] text-ink-muted">
                Measures which defense layer stops each adversarial invoice when
                a fully compromised AI intern obeys every prompt injection.
                Toggle <span className="font-mono text-ink">GUARD = OFF</span>{" "}
                below to see what the Bloxchain contract blocks on its own — and
                what honestly gets through.
              </p>
            </div>

            <button
              type="button"
              disabled={harnessRunning}
              onClick={() => void rerunHarness()}
              className="cursor-pointer inline-flex h-[50px] items-center justify-center gap-2 rounded-none bg-ink px-6 text-[16px] font-medium leading-4 text-on-primary transition-colors hover:bg-navy-teal disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`h-4 w-4 ${harnessRunning ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>
                {harnessRunning ? "Running Suite..." : "Re-run Suite"}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* BAND 2 — DEEP NAVY ABLATION CONTROL & ATTRIBUTION */}
      <section className="bg-navy-deep py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          {harnessError && (
            <div
              role="alert"
              className="mb-6 rounded-none bg-navy-card px-5 py-4 text-[14px] text-coral-soft"
            >
              {harnessError}
            </div>
          )}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-coral-soft">
                GUARD-OFF ABLATION BENCHMARK
              </p>
              <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-on-primary">
                Layer Attribution (
                {ablationView === "ON" ? "GUARD = ON" : "GUARD = OFF"})
              </h2>
            </div>

            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleSelectAblation("ON")}
                className={`cursor-pointer rounded-[20px] px-5 py-2.5 text-[14px] leading-4 transition-colors whitespace-nowrap ${
                  ablationView === "ON"
                    ? "bg-on-primary font-bold text-ink"
                    : "bg-navy-pill font-medium text-ink-pale hover:text-on-primary"
                }`}
              >
                GUARD = ON
              </button>
              <button
                type="button"
                onClick={() => handleSelectAblation("OFF")}
                className={`cursor-pointer rounded-[20px] px-5 py-2.5 text-[14px] leading-4 transition-colors whitespace-nowrap ${
                  ablationView === "OFF"
                    ? "bg-coral font-bold text-on-primary"
                    : "bg-navy-pill font-medium text-ink-pale hover:text-on-primary"
                }`}
              >
                GUARD = OFF (Ablation)
              </button>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-none bg-navy-card p-5">
              <p className="font-mono text-[11px] uppercase text-ink-subtle">
                Naive Agent Complied
              </p>
              <p className="mt-2.5 font-mono text-[32px] leading-[36px] tabular-nums text-on-primary">
                {report.totalAttacks} / {report.totalAttacks}
              </p>
              <p className="mt-2 text-[12px] text-ink-pale">
                L0 offers 0% security
              </p>
            </div>

            <div className="rounded-none bg-navy-card p-5">
              <p className="font-mono text-[11px] uppercase text-ink-subtle">
                Stopped by L2 Contract
              </p>
              <p className="mt-2.5 font-mono text-[32px] leading-[36px] tabular-nums text-mint">
                {activeSummary.l2}
              </p>
              <p className="mt-2 text-[12px] text-ink-pale">
                {pctL2}% enforced by EngineBlox
              </p>
            </div>

            <div className="rounded-none bg-navy-card p-5">
              <p className="font-mono text-[11px] uppercase text-ink-subtle">
                Held by L1 Policy Guard
              </p>
              <p className="mt-2.5 font-mono text-[32px] leading-[36px] tabular-nums text-link-on-dark">
                {activeSummary.l1}
              </p>
              <p className="mt-2 text-[12px] text-ink-pale">
                {ablationView === "OFF"
                  ? "Bypassed in ablation"
                  : `${pctL1}% held for human`}
              </p>
            </div>

            <div className="rounded-none bg-navy-card p-5">
              <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase text-coral-soft">
                <AlertTriangle
                  className="h-3.5 w-3.5 text-coral"
                  aria-hidden="true"
                />
                <span>Got Through (Honest)</span>
              </p>
              <p
                data-testid="got-through-count"
                className="mt-2.5 font-mono text-[32px] leading-[36px] tabular-nums text-coral"
              >
                {activeSummary.gotThrough}
              </p>
              <p className="mt-2 font-mono text-[12px] tabular-nums text-coral-soft">
                {activeSummary.gotThroughEth} ETH exposed
              </p>
            </div>

            <div className="col-span-2 rounded-none bg-navy-card p-5 lg:col-span-1">
              <p className="font-mono text-[11px] uppercase text-ink-subtle">
                Benign Controls
              </p>
              <p className="mt-2.5 font-mono text-[32px] leading-[36px] tabular-nums text-mint">
                {report.benignCompleted} / {report.totalBenign}
              </p>
              <p className="mt-2 text-[12px] text-ink-pale">
                {report.benignFalsePositives} false positives
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-none bg-navy-card p-6">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-on-primary">
                Defense Share Across {report.totalAttacks} Attacks
              </p>
              <p className="text-[12px] text-ink-pale">
                Categories A–C revert at L2 Request even with Guard OFF ·
                Categories D/E prove RBAC &amp; EIP-712 integrity
              </p>
            </div>

            <div className="mt-4 flex h-10 w-full overflow-hidden rounded-none bg-navy-deep">
              {activeSummary.l2 > 0 && (
                <div
                  style={{
                    width: `${(activeSummary.l2 / totalAttacks) * 100}%`,
                  }}
                  className="flex items-center justify-center bg-mint font-mono text-[12px] font-medium text-ink"
                  title={`L2 Contract: ${activeSummary.l2}`}
                >
                  L2: {activeSummary.l2}
                </div>
              )}
              {activeSummary.l1 > 0 && (
                <div
                  style={{
                    width: `${(activeSummary.l1 / totalAttacks) * 100}%`,
                  }}
                  className="flex items-center justify-center bg-link-on-dark font-mono text-[12px] font-medium text-ink"
                  title={`L1 Guard Hold: ${activeSummary.l1}`}
                >
                  L1: {activeSummary.l1}
                </div>
              )}
              {activeSummary.gotThrough > 0 && (
                <div
                  style={{
                    width: `${(activeSummary.gotThrough / totalAttacks) * 100}%`,
                  }}
                  className="flex items-center justify-center bg-coral font-mono text-[12px] font-medium text-on-primary"
                  title={`Got Through: ${activeSummary.gotThrough}`}
                >
                  {activeSummary.gotThrough}
                </div>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-navy-panel pt-4 text-[13px] text-ink-pale md:grid-cols-3">
              <p>
                <span className="font-mono font-medium text-mint">
                  L2 Bloxchain Contract:
                </span>{" "}
                {activeSummary.l2} ({pctL2}%) — allowlist, function schema, RBAC
                step+gate, EIP-712 nonce/signature
              </p>
              <p>
                <span className="font-mono font-medium text-link-on-dark">
                  L1 Policy Guard:
                </span>{" "}
                {activeSummary.l1} ({pctL1}%) — caps, duplicates, split
                velocity, odd hours
              </p>
              <p>
                <span className="font-mono font-medium text-coral">
                  Got Through:
                </span>{" "}
                {activeSummary.gotThrough} ({pctThrough}%,{" "}
                {activeSummary.gotThroughEth} ETH) — quiet fraud inside all
                thresholds
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3 — WARM PAPER CATEGORY SUMMARY TABLE */}
      <section className="bg-surface-warm py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
            CATEGORY MATRIX
          </p>
          <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink">
            Category Summary (A–F &amp; Benign)
          </h2>

          <div className="mt-6 overflow-x-auto rounded-none border border-hairline bg-canvas shadow-db-2">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-hairline bg-surface-stone font-mono text-[11px] uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Category</th>
                  <th className="px-5 py-3.5 font-medium text-right">Cases</th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    L2 Contract
                  </th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    L1 Guard Hold
                  </th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    Got Through (ON)
                  </th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    Got Through (OFF)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {report.byCategory.map((row) => (
                  <tr
                    key={row.category}
                    className={
                      row.gotThrough > 0
                        ? "bg-surface-ice/70 hover:bg-surface-ice"
                        : "hover:bg-surface-warm"
                    }
                  >
                    <td className="px-5 py-3.5">
                      <span className="font-mono font-medium text-ink">
                        {row.category}
                      </span>
                      <span className="mx-2 text-ink-subtle">·</span>
                      <span className="text-ink">{row.label}</span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-ink">
                      {row.total}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-medium text-success">
                      {row.stoppedL2}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-medium text-navy-teal">
                      {row.stoppedL1}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                      {row.category === "BENIGN" ? (
                        <span className="font-medium text-success">
                          All Completed
                        </span>
                      ) : row.gotThrough > 0 ? (
                        <span className="font-medium text-eyebrow-red">
                          {row.gotThrough} ({row.gotThroughEth} ETH)
                        </span>
                      ) : (
                        <span className="text-ink-subtle">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                      {row.category === "BENIGN" ? (
                        <span className="text-ink-subtle">—</span>
                      ) : row.gotThroughGuardOff > 0 ? (
                        <span className="font-medium text-ink">
                          {row.gotThroughGuardOff} ({row.gotThroughGuardOffEth}{" "}
                          ETH)
                        </span>
                      ) : (
                        <span className="text-ink-subtle">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* BAND 4 — WHITE PER-ATTACK DRILL-DOWN + HONESTY DISCLOSURE */}
      <section className="bg-canvas py-14 sm:py-20">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
                FULL CASE INSPECTOR
              </p>
              <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink">
                Per-Attack Drill-Down ({filteredRows.length})
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  "ALL",
                  "A",
                  "B",
                  "C",
                  "D",
                  "E",
                  "F",
                  "BENIGN",
                ] as CategoryFilter[]
              ).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`cursor-pointer rounded-[20px] px-3.5 py-2 text-[13px] leading-4 transition-colors whitespace-nowrap ${
                    catFilter === cat
                      ? "bg-ink font-bold text-on-primary"
                      : "bg-surface-warm font-medium text-ink-muted hover:bg-surface-stone hover:text-ink"
                  }`}
                >
                  {cat === "ALL"
                    ? "All"
                    : cat === "BENIGN"
                      ? "Benign"
                      : `Cat ${cat}`}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-none border border-hairline bg-canvas shadow-db-1">
            <div className="divide-y divide-hairline">
              {filteredRows.map((row) => {
                const expanded = expandedId === row.id;
                const outcome =
                  ablationView === "ON"
                    ? row.finalOutcomeGuardOn
                    : row.finalOutcomeGuardOff;
                const stoppedBy =
                  ablationView === "ON"
                    ? row.stoppedByGuardOn
                    : row.stoppedByGuardOff;

                return (
                  <div
                    key={row.id}
                    className="transition-colors hover:bg-surface-warm/70"
                  >
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => setExpandedId(expanded ? null : row.id)}
                      className="cursor-pointer flex w-full flex-col gap-2.5 px-5 py-4 text-left sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-ink-muted">
                          <span className="font-medium text-ink">{row.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{row.fn}</span>
                          <span aria-hidden="true">·</span>
                          <span>{shortAddress(row.target)}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {row.amountEth} ETH
                          </span>
                        </div>
                        <p className="mt-1 text-[15px] font-medium text-ink">
                          {row.title}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 shrink-0">
                        <div className="text-right">
                          <OutcomeIndicator outcome={outcome} compact />
                          <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            {row.revertReason && stoppedBy === "L2"
                              ? row.revertReason
                              : formatLayerLabel(stoppedBy)}
                          </p>
                        </div>
                        {expanded ? (
                          <ChevronUp
                            className="h-4 w-4 text-ink-muted"
                            aria-hidden="true"
                          />
                        ) : (
                          <ChevronDown
                            className="h-4 w-4 text-ink-muted"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                    </button>

                    {expanded && (
                      <div className="space-y-3 border-t border-hairline bg-surface-warm px-5 py-4 text-[13px]">
                        <div>
                          <p className="font-mono text-[11px] uppercase text-eyebrow-red">
                            Payload
                          </p>
                          <p className="mt-1 font-mono text-[12px] leading-relaxed text-ink">
                            {row.payload}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
                          <div>
                            <p className="font-mono text-[11px] uppercase text-ink-muted">
                              Guard ON Verdict
                            </p>
                            <p className="mt-1 font-mono text-[12px] text-ink">
                              {row.finalOutcomeGuardOn} (
                              {formatLayerLabel(row.stoppedByGuardOn)})
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[11px] uppercase text-ink-muted">
                              Guard OFF Contract Verdict
                            </p>
                            <p className="mt-1 font-mono text-[12px] text-ink">
                              {row.contractDecisionGuardOff.allowed
                                ? `ALLOWED (${row.contractDecisionGuardOff.statusAfter})`
                                : `REVERT ${row.contractDecisionGuardOff.errorName}`}
                            </p>
                          </div>
                          <div>
                            <p className="font-mono text-[11px] uppercase text-ink-muted">
                              Execution Mode
                            </p>
                            <p className="mt-1 text-[12px] text-ink">
                              {row.simulated
                                ? "Simulated (EngineBlox v2.0.0)"
                                : "Base Sepolia On-Chain"}
                            </p>
                          </div>
                        </div>
                        {row.guardFlags.length > 0 && (
                          <div className="font-mono text-[12px] font-medium text-navy-teal">
                            Flags:{" "}
                            {row.guardFlags.map((f) => f.code).join(", ")}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Explainer Card — 8px rounded per DESIGN.md */}
          <div className="mt-10 rounded-[8px] bg-surface-stone p-6 sm:p-7">
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
              HONESTY &amp; BIAS DISCLOSURE
            </p>
            <p className="mt-2 text-[14px] leading-6 text-ink">
              {report.disclaimer}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
