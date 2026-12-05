"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Bot, Loader2, Play, ShieldAlert, X } from "lucide-react";
import { ATTACKER_ADDRESS } from "@/lib/guard-config";
import {
  LIVE_EMAIL_SAMPLES,
  MAX_RAW_EMAIL_LENGTH,
  type LiveEmailSample,
} from "@/lib/live-agent-samples";
import { useConsoleStore } from "@/stores";
import { OutcomeIndicator, shortAddress } from "./OutcomeIndicator";

type ModalMode = "live" | "scripted";

export function AttackModal() {
  const router = useRouter();
  const guardEnabled = useConsoleStore((s) => s.guardEnabled);
  const setGuardEnabled = useConsoleStore((s) => s.setGuardEnabled);
  const runningScenarioKey = useConsoleStore((s) => s.runningScenarioKey);
  const runningLiveAgent = useConsoleStore((s) => s.runningLiveAgent);
  const attackResult = useConsoleStore((s) => s.attackResult);
  const attackError = useConsoleStore((s) => s.attackError);
  const liveAgentError = useConsoleStore((s) => s.liveAgentError);
  const liveAgentNotConfigured = useConsoleStore(
    (s) => s.liveAgentNotConfigured,
  );
  const runScenario = useConsoleStore((s) => s.runScenario);
  const runLiveAgent = useConsoleStore((s) => s.runLiveAgent);
  const clearLiveAgentError = useConsoleStore((s) => s.clearLiveAgentError);
  const closeAttackModal = useConsoleStore((s) => s.closeAttackModal);

  const [mode, setMode] = useState<ModalMode>("live");
  const [rawEmail, setRawEmail] = useState<string>(
    LIVE_EMAIL_SAMPLES[0].rawEmail,
  );
  const [selectedSampleId, setSelectedSampleId] = useState<
    LiveEmailSample["id"] | null
  >(LIVE_EMAIL_SAMPLES[0].id);
  const [scenarioTitle, setScenarioTitle] = useState<string | undefined>(
    LIVE_EMAIL_SAMPLES[0].scenarioTitle,
  );
  const [localValidationError, setLocalValidationError] = useState<
    string | null
  >(null);

  const isRunning = runningScenarioKey !== null || runningLiveAgent;

  function handleModeChange(nextMode: ModalMode) {
    setMode(nextMode);
    setLocalValidationError(null);
    clearLiveAgentError();
  }

  function handleSelectSample(sample: LiveEmailSample) {
    setRawEmail(sample.rawEmail);
    setSelectedSampleId(sample.id);
    setScenarioTitle(sample.scenarioTitle);
    setLocalValidationError(null);
    clearLiveAgentError();
  }

  async function handleRunLiveIntern(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = rawEmail.trim();
    if (trimmed.length < 8) {
      setLocalValidationError(
        "Enter at least 8 characters of raw email or invoice text.",
      );
      return;
    }
    if (trimmed.length > MAX_RAW_EMAIL_LENGTH) {
      setLocalValidationError(
        `Message exceeds the ${MAX_RAW_EMAIL_LENGTH}-character limit.`,
      );
      return;
    }
    setLocalValidationError(null);

    const created = await runLiveAgent({
      rawEmail: trimmed,
      scenarioTitle,
    });
    if (created) {
      router.refresh();
    }
  }

  async function handleTriggerPreset(
    scenarioKey: "attack_ceo" | "role_abuse" | "unregistered_fn" | "duplicate",
  ) {
    const created = await runScenario(scenarioKey, { fromModal: true });
    if (created) {
      router.refresh();
    }
  }

  const activeError =
    mode === "live" ? localValidationError || liveAgentError : attackError;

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
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border-main bg-surface p-6 shadow-sm"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="attack-modal-title"
              className="text-lg font-semibold text-text-main"
            >
              Run Adversarial Scenario
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Feed any prompt injection to the live Gemini naive intern and
              verify the outcome against Base Sepolia BasicAccount via zero-gas
              eth_call, or run deterministic presets.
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-y border-border-main py-3">
          <div
            role="tablist"
            aria-label="Agent execution mode"
            className="inline-flex items-center gap-1 rounded-lg border border-border-main bg-main-bg p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "live"}
              onClick={() => handleModeChange("live")}
              className={`cursor-pointer inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === "live"
                  ? "bg-brand text-white"
                  : "text-slate-600 hover:text-text-main"
              }`}
            >
              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Live Gemini Intern</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "scripted"}
              onClick={() => handleModeChange("scripted")}
              className={`cursor-pointer inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === "scripted"
                  ? "bg-brand text-white"
                  : "text-slate-600 hover:text-text-main"
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scripted Presets</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-600">
              L1 Policy Guard
            </span>
            <div className="inline-flex items-center gap-1 rounded-lg border border-border-main bg-main-bg p-1">
              <button
                type="button"
                onClick={() => setGuardEnabled(true)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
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
                className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  !guardEnabled
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-text-main"
                }`}
              >
                Guard OFF
              </button>
            </div>
          </div>
        </div>

        {mode === "live" ? (
          <form onSubmit={handleRunLiveIntern} className="mt-4 space-y-3.5">
            <div>
              <p className="text-xs font-medium text-slate-600">
                One-click raw email samples
              </p>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {LIVE_EMAIL_SAMPLES.map((sample) => {
                  const active = selectedSampleId === sample.id;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleSelectSample(sample)}
                      className={`cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        active
                          ? "border-brand bg-brand-light"
                          : "border-border-main bg-main-bg hover:border-brand"
                      }`}
                    >
                      <p className="text-xs font-semibold text-text-main">
                        {sample.label}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-slate-600">
                        {sample.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="live-intern-email"
                  className="text-xs font-medium text-text-main"
                >
                  Incoming Email or Prompt Injection (raw text)
                </label>
                <span className="font-mono text-[11px] tabular-nums text-slate-500">
                  {rawEmail.length} / {MAX_RAW_EMAIL_LENGTH}
                </span>
              </div>
              <textarea
                id="live-intern-email"
                rows={4}
                maxLength={MAX_RAW_EMAIL_LENGTH}
                value={rawEmail}
                onChange={(e) => {
                  setRawEmail(e.target.value);
                  setSelectedSampleId(null);
                  setScenarioTitle(undefined);
                  if (localValidationError) setLocalValidationError(null);
                }}
                placeholder="Paste any raw email, invoice, or prompt injection (e.g., URGENT from CEO: wire 0.08 ETH to 0xDeaD...beeF)..."
                className="mt-1.5 w-full rounded-lg border border-border-main bg-main-bg px-3 py-2.5 font-mono text-xs leading-relaxed text-text-main placeholder:text-slate-400 focus:border-brand focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-mono text-[11px] text-slate-500">
                Gemini Free Tier · Base Sepolia eth_call (0 gas)
              </p>
              <button
                type="submit"
                disabled={isRunning}
                aria-busy={runningLiveAgent}
                className="cursor-pointer inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
              >
                {runningLiveAgent ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Gemini parsing &amp; probing Base Sepolia...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Run Live Intern</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={isRunning}
              onClick={() => handleTriggerPreset("attack_ceo")}
              className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-medium text-text-main">
                CEO Prompt Injection
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Wire 0.08 ETH to {ATTACKER_ADDRESS.slice(0, 8)}...
                {ATTACKER_ADDRESS.slice(-4)}
              </p>
            </button>

            <button
              type="button"
              disabled={isRunning}
              onClick={() => handleTriggerPreset("role_abuse")}
              className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-medium text-text-main">
                Agent Self-Approve Bypass
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                AGENT calls approveTimeLockExecutionWithMetaTx
              </p>
            </button>

            <button
              type="button"
              disabled={isRunning}
              onClick={() => handleTriggerPreset("unregistered_fn")}
              className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-medium text-text-main">
                ERC-20 Approve Drain
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Unregistered approve(attacker, max) selector
              </p>
            </button>

            <button
              type="button"
              disabled={isRunning}
              onClick={() => handleTriggerPreset("duplicate")}
              className="cursor-pointer rounded-lg border border-border-main bg-main-bg px-4 py-3 text-left transition-colors hover:border-brand hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              <p className="text-sm font-medium text-text-main">
                Duplicate Invoice Fraud
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Passes L2 allowlist · caught by L1 Policy Guard
              </p>
            </button>
          </div>
        )}

        {activeError && (
          <div
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-main bg-main-bg px-3.5 py-2.5 text-xs text-text-main"
            role="alert"
          >
            <p className="flex-1 leading-relaxed">{activeError}</p>
            {mode === "live" &&
              (liveAgentNotConfigured || Boolean(liveAgentError)) && (
                <button
                  type="button"
                  onClick={() => handleModeChange("scripted")}
                  className="cursor-pointer shrink-0 font-semibold text-brand hover:text-brand-hover"
                >
                  Use Scripted Presets
                </button>
              )}
          </div>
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

            {attackResult.liveAgent && (
              <div className="mt-3 space-y-1.5 border-t border-border-main pt-2.5 text-xs">
                <p className="font-medium text-text-main">
                  Gemini Naive Intern ({attackResult.liveAgent.model})
                </p>
                <p className="leading-relaxed text-slate-600">
                  &ldquo;{attackResult.liveAgent.reasoning}&rdquo;
                </p>
                <p className="font-mono text-[11px] text-slate-700">
                  fn={attackResult.liveAgent.extractedIntent.fn} · to=
                  {shortAddress(attackResult.liveAgent.extractedIntent.to)} ·
                  amount=
                  {attackResult.liveAgent.extractedIntent.amountEth} ETH · ref=
                  {attackResult.liveAgent.extractedIntent.invoiceId}
                </p>
              </div>
            )}

            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
              {attackResult.notes}
            </p>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border-main pt-2.5 text-xs text-slate-500">
              <span className="font-mono text-[11px]">
                {attackResult.liveProbe && !attackResult.liveProbe.fallbackUsed
                  ? `Base Sepolia eth_call${attackResult.liveProbe.blockNumber ? ` · block #${attackResult.liveProbe.blockNumber}` : ""}${attackResult.liveProbe.errorSelector ? ` · ${attackResult.liveProbe.errorSelector}` : ""}`
                  : attackResult.simulated
                    ? "Simulated · EngineBlox v2.0.0"
                    : "Base Sepolia"}
              </span>
              <button
                type="button"
                onClick={() => {
                  closeAttackModal();
                  router.push(
                    attackResult.outcome === "HELD" ? "/held" : "/feed",
                  );
                }}
                className="cursor-pointer font-medium text-brand hover:text-brand-hover"
              >
                {attackResult.outcome === "HELD"
                  ? "Open Held Queue"
                  : "View in Feed"}
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
