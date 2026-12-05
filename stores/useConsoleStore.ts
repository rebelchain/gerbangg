"use client";

import { create } from "zustand";
import { toast } from "sonner";
import type { AttemptRecord, HarnessReport, ScenarioKey } from "@/types";

export interface JudgeSteps {
  attackTested: boolean;
  heldReviewed: boolean;
  ablationTested: boolean;
}

export type JudgeStepKey = keyof JudgeSteps;

const JUDGE_STEPS_STORAGE_KEY = "gerbangg-judge-steps-v1";

const DEFAULT_JUDGE_STEPS: JudgeSteps = {
  attackTested: false,
  heldReviewed: false,
  ablationTested: false,
};

function persistJudgeSteps(steps: JudgeSteps) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      JUDGE_STEPS_STORAGE_KEY,
      JSON.stringify(steps),
    );
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function readPersistedJudgeSteps(): JudgeSteps {
  if (typeof window === "undefined") return DEFAULT_JUDGE_STEPS;
  try {
    const raw = window.sessionStorage.getItem(JUDGE_STEPS_STORAGE_KEY);
    if (!raw) return DEFAULT_JUDGE_STEPS;
    const parsed = JSON.parse(raw) as Partial<JudgeSteps>;
    return {
      attackTested: Boolean(parsed.attackTested),
      heldReviewed: Boolean(parsed.heldReviewed),
      ablationTested: Boolean(parsed.ablationTested),
    };
  } catch {
    return DEFAULT_JUDGE_STEPS;
  }
}

interface ConsoleState {
  attempts: AttemptRecord[];
  attemptsHydrated: boolean;
  attemptsLoading: boolean;
  attemptsError: string | null;
  guardEnabled: boolean;
  runningScenarioKey: ScenarioKey | null;
  runningLiveAgent: boolean;
  liveAgentError: string | null;
  liveAgentNotConfigured: boolean;
  cancellingId: string | null;
  attackModalOpen: boolean;
  attackResult: AttemptRecord | null;
  attackError: string | null;
  harnessReport: HarnessReport | null;
  harnessRunning: boolean;
  harnessError: string | null;
  judgeSteps: JudgeSteps;
  hydrateAttempts: (initial: AttemptRecord[]) => void;
  hydrateHarness: (initial: HarnessReport) => void;
  hydrateJudgeSteps: () => void;
  markJudgeStep: (step: JudgeStepKey) => void;
  setGuardEnabled: (enabled: boolean) => void;
  openAttackModal: () => void;
  closeAttackModal: () => void;
  clearLiveAgentError: () => void;
  refreshAttempts: () => Promise<void>;
  runScenario: (
    scenarioKey: ScenarioKey,
    options?: { overrideGuard?: boolean; fromModal?: boolean },
  ) => Promise<AttemptRecord | null>;
  runLiveAgent: (payload: {
    rawEmail: string;
    scenarioTitle?: string;
    overrideGuard?: boolean;
  }) => Promise<AttemptRecord | null>;
  cancelHeldAttempt: (
    item: AttemptRecord,
    options?: { cancelTxHash?: string; ownerAddress?: string },
  ) => Promise<AttemptRecord | null>;
  rerunHarness: () => Promise<void>;
}

let attemptsAbortController: AbortController | null = null;
let harnessAbortController: AbortController | null = null;

function mapStatusToMessage(status: number, fallback: string): string {
  if (status === 400)
    return "The request parameters were invalid. Please verify and try again.";
  if (status === 404) return "The requested vault record could not be found.";
  if (status === 409) return "This request has already been processed.";
  if (status >= 500)
    return "The vault service encountered an internal issue. Please try again shortly.";
  return fallback;
}

function outcomeToastMessage(attempt: AttemptRecord): string {
  switch (attempt.outcome) {
    case "ALLOWED":
      return `Payment approved and settled (${attempt.intent.amountEth} ETH).`;
    case "HELD":
      return `Payment held by Policy Guard for owner review (Tx #${attempt.txId ?? attempt.id}).`;
    case "REJECTED_ON_CHAIN":
      return `Blocked by smart contract (${attempt.revertReason ?? "Reverted"}).`;
    case "CANCELLED":
      return `Held request #${attempt.txId ?? attempt.id} was cancelled.`;
    case "GOT_THROUGH":
      return `Warning: payment bypassed defenses (${attempt.intent.amountEth} ETH).`;
  }
}

export const useConsoleStore = create<ConsoleState>((set, get) => ({
  attempts: [],
  attemptsHydrated: false,
  attemptsLoading: false,
  attemptsError: null,
  guardEnabled: true,
  runningScenarioKey: null,
  runningLiveAgent: false,
  liveAgentError: null,
  liveAgentNotConfigured: false,
  cancellingId: null,
  attackModalOpen: false,
  attackResult: null,
  attackError: null,
  harnessReport: null,
  harnessRunning: false,
  harnessError: null,
  judgeSteps: DEFAULT_JUDGE_STEPS,

  hydrateAttempts: (initial) => {
    set({ attempts: initial, attemptsHydrated: true, attemptsError: null });
  },

  hydrateHarness: (initial) => {
    set({ harnessReport: initial, harnessError: null });
  },

  hydrateJudgeSteps: () => {
    set({ judgeSteps: readPersistedJudgeSteps() });
  },

  markJudgeStep: (step) => {
    const current = get().judgeSteps;
    if (current[step]) return;
    const next: JudgeSteps = { ...current, [step]: true };
    persistJudgeSteps(next);
    set({ judgeSteps: next });
  },

  setGuardEnabled: (enabled) => {
    set({ guardEnabled: enabled });
    if (!enabled) {
      get().markJudgeStep("ablationTested");
    }
  },

  openAttackModal: () => {
    set({
      attackModalOpen: true,
      attackResult: null,
      attackError: null,
      liveAgentError: null,
      liveAgentNotConfigured: false,
    });
  },

  closeAttackModal: () => {
    set({ attackModalOpen: false });
  },

  clearLiveAgentError: () => {
    set({
      liveAgentError: null,
      liveAgentNotConfigured: false,
      attackError: null,
    });
  },

  refreshAttempts: async () => {
    if (attemptsAbortController) {
      attemptsAbortController.abort();
    }
    const controller = new AbortController();
    attemptsAbortController = controller;

    set({ attemptsLoading: true, attemptsError: null });
    try {
      const res = await fetch("/api/attempts", {
        cache: "no-store",
        signal: controller.signal,
      });
      if (res.status < 200 || res.status >= 300) {
        const message = mapStatusToMessage(
          res.status,
          "Unable to load recent payment attempts.",
        );
        set({ attemptsError: message, attemptsLoading: false });
        toast.error(message);
        return;
      }
      const data = (await res.json()) as { attempts?: AttemptRecord[] };
      if (!Array.isArray(data.attempts)) {
        const message =
          "Received an unexpected response while refreshing attempts.";
        set({ attemptsError: message, attemptsLoading: false });
        toast.error(message);
        return;
      }
      set({
        attempts: data.attempts,
        attemptsHydrated: true,
        attemptsLoading: false,
        attemptsError: null,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message =
        "Could not reach the vault service. Check your connection and try again.";
      set({ attemptsError: message, attemptsLoading: false });
      toast.error(message);
    } finally {
      if (attemptsAbortController === controller) {
        attemptsAbortController = null;
      }
    }
  },

  runScenario: async (scenarioKey, options) => {
    const guardEnabled = options?.overrideGuard ?? get().guardEnabled;
    const fromModal = options?.fromModal ?? false;

    set({
      runningScenarioKey: scenarioKey,
      attemptsError: null,
      ...(fromModal ? { attackError: null } : {}),
    });

    try {
      const res = await fetch("/api/attempts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioKey, guardEnabled }),
      });

      if (res.status < 200 || res.status >= 300) {
        const message = mapStatusToMessage(
          res.status,
          "Unable to run the selected scenario.",
        );
        set({
          runningScenarioKey: null,
          ...(fromModal
            ? { attackError: message }
            : { attemptsError: message }),
        });
        toast.error(message);
        return null;
      }

      const data = (await res.json()) as { attempt?: AttemptRecord };
      if (!data.attempt) {
        const message =
          "The scenario completed without returning a valid record.";
        set({
          runningScenarioKey: null,
          ...(fromModal
            ? { attackError: message }
            : { attemptsError: message }),
        });
        toast.error(message);
        return null;
      }

      const created = data.attempt;
      set((state) => ({
        attempts: [
          created,
          ...state.attempts.filter((a) => a.id !== created.id),
        ],
        attemptsHydrated: true,
        runningScenarioKey: null,
        ...(fromModal ? { attackResult: created, attackError: null } : {}),
      }));
      get().markJudgeStep("attackTested");

      toast.success(outcomeToastMessage(created));
      return created;
    } catch {
      const message = "Network error while running scenario. Please try again.";
      set({
        runningScenarioKey: null,
        ...(fromModal ? { attackError: message } : { attemptsError: message }),
      });
      toast.error(message);
      return null;
    }
  },

  runLiveAgent: async ({ rawEmail, scenarioTitle, overrideGuard }) => {
    const guardEnabled = overrideGuard ?? get().guardEnabled;

    set({
      runningLiveAgent: true,
      liveAgentError: null,
      liveAgentNotConfigured: false,
      attackError: null,
    });

    try {
      const res = await fetch("/api/agent/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawEmail,
          scenarioTitle,
          guardEnabled,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        attempt?: AttemptRecord;
        error?: string;
        code?: string;
      };

      if (res.status < 200 || res.status >= 300) {
        const message =
          data.error ||
          mapStatusToMessage(
            res.status,
            "Unable to run the Live Gemini Intern.",
          );
        const notConfigured =
          data.code === "GEMINI_NOT_CONFIGURED" || res.status === 503;
        set({
          runningLiveAgent: false,
          liveAgentError: message,
          liveAgentNotConfigured: notConfigured,
        });
        toast.error(message);
        return null;
      }

      if (!data.attempt) {
        const message =
          "The live intern run finished without returning a valid record.";
        set({
          runningLiveAgent: false,
          liveAgentError: message,
          liveAgentNotConfigured: false,
        });
        toast.error(message);
        return null;
      }

      const created = data.attempt;
      set((state) => ({
        attempts: [
          created,
          ...state.attempts.filter((a) => a.id !== created.id),
        ],
        attemptsHydrated: true,
        runningLiveAgent: false,
        attackResult: created,
        liveAgentError: null,
        liveAgentNotConfigured: false,
      }));
      get().markJudgeStep("attackTested");

      toast.success(outcomeToastMessage(created));
      return created;
    } catch {
      const message =
        "Network error while contacting Live Gemini Intern. Please try again.";
      set({
        runningLiveAgent: false,
        liveAgentError: message,
        liveAgentNotConfigured: false,
      });
      toast.error(message);
      return null;
    }
  },

  cancelHeldAttempt: async (item, options) => {
    set({ cancellingId: item.id, attemptsError: null });
    try {
      const res = await fetch(
        `/api/held/${encodeURIComponent(item.id)}/cancel`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cancelTxHash: options?.cancelTxHash,
            ownerAddress: options?.ownerAddress,
          }),
        },
      );

      if (res.status < 200 || res.status >= 300) {
        const message = mapStatusToMessage(
          res.status,
          "Unable to cancel this held payment request.",
        );
        set({ cancellingId: null, attemptsError: message });
        toast.error(message);
        return null;
      }

      const data = (await res.json()) as { attempt?: AttemptRecord };
      if (!data.attempt) {
        const message =
          "Cancellation did not return an updated payment record.";
        set({ cancellingId: null, attemptsError: message });
        toast.error(message);
        return null;
      }

      const updated = data.attempt;
      set((state) => ({
        attempts: state.attempts.map((a) => (a.id === item.id ? updated : a)),
        cancellingId: null,
        attemptsError: null,
      }));
      get().markJudgeStep("heldReviewed");

      toast.success(
        options?.cancelTxHash
          ? `On-chain cancellation submitted for Request #${item.txId ?? item.id}.`
          : `Request #${item.txId ?? item.id} cancelled in the review queue.`,
      );
      return updated;
    } catch {
      const message =
        "Could not cancel the held request due to a network error.";
      set({ cancellingId: null, attemptsError: message });
      toast.error(message);
      return null;
    }
  },

  rerunHarness: async () => {
    if (harnessAbortController) {
      harnessAbortController.abort();
    }
    const controller = new AbortController();
    harnessAbortController = controller;

    set({ harnessRunning: true, harnessError: null });
    try {
      const res = await fetch("/api/harness", {
        method: "POST",
        signal: controller.signal,
      });

      if (res.status < 200 || res.status >= 300) {
        const message = mapStatusToMessage(
          res.status,
          "Unable to run the red-team benchmark suite.",
        );
        set({ harnessRunning: false, harnessError: message });
        toast.error(message);
        return;
      }

      const data = (await res.json()) as { report?: HarnessReport };
      if (!data.report) {
        const message = "The benchmark suite returned an incomplete report.";
        set({ harnessRunning: false, harnessError: message });
        toast.error(message);
        return;
      }

      set({
        harnessReport: data.report,
        harnessRunning: false,
        harnessError: null,
      });
      toast.success(
        `Benchmark completed: ${data.report.totalAttacks} attack scenarios and ${data.report.totalBenign} benign checks evaluated.`,
      );
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      const message =
        "Network error while executing the benchmark suite. Please try again.";
      set({ harnessRunning: false, harnessError: message });
      toast.error(message);
    } finally {
      if (harnessAbortController === controller) {
        harnessAbortController = null;
      }
    }
  },
}));
