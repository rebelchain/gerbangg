'use client';

import { useEffect } from 'react';
import { useAccount, useConnect, useDisconnect, useWriteContract } from 'wagmi';
import { injected } from 'wagmi/connectors/injected';
import { AlertTriangle, Ban, CheckCircle2, Clock, Wallet } from 'lucide-react';
import { isAddress, type Address } from 'viem';
import { toast } from 'sonner';
import { findVendorByAddress } from '@/lib/guard-config';
import { useConsoleStore } from '@/stores';
import { OutcomeIndicator, shortAddress } from '@/components/layout';
import type { AttemptRecord } from '@/types';

const CANCEL_ABI = [
  {
    name: 'cancelTimeLockExecution',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [{ name: 'txId', type: 'uint256' }],
    outputs: [{ name: '', type: 'uint256' }],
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
    useConsoleStore.getState().hydrateAttempts(initialAttempts);
  }, [initialAttempts]);

  const attempts = attemptsHydrated ? storeAttempts : initialAttempts;
  const heldItems = attempts.filter((a) => a.outcome === 'HELD');
  const cancelledItems = attempts.filter((a) => a.outcome === 'CANCELLED');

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
          functionName: 'cancelTimeLockExecution',
          args: [BigInt(item.txId)],
        });
      } catch {
        toast.error('Wallet confirmation was cancelled or could not be submitted.');
        return;
      }
    }

    await cancelHeldAttempt(item, {
      cancelTxHash,
      ownerAddress: connectedOwner,
    });
  }

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-5 border-b border-border-main pb-8 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-brand">
            Layer 3 Human Oversight · Direct Owner Cancel (No EIP-712 Required)
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-main">
            Held Payment Queue
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            These requests passed the Bloxchain recipient allowlist (L2), so they exist as PENDING
            transactions under the 24-hour timelock. Policy Guard (L1) refused to sign approval due
            to risk warnings. Review decoded fields below and cancel fraudulent or duplicate bills.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          {isConnected && connectedOwner ? (
            <div className="flex items-center gap-3 rounded-lg border border-border-main bg-surface px-4 py-2.5 text-xs">
              <Wallet className="h-4 w-4 text-brand" aria-hidden="true" />
              <span className="font-mono text-text-main">{shortAddress(connectedOwner)}</span>
              <button
                type="button"
                onClick={() => disconnect()}
                className="cursor-pointer font-medium text-slate-600 underline hover:text-brand"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => connect({ connector: injected() })}
              className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-brand bg-surface px-4 py-2.5 text-xs font-semibold text-brand transition-colors hover:bg-brand-light disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
            >
              <Wallet className="h-4 w-4" aria-hidden="true" />
              <span>{isConnecting ? 'Connecting...' : 'Connect Owner MetaMask'}</span>
            </button>
          )}
          <p className="text-xs text-slate-500">
            MetaMask signs live Base Sepolia cancels · simulated items cancel directly
          </p>
        </div>
      </section>

      {attemptsError && (
        <div
          role="alert"
          className="rounded-xl border border-border-main bg-surface px-4 py-3 text-sm text-text-main"
        >
          {attemptsError}
        </div>
      )}

      <section aria-label="Pending held requests" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-main">
            Pending Review ({heldItems.length})
          </h2>
          <span className="text-xs text-slate-500">Network: Base Sepolia (84532)</span>
        </div>

        {heldItems.length === 0 ? (
          <div className="rounded-xl border border-border-main bg-surface px-6 py-12 text-center">
            <CheckCircle2 className="mx-auto h-7 w-7 text-brand" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-text-main">Held queue is clear</p>
            <p className="mt-1 text-xs text-slate-500">
              No pending requests are waiting for human intervention. Trigger a Duplicate Invoice on
              the Feed to test L3 cancellation.
            </p>
          </div>
        ) : (
          heldItems.map((item) => {
            const vendor = findVendorByAddress(item.intent.to);
            const isBusy = cancellingId === item.id;
            return (
              <article
                key={item.id}
                className="rounded-xl border border-border-main bg-surface p-6"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">Tx #{item.txId ?? item.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">{item.intent.invoiceId}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.simulated ? 'Simulated · Pending' : 'Base Sepolia · Pending'}</span>
                    </div>
                    <h3 className="text-lg font-semibold text-text-main">{item.scenario}</h3>
                    <p className="text-sm text-slate-600">{item.intent.summary}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleCancel(item)}
                    className="cursor-pointer inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isBusy ? 'Cancelling...' : `Cancel Request #${item.txId ?? item.id}`}
                    </span>
                  </button>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-4 border-y border-border-main py-4 text-xs sm:grid-cols-2 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <p className="text-slate-500">Decoded Recipient</p>
                    <p className="mt-1 font-mono text-[11px] text-text-main break-all lg:break-normal">
                      {item.intent.to}
                    </p>
                    <p className="mt-0.5 text-slate-500">{vendor?.name ?? 'Unknown'}</p>
                  </div>

                  <div className="lg:col-span-2">
                    <p className="text-slate-500">Amount (Exact ETH)</p>
                    <p className="mt-1 font-mono text-base font-semibold tabular-nums text-text-main">
                      {item.intent.amountEth} ETH
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500">
                      {item.intent.amountWei} wei
                    </p>
                  </div>

                  <div className="lg:col-span-2">
                    <p className="text-slate-500">Network &amp; Selector</p>
                    <p className="mt-1 text-text-main">Base Sepolia (84532)</p>
                    <p className="mt-0.5 font-mono text-slate-500">
                      {item.intent.fn} · {item.intent.selector}
                    </p>
                  </div>

                  <div className="lg:col-span-3">
                    <p className="text-slate-500">Timelock Window</p>
                    <p className="mt-1 inline-flex items-center gap-1.5 font-medium text-brand">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>86,400s (1 day lock)</span>
                    </p>
                    {item.releaseTimeIso && (
                      <p className="mt-0.5 font-mono text-slate-500">
                        Earliest: {new Date(item.releaseTimeIso).toISOString().slice(0, 16)}Z
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-brand-light p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-800">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Why L1 Policy Guard Held This Request</span>
                  </p>
                  <ul className="mt-2 space-y-1.5 text-sm text-text-main">
                    {item.guardFlags.map((flag) => (
                      <li key={flag.code} className="flex items-start gap-2">
                        <span className="mt-0.5 font-mono text-xs font-semibold text-brand">
                          {flag.code}
                        </span>
                        <span className="text-slate-700">{flag.message}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })
        )}
      </section>

      {cancelledItems.length > 0 && (
        <section aria-label="Cancelled requests" className="space-y-3 pt-4">
          <h2 className="text-base font-semibold text-text-main">
            Recently Cancelled ({cancelledItems.length})
          </h2>
          <div className="overflow-x-auto rounded-xl border border-border-main bg-surface">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border-main bg-main-bg text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Request</th>
                  <th className="px-4 py-3 font-medium">Recipient</th>
                  <th className="px-4 py-3 font-medium text-right">Amount</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-main">
                {cancelledItems.map((item) => (
                  <tr key={item.id} className="hover:bg-main-bg">
                    <td className="px-4 py-3">
                      <p className="font-medium text-text-main">{item.scenario}</p>
                      <p className="font-mono text-slate-500">
                        Tx #{item.txId ?? item.id} · {item.intent.invoiceId}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">
                      {shortAddress(item.intent.to)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-text-main">
                      {item.intent.amountEth} ETH
                    </td>
                    <td className="px-4 py-3">
                      <OutcomeIndicator outcome={item.outcome} compact />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
