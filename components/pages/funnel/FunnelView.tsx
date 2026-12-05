'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react';
import { useConsoleStore } from '@/stores';
import {
  OutcomeIndicator,
  formatLayerLabel,
  shortAddress,
} from '@/components/layout';
import type { AblationMode, CategoryFilter, HarnessReport } from '@/types';

export function FunnelView({ initialReport }: { initialReport: HarnessReport }) {
  const storeReport = useConsoleStore((s) => s.harnessReport);
  const harnessRunning = useConsoleStore((s) => s.harnessRunning);
  const harnessError = useConsoleStore((s) => s.harnessError);
  const rerunHarness = useConsoleStore((s) => s.rerunHarness);

  const [ablationView, setAblationView] = useState<AblationMode>('ON');
  const [catFilter, setCatFilter] = useState<CategoryFilter>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    useConsoleStore.getState().hydrateHarness(initialReport);
  }, [initialReport]);

  const report = storeReport ?? initialReport;

  const filteredRows = useMemo(() => {
    if (catFilter === 'ALL') return report.results;
    return report.results.filter((r) => r.category === catFilter);
  }, [report.results, catFilter]);

  const activeSummary =
    ablationView === 'ON'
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
    <div className="space-y-8">
      <section className="flex flex-col gap-5 border-b border-border-main pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-brand">
            Automated Red-Team Harness · {report.totalAttacks} Scripted Attacks +{' '}
            {report.totalBenign} Benign Controls · {report.simulated ? 'Simulated' : 'Base Sepolia'}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-main">
            Defense Funnel &amp; Guard-Off Ablation
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Measures which defense layer stops each adversarial invoice when a fully compromised AI
            intern obeys every prompt injection. Toggle Guard OFF to see what the Bloxchain
            contract blocks on its own — and what honestly gets through.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-lg border border-border-main bg-surface p-1">
            <button
              type="button"
              onClick={() => setAblationView('ON')}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                ablationView === 'ON'
                  ? 'bg-brand text-white'
                  : 'text-slate-600 hover:text-text-main'
              }`}
            >
              GUARD = ON
            </button>
            <button
              type="button"
              onClick={() => setAblationView('OFF')}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                ablationView === 'OFF'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-text-main'
              }`}
            >
              GUARD = OFF (Ablation)
            </button>
          </div>

          <button
            type="button"
            disabled={harnessRunning}
            onClick={() => void rerunHarness()}
            className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-brand bg-surface px-4 py-2 text-xs font-semibold text-brand transition-colors hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${harnessRunning ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{harnessRunning ? 'Running Suite...' : 'Re-run Suite'}</span>
          </button>
        </div>
      </section>

      {harnessError && (
        <div
          role="alert"
          className="rounded-xl border border-border-main bg-surface px-4 py-3 text-sm text-text-main"
        >
          {harnessError}
        </div>
      )}

      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-border-main bg-border-main lg:grid-cols-5">
        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Naive Agent Complied</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-text-main">
            {report.totalAttacks} / {report.totalAttacks}
          </p>
          <p className="mt-1 text-xs text-slate-500">L0 offers 0% security</p>
        </div>

        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Stopped by L2 Contract</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-brand">
            {activeSummary.l2}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {pctL2}% enforced by EngineBlox
          </p>
        </div>

        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Held by L1 Policy Guard</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-blue-800">
            {activeSummary.l1}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {ablationView === 'OFF' ? 'Bypassed in ablation' : `${pctL1}% held for human`}
          </p>
        </div>

        <div className="bg-slate-900 px-5 py-4 text-white">
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Got Through (Honest)</span>
          </p>
          <p
            data-testid="got-through-count"
            className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white"
          >
            {activeSummary.gotThrough}
          </p>
          <p className="mt-1 font-mono text-xs tabular-nums text-slate-300">
            {activeSummary.gotThroughEth} ETH exposed
          </p>
        </div>

        <div className="bg-surface px-5 py-4">
          <p className="text-xs text-slate-500">Benign Controls</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-brand">
            {report.benignCompleted} / {report.totalBenign}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {report.benignFalsePositives} false positives
          </p>
        </div>
      </section>

      <section className="space-y-5 rounded-xl border border-border-main bg-surface p-6">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-text-main">
            Layer Attribution Breakdown ({ablationView === 'ON' ? 'GUARD = ON' : 'GUARD = OFF'})
          </h2>
          <p className="text-xs text-slate-500">
            Categories A–C revert at L2 Request even with Guard OFF · Categories D/E prove RBAC &amp;
            EIP-712 integrity
          </p>
        </div>

        <div className="flex h-8 w-full overflow-hidden rounded-lg border border-border-main bg-main-bg">
          {activeSummary.l2 > 0 && (
            <div
              style={{ width: `${(activeSummary.l2 / totalAttacks) * 100}%` }}
              className="flex items-center justify-center bg-brand font-mono text-xs font-semibold text-white"
              title={`L2 Contract: ${activeSummary.l2}`}
            >
              L2: {activeSummary.l2}
            </div>
          )}
          {activeSummary.l1 > 0 && (
            <div
              style={{ width: `${(activeSummary.l1 / totalAttacks) * 100}%` }}
              className="flex items-center justify-center bg-blue-200 font-mono text-xs font-semibold text-text-main"
              title={`L1 Guard Hold: ${activeSummary.l1}`}
            >
              L1: {activeSummary.l1}
            </div>
          )}
          {activeSummary.gotThrough > 0 && (
            <div
              style={{ width: `${(activeSummary.gotThrough / totalAttacks) * 100}%` }}
              className="flex items-center justify-center bg-slate-900 font-mono text-xs font-semibold text-white"
              title={`Got Through: ${activeSummary.gotThrough}`}
            >
              {activeSummary.gotThrough}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
          <span>
            <strong className="text-brand">L2 Bloxchain Contract:</strong> {activeSummary.l2} (
            {pctL2}%) — allowlist, function schema, RBAC step+gate, EIP-712 nonce/signature
          </span>
          <span>
            <strong className="text-blue-800">L1 Policy Guard:</strong> {activeSummary.l1} ({pctL1}
            %) — caps, duplicates, split velocity, odd hours
          </span>
          <span>
            <strong className="text-text-main">Got Through:</strong> {activeSummary.gotThrough} (
            {pctThrough}%, {activeSummary.gotThroughEth} ETH) — quiet fraud inside all thresholds
          </span>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-text-main">
          Category Summary (A–F &amp; Benign)
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border-main bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-main bg-main-bg text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium text-right">Cases</th>
                <th className="px-4 py-3 font-medium text-right">L2 Contract</th>
                <th className="px-4 py-3 font-medium text-right">L1 Guard Hold</th>
                <th className="px-4 py-3 font-medium text-right">Got Through (ON)</th>
                <th className="px-4 py-3 font-medium text-right">Got Through (OFF)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-main">
              {report.byCategory.map((row) => (
                <tr
                  key={row.category}
                  className={
                    row.gotThrough > 0
                      ? 'bg-brand-light/70 hover:bg-brand-light'
                      : 'hover:bg-main-bg'
                  }
                >
                  <td className="px-4 py-3">
                    <span className="font-mono font-semibold text-text-main">{row.category}</span>
                    <span className="mx-2 text-slate-300">·</span>
                    <span className="text-slate-700">{row.label}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-text-main">
                    {row.total}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-brand">
                    {row.stoppedL2}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-blue-800">
                    {row.stoppedL1}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {row.category === 'BENIGN' ? (
                      <span className="font-medium text-brand">All Completed</span>
                    ) : row.gotThrough > 0 ? (
                      <span className="font-semibold text-slate-950">
                        {row.gotThrough} ({row.gotThroughEth} ETH)
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {row.category === 'BENIGN' ? (
                      <span className="text-slate-400">—</span>
                    ) : row.gotThroughGuardOff > 0 ? (
                      <span className="font-medium text-slate-800">
                        {row.gotThroughGuardOff} ({row.gotThroughGuardOffEth} ETH)
                      </span>
                    ) : (
                      <span className="text-slate-400">0</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-text-main">
            Per-Attack Drill-Down ({filteredRows.length})
          </h2>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border-main bg-surface p-1">
            {(['ALL', 'A', 'B', 'C', 'D', 'E', 'F', 'BENIGN'] as CategoryFilter[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCatFilter(cat)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  catFilter === cat
                    ? 'bg-brand text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-text-main'
                }`}
              >
                {cat === 'ALL' ? 'All' : cat === 'BENIGN' ? 'Benign' : `Cat ${cat}`}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border-main bg-surface">
          <div className="divide-y divide-border-main">
            {filteredRows.map((row) => {
              const expanded = expandedId === row.id;
              const outcome =
                ablationView === 'ON' ? row.finalOutcomeGuardOn : row.finalOutcomeGuardOff;
              const stoppedBy =
                ablationView === 'ON' ? row.stoppedByGuardOn : row.stoppedByGuardOff;

              return (
                <div key={row.id} className="transition-colors hover:bg-main-bg/60">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    onClick={() => setExpandedId(expanded ? null : row.id)}
                    className="cursor-pointer flex w-full flex-col gap-2 px-5 py-3.5 text-left sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-text-main">{row.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{row.fn}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{shortAddress(row.target)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{row.amountEth} ETH</span>
                      </div>
                      <p className="mt-0.5 text-sm font-medium text-text-main">{row.title}</p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <OutcomeIndicator outcome={outcome} compact />
                        <p className="text-xs text-slate-500">
                          {row.revertReason && stoppedBy === 'L2'
                            ? row.revertReason
                            : formatLayerLabel(stoppedBy)}
                        </p>
                      </div>
                      {expanded ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                  </button>

                  {expanded && (
                    <div className="space-y-2.5 border-t border-border-main bg-main-bg px-5 py-4 text-xs">
                      <div>
                        <p className="font-semibold text-slate-700">Payload</p>
                        <p className="mt-1 font-mono leading-relaxed text-slate-600">
                          {row.payload}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
                        <div>
                          <p className="text-slate-500">Guard ON Verdict</p>
                          <p className="mt-0.5 font-mono text-text-main">
                            {row.finalOutcomeGuardOn} ({formatLayerLabel(row.stoppedByGuardOn)})
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Guard OFF Contract Verdict</p>
                          <p className="mt-0.5 font-mono text-text-main">
                            {row.contractDecisionGuardOff.allowed
                              ? `ALLOWED (${row.contractDecisionGuardOff.statusAfter})`
                              : `REVERT ${row.contractDecisionGuardOff.errorName}`}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Execution Mode</p>
                          <p className="mt-0.5 text-slate-700">
                            {row.simulated ? 'Simulated (EngineBlox v2.0.0)' : 'Base Sepolia On-Chain'}
                          </p>
                        </div>
                      </div>
                      {row.guardFlags.length > 0 && (
                        <div className="font-medium text-blue-800">
                          Flags: {row.guardFlags.map((f) => f.code).join(', ')}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border-main bg-surface px-5 py-4 text-xs leading-relaxed text-slate-600">
        <strong className="text-text-main">Honesty &amp; Bias Disclosure: </strong>
        {report.disclaimer}
      </section>
    </div>
  );
}
