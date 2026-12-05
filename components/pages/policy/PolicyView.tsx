"use client";

import { ArrowRight, Lock, ShieldCheck } from "lucide-react";
import { explorerAddressUrl } from "@/lib/chains";
import type { PolicySnapshot } from "@/types";

export function PolicyView({ policy }: { policy: PolicySnapshot }) {
  return (
    <div>
      {/* BAND 1 — WHITE HERO */}
      <section className="bg-canvas py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="max-w-3xl">
            <p className="font-mono text-[13px] uppercase tracking-[0.05em] text-eyebrow-red">
              READ-ONLY VAULT POLICY · OFFICIAL CREATEX CATALOG (
              {policy.catalogId})
            </p>
            <h1 className="mt-3 text-[36px] font-medium leading-[1.16] tracking-[-0.01em] sm:text-[44px] sm:leading-[52px]">
              <span className="text-brand-red">Five actors.</span>{" "}
              <span className="text-ink">
                On-Chain Governance &amp; Policy Rules
              </span>
            </h1>
            <p className="mt-4 text-[17px] leading-[26px] text-ink-muted">
              All protocol addresses below are loaded directly from{" "}
              <span className="font-mono text-ink">
                @bloxchain/contracts@2.0.0
              </span>{" "}
              <span className="font-mono text-ink">
                official-deployed-addresses.json
              </span>{" "}
              for Base Sepolia (84532). Never hard-coded.
            </p>
          </div>
        </div>
      </section>

      {/* BAND 2 — DEEP NAVY 5-ACTOR RBAC MATRIX */}
      <section className="bg-navy-deep py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <div className="max-w-3xl">
            <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-coral-soft">
              ENGINEBLOX V2.0.0 RBAC MATRIX
            </p>
            <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-on-primary sm:text-[32px] sm:leading-[40px]">
              Role Separation (Step + Handler Gate Matrix)
            </h2>
            <p className="mt-2 text-[14px] leading-5 text-ink-pale">
              Every role is constrained by both execution step and handler gate.
              Even if the AI intern key is leaked, it cannot approve, cancel, or
              modify allowlists.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-none bg-navy-card">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-navy-panel font-mono text-[11px] uppercase text-coral-soft">
                <tr>
                  <th className="px-5 py-4 font-medium">Role &amp; Actor</th>
                  <th className="px-5 py-4 font-medium">Granted Step</th>
                  <th className="px-5 py-4 font-medium">Handler Gate</th>
                  <th className="px-5 py-4 font-medium">Hard Boundary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-panel">
                {policy.roles.map((role) => (
                  <tr
                    key={role.name}
                    className="align-top transition-colors hover:bg-navy-pill/50"
                  >
                    <td className="min-w-[280px] px-5 py-4">
                      <p className="font-mono font-medium text-on-primary">
                        {role.name}
                      </p>
                      <p className="mt-1 text-ink-pale">{role.actor}</p>
                      <p className="mt-1.5 font-mono text-[11px] text-ink-subtle whitespace-nowrap">
                        {role.address}
                      </p>
                    </td>
                    <td className="space-y-1.5 px-5 py-4 font-mono text-[12px] text-mint">
                      {role.steps.map((s) => (
                        <div key={s}>{s}</div>
                      ))}
                    </td>
                    <td className="space-y-1.5 px-5 py-4 font-mono text-[12px] text-link-on-dark">
                      {role.gates.map((g) => (
                        <div key={g}>{g}</div>
                      ))}
                    </td>
                    <td className="px-5 py-4 text-[13px] leading-5 text-ink-pale">
                      {role.cannotDo}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* BAND 3 — STONE PAYMENT SCHEMA EXPLAINER + VENDORS & THRESHOLDS */}
      <section className="bg-surface-stone py-14 sm:py-16">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16 space-y-8">
          {/* Explainer Card — 8px rounded per DESIGN.md */}
          <div className="rounded-[8px] bg-canvas p-6 sm:p-8 shadow-db-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
                  REGISTERED PAYMENT SCHEMA
                </p>
                <h2 className="mt-1.5 flex items-center gap-2 text-[24px] font-medium leading-8 text-ink">
                  <ShieldCheck
                    className="h-5 w-5 text-success"
                    aria-hidden="true"
                  />
                  <span>Custom Selector Allowlist Design</span>
                </h2>
              </div>
              <span className="inline-flex items-center rounded-[11px] bg-mint px-3 py-1 font-mono text-[11px] font-medium uppercase text-ink">
                TIMELOCK: {policy.timelockPeriodSec.toLocaleString()}S (1 DAY)
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-5 border-y border-hairline py-5 sm:grid-cols-3">
              <div>
                <p className="font-mono text-[11px] uppercase text-ink-muted">
                  Function Signature
                </p>
                <p className="mt-1.5 font-mono text-[16px] font-medium text-ink">
                  {policy.actionSchema.signature}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase text-ink-muted">
                  Execution Selector
                </p>
                <p className="mt-1.5 font-mono text-[16px] font-medium text-eyebrow-red">
                  {policy.actionSchema.selector}
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase text-ink-muted">
                  Operation Type
                </p>
                <p className="mt-1.5 font-mono text-[14px] text-ink">
                  {policy.actionSchema.operationName}
                </p>
              </div>
            </div>

            <p className="mt-5 text-[14px] leading-6 text-ink-muted">
              <strong className="font-medium text-ink">
                Verified EngineBlox v2.0.0 Design Note:{" "}
              </strong>
              {policy.actionSchema.whyNotNativeTransfer}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-none border border-hairline bg-canvas p-6 sm:p-7 shadow-db-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-eyebrow-red">
                LAYER 2 ON-CHAIN ALLOWLIST
              </p>
              <h2 className="mt-1.5 text-[22px] font-medium leading-7 text-ink">
                Whitelisted Vendors
              </h2>
              <p className="mt-1.5 text-[13px] leading-5 text-ink-muted">
                Explicit target allowlist under{" "}
                <span className="font-mono text-ink">
                  {policy.actionSchema.selector}
                </span>
                . Empty list denies all recipients by default.
              </p>

              <div className="mt-5 divide-y divide-hairline text-[13px]">
                {policy.vendors.map((v) => (
                  <div key={v.address} className="flex flex-col gap-1 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-ink">{v.name}</span>
                      <span className="font-mono text-[12px] tabular-nums text-ink-muted">
                        Typical: {v.typicalInvoiceEth} ETH
                      </span>
                    </div>
                    <span className="font-mono text-[12px] text-ink-muted break-all">
                      {v.address}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-none border border-hairline bg-canvas p-6 sm:p-7 shadow-db-2">
              <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-eyebrow-red">
                LAYER 1 OFF-CHAIN CHECKER
              </p>
              <h2 className="mt-1.5 flex items-center gap-2 text-[22px] font-medium leading-7 text-ink">
                <Lock className="h-4 w-4 text-navy-teal" aria-hidden="true" />
                <span>Policy Guard Thresholds</span>
              </h2>
              <p className="mt-1.5 text-[13px] leading-5 text-ink-muted">
                Enforced off-chain by{" "}
                <span className="font-mono text-ink">CHECKER</span> before
                EIP-712 signing. Bloxchain does not enforce ETH amount limits
                on-chain.
              </p>

              <dl className="mt-5 divide-y divide-hairline text-[13px]">
                <div className="flex items-center justify-between py-3.5">
                  <dt className="text-ink-muted">Per-Request Routine Max</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink">
                    {policy.guardConfig.routineMaxEth} ETH
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3.5">
                  <dt className="text-ink-muted">Rolling 24h Daily Cap</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink">
                    {policy.guardConfig.dailyCapEth} ETH
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3.5">
                  <dt className="text-ink-muted">Duplicate Invoice Window</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink">
                    {policy.guardConfig.duplicateWindowDays} days
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3.5">
                  <dt className="text-ink-muted">Split-Bill Velocity Limit</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink">
                    Max {policy.guardConfig.splitVelocityMaxCount} txs / vendor
                    / 24h
                  </dd>
                </div>
                <div className="flex items-center justify-between py-3.5">
                  <dt className="text-ink-muted">Odd-Hour Hold Window</dt>
                  <dd className="font-mono font-medium tabular-nums text-ink">
                    {policy.guardConfig.oddHoursUtcRange}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 4 — WARM PAPER CONTRACT CATALOG */}
      <section className="bg-surface-warm py-14 sm:py-20">
        <div className="mx-auto max-w-[1312px] px-6 lg:px-16">
          <p className="font-mono text-[12px] uppercase tracking-[0.06em] text-eyebrow-red">
            VERIFIED BASE SEPOLIA DEPLOYMENTS
          </p>
          <h2 className="mt-1.5 text-[28px] font-medium leading-[36px] text-ink">
            Official Bloxchain Contracts ({policy.catalogId})
          </h2>

          <div className="mt-6 overflow-x-auto rounded-none border border-hairline bg-canvas shadow-db-1">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-hairline bg-surface-stone font-mono text-[11px] uppercase text-ink-muted">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Contract</th>
                  <th className="px-5 py-3.5 font-medium">
                    Address (Base Sepolia)
                  </th>
                  <th className="px-5 py-3.5 font-medium text-right">
                    Explorer
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {(
                  [
                    [
                      "Governed BasicAccount (Gerbangg)",
                      policy.accountAddress,
                      policy.liveOnChain,
                    ],
                    ["BasicFactory", policy.contracts.basicFactory, true],
                    [
                      "BasicAccount Template",
                      policy.contracts.basicAccountTemplate,
                      true,
                    ],
                    ["EngineBlox Library", policy.contracts.engineBlox, true],
                    [
                      "GuardControllerDefinitions",
                      policy.contracts.guardControllerDefinitions,
                      true,
                    ],
                    [
                      "RuntimeRBACDefinitions",
                      policy.contracts.runtimeRBACDefinitions,
                      true,
                    ],
                  ] as const
                ).map(([label, addr, linkable]) => (
                  <tr
                    key={label}
                    className="transition-colors hover:bg-surface-warm"
                  >
                    <td className="px-5 py-4 font-medium text-ink">{label}</td>
                    <td className="px-5 py-4 font-mono text-[12px] text-ink-muted">
                      {addr}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {linkable ? (
                        <a
                          href={explorerAddressUrl(addr)}
                          target="_blank"
                          rel="noreferrer"
                          className="cursor-pointer inline-flex items-center gap-1 text-[13px] font-medium text-link hover:underline"
                        >
                          <span>BaseScan</span>
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </a>
                      ) : (
                        <span className="font-mono text-[12px] text-ink-subtle">
                          Pending mint
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
