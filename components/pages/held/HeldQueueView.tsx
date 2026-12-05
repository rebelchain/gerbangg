"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useAccount, useConnect, useDisconnect, useWriteContract } from "wagmi";
import { injected } from "wagmi/connectors/injected";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  Wallet,
} from "lucide-react";
import { isAddress, type Address } from "viem";
import { toast } from "sonner";
import { findVendorByAddress } from "@/lib/guard-config";
import { useConsoleStore } from "@/stores";
import { OutcomeIndicator, shortAddress } from "@/components/layout";
import type { AttemptRecord } from "@/types";

const CANCEL_ABI = [
  {
    name: "cancelTimeLockExecution",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [{ name: "txId", type: "uint256" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export function HeldQueueView({
  initialAttempts,
  accountAddress,
}: {
  initialAttempts: AttemptRecord[];
  accountAddress: string;
}) {
  const storeAttempts = useConsoleStore((s) => s.attempts);
  const attemptsHydrated = useConsoleStore((s) => s.attemptsHydrated);
  const cancellingId = useConsoleStore((s) => s.cancellingId);
  const attemptsError = useConsoleStore((s) => s.attemptsError);
  const cancelHeldAttempt = useConsoleStore((s) => s.cancelHeldAttempt);

  const { address: connectedOwner, isConnected } = useAccount();
  const { connect, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { writeContractAsync } = useWriteContract();

  useEffect(() => {
    const store = useConsoleStore.getState();
    store.hydrateAttempts(initialAttempts);
    store.markJudgeStep("heldReviewed");
  }, [initialAttempts]);

  const attempts = attemptsHydrated ? storeAttempts : initialAttempts;
  const heldItems = attempts.filter((a) => a.outcome === "HELD");
  const cancelledItems = attempts.filter((a) => a.outcome === "CANCELLED");

  async function handleCancel(item: AttemptRecord) {
    let cancelTxHash: string | undefined;

    if (
      !item.simulated &&
      isConnected &&
      isAddress(accountAddress) &&
      item.txId &&
      /^\d+$/.test(item.txId)
    ) {
      try {
        cancelTxHash = await writeContractAsync({
          address: accountAddress as Address,
          abi: CANCEL_ABI,
          functionName: "cancelTimeLockExecution",
          args: [BigInt(item.txId)],
        });
      } catch {
        toast.error(
          "Wallet confirmation was cancelled or could not be submitted.",
        );
        return;
      }
    }

    await cancelHeldAttempt(item, {
      cancelTxHash,
      ownerAddress: connectedOwner,
    });
  }

  return (
    <div>
      {/* BAND 1 — WHITE HERO */}
      <section className="bg-canvas py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="font-mono text-[13px] uppercase tracking-[0.05em] text-eyebrow-red">
                LAYER 3 HUMAN OVERSIGHT · DIRECT OWNER CANCEL (NO EIP-712
                REQUIRED)
              </p>
              <h1 className="mt-3 text-[36px] font-medium leading-[1.16] tracking-[-0.01em] sm:text-[44px] sm:leading-[52px]">
                <span className="text-brand-red">Review before settle.</span>{" "}
                <span className="text-ink">Held Payment Queue</span>
              </h1>
              <p className="mt-4 text-[17px] leading-[26px] text-ink-muted">
                These requests passed the Bloxchain recipient allowlist (L2), so
                they exist as{" "}
                <span className="font-mono text-ink">PENDING</span> transactions
                under the 24-hour timelock. Policy Guard (L1) refused to sign
                approval due to risk warnings. Review decoded fields below and
                cancel fraudulent or duplicate bills.
              </p>
            </div>

            <div className="flex flex-col items-start gap-2.5 lg:items-end shrink-0">
              {isConnected && connectedOwner ? (
                <div className="flex h-[50px] items-center gap-4 rounded-none border border-hairline bg-surface-warm px-5 text-[14px]">
                  <Wallet className="h-4 w-4 text-success" aria-hidden="true" />
                  <span className="font-mono text-ink">
                    {shortAddress(connectedOwner)}
                  </span>
                  <button
                    type="button"
                    onClick={() => disconnect()}
                    className="cursor-pointer font-medium text-link hover:underline"
                  >
                    Disconnect
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={() => connect({ connector: injected() })}
                  className="cursor-pointer inline-flex h-[50px] items-center gap-2.5 rounded-none bg-ink px-6 text-[16px] font-medium leading-4 text-on-primary transition-colors hover:bg-navy-teal disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isConnecting ? "Connecting..." : "Connect Owner MetaMask"}
                  </span>
                </button>
              )}
              <p className="font-mono text-[11px] uppercase text-ink-muted">
                MetaMask signs live Base Sepolia cancels · simulated items
                cancel directly
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2 — DEEP NAVY TIMELOCK SUMMARY STRIP */}
      <section
        aria-label="Timelock queue metrics"
        className="bg-navy-deep py-12"
      >
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div className="rounded-none bg-navy-card p-6">
              <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-coral-soft">
                PENDING HUMAN REVIEW
              </p>
              <p className="mt-2 font-mono text-[40px] leading-[44px] tabular-nums text-coral">
                {heldItems.length}
              </p>
              <p className="mt-2 text-[13px] text-ink-pale">
                Flagged by Policy Guard · awaiting Owner cancel
              </p>
            </div>

            <div className="rounded-none bg-navy-card p-6">
              <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-coral-soft">
                MANDATORY TIMELOCK WINDOW
              </p>
              <p className="mt-2 font-mono text-[40px] leading-[44px] tabular-nums text-mint">
                86,400s
              </p>
              <p className="mt-2 text-[13px] text-ink-pale">
                24-hour on-chain review buffer before execution
              </p>
            </div>

            <div className="rounded-none bg-navy-card p-6">
              <p className="font-mono text-[12px] uppercase tracking-[0.04em] text-coral-soft">
                CANCELLED BY OWNER
              </p>
              <p className="mt-2 font-mono text-[40px] leading-[44px] tabular-nums text-on-primary">
                {cancelledItems.length}
              </p>
              <p className="mt-2 text-[13px] text-ink-pale">
                Blocked permanently via cancelTimeLockExecution
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 3 — WARM PAPER HELD QUEUE */}
      <section
        aria-label="Pending held requests"
        className="bg-surface-warm py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          {attemptsError && (
            <div
              role="alert"
              className="mb-6 rounded-none border border-eyebrow-red bg-canvas px-5 py-4 text-[14px] text-ink"
            >
              {attemptsError}
            </div>
          )}

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
                ACTIVE TIMELOCK QUEUE
              </p>
              <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink">
                Pending Review ({heldItems.length})
              </h2>
            </div>
            <span className="font-mono text-[12px] uppercase text-ink-muted">
              NETWORK: BASE SEPOLIA (84532)
            </span>
          </div>

          <div className="mt-6 space-y-5">
            {heldItems.length === 0 ? (
              <div className="rounded-none border border-hairline bg-canvas px-6 py-16 text-center shadow-db-1">
                <CheckCircle2
                  className="mx-auto h-8 w-8 text-success"
                  aria-hidden="true"
                />
                <p className="mt-4 text-[20px] font-medium text-ink">
                  Held queue is clear
                </p>
                <p className="mx-auto mt-2 max-w-lg text-[14px] leading-5 text-ink-muted">
                  No pending requests are waiting for human intervention.
                  Trigger a Duplicate Invoice on the Feed to test L3
                  cancellation.
                </p>
                <Link
                  href="/feed"
                  className="cursor-pointer mt-6 inline-flex h-10 items-center gap-2 rounded-none bg-ink px-6 text-[14px] font-medium text-on-primary transition-colors hover:bg-navy-teal"
                >
                  <span>Return to Live Feed</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              heldItems.map((item) => {
                const vendor = findVendorByAddress(item.intent.to);
                const isBusy = cancellingId === item.id;
                return (
                  <article
                    key={item.id}
                    className="rounded-none border border-hairline bg-canvas p-6 sm:p-7 shadow-db-1"
                  >
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="font-mono text-[12px] font-medium text-ink">
                            Tx #{item.txId ?? item.id}
                          </span>
                          <span className="font-mono text-[12px] text-ink-muted">
                            {item.intent.invoiceId}
                          </span>
                          {!item.simulated ? (
                            <span className="inline-flex items-center rounded-[11px] bg-mint px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase text-ink">
                              BASE SEPOLIA · PENDING
                            </span>
                          ) : (
                            <span className="font-mono text-[11px] uppercase text-ink-muted">
                              SIMULATED · PENDING
                            </span>
                          )}
                        </div>
                        <h3 className="text-[24px] font-medium leading-8 text-ink">
                          {item.scenario}
                        </h3>
                        <p className="text-[14px] leading-5 text-ink-muted">
                          {item.intent.summary}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCancel(item)}
                        className="cursor-pointer inline-flex h-[46px] items-center justify-center gap-2 rounded-none bg-primary px-6 text-[15px] font-medium text-on-primary transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                      >
                        <Ban className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isBusy
                            ? "Cancelling..."
                            : `Cancel Request #${item.txId ?? item.id}`}
                        </span>
                      </button>
                    </div>

                    <div className="mt-6 grid grid-cols-1 gap-5 border-y border-hairline py-5 sm:grid-cols-2 lg:grid-cols-12">
                      <div className="lg:col-span-5">
                        <p className="font-mono text-[11px] uppercase text-ink-muted">
                          Decoded Recipient
                        </p>
                        <p className="mt-1.5 font-mono text-[12px] text-ink break-all lg:break-normal">
                          {item.intent.to}
                        </p>
                        <p className="mt-0.5 text-[13px] text-ink-muted">
                          {vendor?.name ?? "Unknown"}
                        </p>
                      </div>

                      <div className="lg:col-span-2">
                        <p className="font-mono text-[11px] uppercase text-ink-muted">
                          Amount (Exact ETH)
                        </p>
                        <p className="mt-1.5 font-mono text-[18px] font-medium tabular-nums text-ink">
                          {item.intent.amountEth} ETH
                        </p>
                        <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                          {item.intent.amountWei} wei
                        </p>
                      </div>

                      <div className="lg:col-span-2">
                        <p className="font-mono text-[11px] uppercase text-ink-muted">
                          Network &amp; Selector
                        </p>
                        <p className="mt-1.5 text-[13px] text-ink">
                          Base Sepolia (84532)
                        </p>
                        <p className="mt-0.5 font-mono text-[12px] text-ink-muted">
                          {item.intent.fn} · {item.intent.selector}
                        </p>
                      </div>

                      <div className="lg:col-span-3">
                        <p className="font-mono text-[11px] uppercase text-ink-muted">
                          Timelock Window
                        </p>
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-navy-teal">
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>86,400s (1 day lock)</span>
                        </p>
                        {item.releaseTimeIso && (
                          <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                            Earliest:{" "}
                            {new Date(item.releaseTimeIso)
                              .toISOString()
                              .slice(0, 16)}
                            Z
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 rounded-[8px] bg-surface-ice p-5">
                      <p className="flex items-center gap-2 font-mono text-[12px] font-medium uppercase tracking-[0.04em] text-eyebrow-red">
                        <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        <span>Why L1 Policy Guard Held This Request</span>
                      </p>
                      <ul className="mt-3 space-y-2 text-[14px] leading-5 text-ink">
                        {item.guardFlags.map((flag) => (
                          <li
                            key={flag.code}
                            className="flex flex-col gap-0.5 sm:flex-row sm:gap-2.5"
                          >
                            <span className="font-mono text-[12px] font-medium text-eyebrow-red shrink-0">
                              {flag.code}
                            </span>
                            <span className="text-ink">{flag.message}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* BAND 4 — WHITE RECENTLY CANCELLED */}
      {cancelledItems.length > 0 && (
        <section
          aria-label="Cancelled requests"
          className="bg-canvas py-14 sm:py-16"
        >
          <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
              OWNER INTERVENTION LOG
            </p>
            <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink">
              Recently Cancelled ({cancelledItems.length})
            </h2>

            <div className="mt-6 overflow-x-auto rounded-none border border-hairline bg-canvas shadow-db-1">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-hairline bg-surface-warm font-mono text-[11px] uppercase text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 font-medium">Request</th>
                    <th className="px-5 py-3.5 font-medium">Recipient</th>
                    <th className="px-5 py-3.5 font-medium text-right">
                      Amount
                    </th>
                    <th className="px-5 py-3.5 font-medium">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {cancelledItems.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-surface-warm"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-ink">{item.scenario}</p>
                        <p className="mt-0.5 font-mono text-[12px] text-ink-muted">
                          Tx #{item.txId ?? item.id} · {item.intent.invoiceId}
                        </p>
                      </td>
                      <td className="px-5 py-4 font-mono text-[12px] text-ink">
                        {shortAddress(item.intent.to)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono tabular-nums text-ink">
                        {item.intent.amountEth} ETH
                      </td>
                      <td className="px-5 py-4">
                        <OutcomeIndicator outcome={item.outcome} compact />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
