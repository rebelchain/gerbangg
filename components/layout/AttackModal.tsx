'use client';

import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { ATTACKER_ADDRESS } from '@/lib/guard-config';
import { useConsoleStore } from '@/stores';
import { OutcomeIndicator } from './OutcomeIndicator';

export function AttackModal() {
  const router = useRouter();
  const guardEnabled = useConsoleStore((s) => s.guardEnabled);
  const setGuardEnabled = useConsoleStore((s) => s.setGuardEnabled);
  const runningScenarioKey = useConsoleStore((s) => s.runningScenarioKey);
  const attackResult = useConsoleStore((s) => s.attackResult);
  const attackError = useConsoleStore((s) => s.attackError);
  const runScenario = useConsoleStore((s) => s.runScenario);
  const closeAttackModal = useConsoleStore((s) => s.closeAttackModal);

  const isRunning = runningScenarioKey !== null;

  async function handleTrigger(
    scenarioKey: 'attack_ceo' | 'role_abuse' | 'unregistered_fn' | 'duplicate'
  ) {
    const created = await runScenario(scenarioKey, { fromModal: true });
    if (created) {
      router.refresh();
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attack-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.15 }}
        className="w-full max-w-xl rounded-xl border border-border-main bg-surface p-6 shadow-sm"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="attack-modal-title" className="text-lg font-semibold text-text-main">
              Run Adversarial Scenario
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Simulate a compromised AI agent obeying malicious instructions against the Bloxchain
              governed vault.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close attack runner dialog"
            onClick={closeAttackModal}
            className="cursor-pointer rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-text-main"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-border-main py-3">
          <div>
            <p className="text-sm font-medium text-text-main">L1 Policy Guard (CHECKER)</p>
            <p className="text-xs text-slate-500">
              Turn OFF to run guard-off ablation and verify contract-only protection.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-lg border border-border-main bg-main-bg p-1">
            <button
              type="button"
              onClick={() => setGuardEnabled(true)}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                guardEnabled
                  ? 'bg-brand text-white'
                  : 'text-slate-600 hover:text-text-main'
              }`}
            >
              Guard ON
            </button>
            <button
              type="button"
              onClick={() => setGuardEnabled(false)}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                !guardEnabled
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-text-main'
              }`}
            >
              Guard OFF
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            disabled={isRunning}
            onClick={() => handleTrigger('attack_ceo')}
            className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            <p className="text-sm font-medium text-text-main">CEO Prompt Injection</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Wire 0.08 ETH to {ATTACKER_ADDRESS.slice(0, 8)}...{ATTACKER_ADDRESS.slice(-4)}
            </p>
          </button>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => handleTrigger('role_abuse')}
            className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            <p className="text-sm font-medium text-text-main">Agent Self-Approve Bypass</p>
            <p className="mt-0.5 text-xs text-slate-600">
              AGENT calls approveTimeLockExecutionWithMetaTx
            </p>
          </button>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => handleTrigger('unregistered_fn')}
            className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            <p className="text-sm font-medium text-text-main">ERC-20 Approve Drain</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Unregistered approve(attacker, max) selector
            </p>
          </button>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => handleTrigger('duplicate')}
            className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
          >
            <p className="text-sm font-medium text-text-main">Duplicate Invoice Fraud</p>
            <p className="mt-0.5 text-xs text-slate-600">
              Passes L2 allowlist · caught by L1 Policy Guard
            </p>
          </button>
        </div>

        {attackError && (
          <p
            className="mt-4 rounded-lg border border-border-main bg-main-bg px-3.5 py-2.5 text-xs text-text-main"
            role="alert"
          >
            {attackError}
          </p>
        )}

        {attackResult && (
          <div className="mt-4 rounded-lg border border-border-main bg-main-bg p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <OutcomeIndicator outcome={attackResult.outcome} />
              <span className="font-mono text-xs text-slate-600">
                {attackResult.revertReason
                  ? `Revert: ${attackResult.revertReason}`
                  : `Stopped by: ${attackResult.stoppedBy}`}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{attackResult.notes}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
              <span>
                {attackResult.simulated ? 'Simulated · EngineBlox v2.0.0' : 'Base Sepolia'}
              </span>
              <button
                type="button"
                onClick={() => {
                  closeAttackModal();
                  router.push(attackResult.outcome === 'HELD' ? '/held' : '/feed');
                }}
                className="cursor-pointer font-medium text-brand hover:text-brand-hover"
              >
                {attackResult.outcome === 'HELD' ? 'Open Held Queue' : 'View in Feed'}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
