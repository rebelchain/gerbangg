'use client';

import { ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { explorerAddressUrl } from '@/lib/chains';
import type { PolicySnapshot } from '@/types';

export function PolicyView({ policy }: { policy: PolicySnapshot }) {
  return (
    <div className="space-y-8">
      <section className="border-b border-border-main pb-8">
        <p className="text-xs font-medium text-brand">
          Read-Only Vault Policy · Official CreateX Catalog ({policy.catalogId})
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-text-main">
          On-Chain Governance &amp; Policy Rules
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          All protocol addresses below are loaded directly from{' '}
          <span className="font-mono text-text-main">@bloxchain/contracts@2.0.0</span>{' '}
          official-deployed-addresses.json for Base Sepolia (84532). Never hard-coded.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border border-border-main bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-text-main">
            <ShieldCheck className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Registered Payment Schema</span>
          </h2>
          <span className="font-mono text-xs text-slate-500">
            Timelock: {policy.timelockPeriodSec.toLocaleString()}s (1 day)
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 border-y border-border-main py-4 text-xs sm:grid-cols-3">
          <div>
            <p className="text-slate-500">Function Signature</p>
            <p className="mt-1 font-mono text-sm font-medium text-text-main">
              {policy.actionSchema.signature}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Execution Selector</p>
            <p className="mt-1 font-mono text-sm font-semibold text-brand">
              {policy.actionSchema.selector}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Operation Type</p>
            <p className="mt-1 font-mono text-slate-700">{policy.actionSchema.operationName}</p>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-600">
          <strong className="text-text-main">Verified EngineBlox v2.0.0 Design Note: </strong>
          {policy.actionSchema.whyNotNativeTransfer}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-text-main">
          Role Separation (Step + Handler Gate Matrix)
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border-main bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-main bg-main-bg text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Role &amp; Actor</th>
                <th className="px-4 py-3 font-medium">Granted Step</th>
                <th className="px-4 py-3 font-medium">Handler Gate</th>
                <th className="px-4 py-3 font-medium">Hard Boundary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-main">
              {policy.roles.map((role) => (
                <tr key={role.name} className="align-top hover:bg-main-bg">
                  <td className="min-w-[280px] px-4 py-3.5">
                    <p className="font-mono font-semibold text-text-main">{role.name}</p>
                    <p className="mt-0.5 text-slate-600">{role.actor}</p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {role.address}
                    </p>
                  </td>
                  <td className="space-y-1 px-4 py-3.5 font-mono text-slate-700">
                    {role.steps.map((s) => (
                      <div key={s}>{s}</div>
                    ))}
                  </td>
                  <td className="space-y-1 px-4 py-3.5 font-mono text-brand">
                    {role.gates.map((g) => (
                      <div key={g}>{g}</div>
                    ))}
                  </td>
                  <td className="px-4 py-3.5 text-slate-600">{role.cannotDo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-4 rounded-xl border border-border-main bg-surface p-6">
          <div>
            <h2 className="text-base font-semibold text-text-main">
              On-Chain Whitelisted Vendors (L2)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Explicit allowlist under {policy.actionSchema.selector}. Empty list denies all.
            </p>
          </div>
          <div className="divide-y divide-border-main text-xs">
            {policy.vendors.map((v) => (
              <div key={v.address} className="flex flex-col gap-1 py-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-text-main">{v.name}</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    Typical: {v.typicalInvoiceEth} ETH
                  </span>
                </div>
                <span className="font-mono text-slate-600 break-all">{v.address}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4 rounded-xl border border-border-main bg-surface p-6">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-text-main">
              <Lock className="h-4 w-4 text-brand" aria-hidden="true" />
              <span>Off-Chain Policy Guard Thresholds (L1)</span>
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Enforced off-chain by CHECKER before EIP-712 signing. Bloxchain does not enforce ETH
              amount limits on-chain.
            </p>
          </div>

          <dl className="divide-y divide-border-main text-xs">
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">Per-Request Routine Max</dt>
              <dd className="font-mono font-semibold tabular-nums text-text-main">
                {policy.guardConfig.routineMaxEth} ETH
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">Rolling 24h Daily Cap</dt>
              <dd className="font-mono font-semibold tabular-nums text-text-main">
                {policy.guardConfig.dailyCapEth} ETH
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">Duplicate Invoice Window</dt>
              <dd className="font-mono font-semibold tabular-nums text-text-main">
                {policy.guardConfig.duplicateWindowDays} days
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">Split-Bill Velocity Limit</dt>
              <dd className="font-mono font-semibold tabular-nums text-text-main">
                Max {policy.guardConfig.splitVelocityMaxCount} txs / vendor / 24h
              </dd>
            </div>
            <div className="flex items-center justify-between py-3">
              <dt className="text-slate-600">Odd-Hour Hold Window</dt>
              <dd className="font-mono font-semibold tabular-nums text-text-main">
                {policy.guardConfig.oddHoursUtcRange}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-text-main">
          Official Base Sepolia Bloxchain Contracts ({policy.catalogId})
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border-main bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border-main bg-main-bg text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Contract</th>
                <th className="px-4 py-3 font-medium">Address (Base Sepolia)</th>
                <th className="px-4 py-3 font-medium text-right">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-main">
              {(
                [
                  ['Governed BasicAccount (Gerbangg)', policy.accountAddress, policy.liveOnChain],
                  ['BasicFactory', policy.contracts.basicFactory, true],
                  ['BasicAccount Template', policy.contracts.basicAccountTemplate, true],
                  ['EngineBlox Library', policy.contracts.engineBlox, true],
                  ['GuardControllerDefinitions', policy.contracts.guardControllerDefinitions, true],
                  ['RuntimeRBACDefinitions', policy.contracts.runtimeRBACDefinitions, true],
                ] as const
              ).map(([label, addr, linkable]) => (
                <tr key={label} className="hover:bg-main-bg">
                  <td className="px-4 py-3 font-medium text-text-main">{label}</td>
                  <td className="px-4 py-3 font-mono text-slate-700">{addr}</td>
                  <td className="px-4 py-3 text-right">
                    {linkable ? (
                      <a
                        href={explorerAddressUrl(addr)}
                        target="_blank"
                        rel="noreferrer"
                        className="cursor-pointer inline-flex items-center gap-1 font-semibold text-brand hover:text-brand-hover"
                      >
                        <span>BaseScan</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="text-slate-400">Pending mint</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
