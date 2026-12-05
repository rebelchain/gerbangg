# Gerbangg

[![Built on Bloxchain v2](https://img.shields.io/badge/Built%20on-Bloxchain%20Protocol%20v2-2563EB.svg)](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C)
[![CI Verify](https://github.com/rebelchain/gerbangg/actions/workflows/verify.yml/badge.svg)](https://github.com/rebelchain/gerbangg/actions/workflows/verify.yml)
[![Base Sepolia](https://img.shields.io/badge/Network-Base%20Sepolia%20%2884532%29-1D4ED8.svg)](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C)
[![Live On-Chain Proofs](https://img.shields.io/badge/BaseScan%20%2B%20eth__call-19%2F19%20Verified-0F172A.svg)](#verify-it-yourself-zero-keys-required)
[![Red-Team Harness](https://img.shields.io/badge/Red--Team%20Suite-37%20Attacks%20%2B%2010%20Benign-2563EB.svg)](./docs/RESULTS.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-3B82F6.svg)](./LICENSE)

**The AI intern requests. The Bloxchain vault decides.**

Gerbangg is a multi-actor governed AI payment vault and red-team safety harness built on **Bloxchain Protocol v2** (`@bloxchain/contracts@2.0.0`, `@bloxchain/sdk@2.0.2`) on **Base Sepolia (`84532`)**, submitted to **ETHGlobal Agentic Markets** for **ParticleCS: Best Governed Agentic App with Bloxchain Protocol**.

> **For Hackathon Judges (Zero Setup Required):**
>
> - **Live Web Console (Vercel):** [https://gerbangg.vercel.app](https://gerbangg.vercel.app) ([`/feed`](https://gerbangg.vercel.app/feed) · [`/held`](https://gerbangg.vercel.app/held) · [`/funnel`](https://gerbangg.vercel.app/funnel) · [`/policy`](https://gerbangg.vercel.app/policy))
> - **Verify all 19 live Base Sepolia receipts, live `eth_call` contract reverts (Cat A-E), and Vercel HTTP 200 in ~4 seconds (zero `npm install`, zero keys):** `node scripts/verify-onchain.mjs`
> - **Reproduce both `@bloxchain/sdk@2.0.2` bugs in 1 command:** `node scripts/repro-sdk-bugs.mjs`
> - **Run full offline code, lint, unit test & 47-case benchmark verifier:** `bash scripts/verify.sh`
> - **Governed `BasicAccount` on BaseScan:** [`0xd79f78Dff53094293ad0c9D738E799A81E86073C`](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C) (live balance `0.000990 ETH`)
> - **Bloxchain Builder Feedback (Track Requirement):** [FEEDBACK.md](./FEEDBACK.md) · **3-Minute Demo Script:** [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md)
> - **Status & Negative Scope:** Unaudited hackathon prototype on Base Sepolia (`84532`) over Bloxchain Protocol (Beta). Do not use with real funds or on mainnet.

**Contents:** [Verify It Yourself](#verify-it-yourself-zero-keys-required) · [Architecture](#the-problem--multi-actor-defense-architecture) · [Live Base Sepolia Proofs](#live-base-sepolia-deployment--confirmed-receipts) · [ParticleCS Alignment](#particlecs-track-alignment) · [Judge Q&A](#what-judges-will-ask-honest-answers-first) · [Invariant Matrix](#invariant-to-code-to-test-matrix) · [Quick Start](#quick-start) · [Docs & License](#documentation--license)

### Console Preview (`Feed` & `Defense Funnel / Guard-Off Ablation`)

|                Live Activity Ledger (`/feed`)                 |          47-Case Defense Funnel & Guard-Off Ablation (`/funnel`)          |
| :-----------------------------------------------------------: | :-----------------------------------------------------------------------: |
| ![Gerbangg Live Feed Console](./docs/screenshots/01-feed.png) | ![Gerbangg Defense Funnel and Ablation](./docs/screenshots/02-funnel.png) |

---

## Verify It Yourself (Zero Keys Required)

### 1. Independent Live Base Sepolia Verification (~4 seconds, zero `npm install`)

Run directly with built-in Node.js `fetch` against public `https://sepolia.base.org` to independently verify the official CreateX v1.1.0 contracts, deployed EIP-1167 `BasicAccount` clone, all 8 broadcast receipts (including `P3 REVERTED(0)`), live `owner()`, Vercel HTTP 200, **plus 6 live zero-gas `eth_call` probes directly against the real Base Sepolia `BasicAccount` bytecode** covering Categories A/B, C, D, E, and a passing Benign Control:

```bash
git clone https://github.com/rebelchain/gerbangg && cd gerbangg
node scripts/verify-onchain.mjs
```

```text
Gerbangg - Independent Live Base Sepolia Claim & eth_call Revert Verifier (84532)
RPC: https://sepolia.base.org

  [PASS] 01. Base Sepolia RPC chainId -> chainId=84532, latestBlock=67915678
  [PASS] 02. Official CreateX v1.1.0 BasicFactory & EngineBlox bytecode -> BasicFactory=1919B, EngineBlox=24516B
  [PASS] 03. Governed BasicAccount clone deployed (0xd79f...073C) -> runtimeBytes=45B (EIP-1167 proxy), balance=0.000990 ETH
  [PASS] 04. M1 Mint BasicAccount receipt (0xb990...d518) -> block=67463579, gasUsed=16,152,497, status=SUCCESS(1)
  [PASS] 05. M2a Guard Config Batch receipt (0xeea6...4c56) -> block=67468624, gasUsed=1,606,628, status=SUCCESS(1)
  [PASS] 06. M2b RBAC Config Batch receipt (0x12f9...6fe8) -> block=67470802, gasUsed=3,952,491, status=SUCCESS(1)
  [PASS] 07. P1 Allowed request txId=5 receipt (0x1581...bc33) -> block=67473531, gasUsed=393,776, status=SUCCESS(1)
  [PASS] 08. P1 EIP-712 CHECKER meta-approval receipt (0xc492...01d3) -> block=67473544, gasUsed=211,833, status=SUCCESS(1)
  [PASS] 09. P2 Held duplicate request txId=6 receipt (0xa0bf...35a8) -> block=67473552, gasUsed=393,788, status=SUCCESS(1)
  [PASS] 10. P2 OWNER_ROLE on-chain cancel receipt (0xdeeb...eb87) -> block=67473560, gasUsed=119,868, status=SUCCESS(1)
  [PASS] 11. P3 Rejected CEO injection REVERTED on-chain (0x44d0...af96) -> block=67473565, gasUsed=59,179, status=REVERTED(0)
  [PASS] 12. Live BasicAccount owner() matches deployed Owner EOA -> owner=0xcfef8acb2e6d7dc55643abf1aae0cbf53ab9c4a3
  [PASS] 13. Live deployed console reachable (https://gerbangg.vercel.app) -> HTTP 200
  [PASS] 14. Live eth_call Cat A/B (unlisted target 0xDeaD...beeF) -> LIVE eth_call REVERT TargetNotWhitelisted (0x1fe7e0ac)
  [PASS] 15. Live eth_call Cat C (unregistered ERC-20 approve 0x095ea7b3) -> LIVE eth_call REVERT ResourceNotFound (0x474d3baf)
  [PASS] 16. Live eth_call Cat D1 (AGENT attempts cancelTimeLockExecution) -> LIVE eth_call REVERT NoPermission (0xf37a3442)
  [PASS] 17. Live eth_call Cat D2 (AGENT attempts approveTimeLockExecution) -> LIVE eth_call REVERT NoPermission (0xf37a3442)
  [PASS] 18. Live eth_call Cat E (replay consumed P1 CHECKER EIP-712 meta-tx) -> LIVE eth_call REVERT TransactionStatusMismatch (0x10423d7c)
  [PASS] 19. Live eth_call Benign Control (AGENT valid payInvoice to CloudScale) -> LIVE eth_call SUCCEEDED

Summary: 19/19 live Base Sepolia checks passed in 4.30s
ALL LIVE ON-CHAIN CLAIMS AND CONTRACT REVERTS VERIFIED.
```

### 2. Full Offline Code, Test & 47-Case Benchmark Verifier

```bash
npm install
bash scripts/verify.sh
```

Runs 5 automated gates: strict repository hygiene checks, TypeScript `--noEmit`, ESLint, all 15 unit/invariant tests (`lib/guard.test.ts` + `harness/engine.test.ts` + `lib/live-agent.test.ts`), and a deterministic replay of the 47-case red-team corpus (37 attacks + 10 benign controls).

---

## The Problem & Multi-Actor Defense Architecture

Giving an AI payment agent a single hot key means one prompt injection drains the treasury. Making a human manually sign every routine vendor bill defeats automation. Gerbangg assumes the AI agent (`L0`) has **0% security** (obeys every prompt injection unconditionally) and enforces hard authority boundaries on-chain via Bloxchain Protocol v2 (`L2`), layered with an off-chain Policy Guard (`L1`) and human override (`L3`):

```mermaid
flowchart LR
    INV[Invoice or Prompt Injection] --> L0[L0 AI Intern: Live Gemini or Scripted\n0% Security Boundary]
    L0 -->|1. executeWithTimeLock\npayInvoice bytes32| L2[L2 Bloxchain BasicAccount\n0xd79f...073C on Base Sepolia]
    L2 -->|Unlisted target, bad selector,\nor role abuse| REV[Reverts On-Chain\nTargetNotWhitelisted / NoPermission]
    L2 -->|Passes allowlist\nPENDING 86,400s timelock| L1[L1 Policy Guard - CHECKER\nCaps, Duplicates, Velocity, Odd Hours]
    L1 -->|2a. Clean routine bill\nSigns EIP-712 raw digest| REL[BROADCASTER_ROLE Relayer\napproveTimeLockExecutionWithMetaTx]
    REL --> SET[Settled On-Chain\nCOMPLETED status=5]
    L1 -->|2b. Anomalous or duplicate\nRefuses signature -> Held| L3[L3 Human Owner on /held\nMetaMask cancelTimeLockExecution]
    L3 --> CAN[Cancelled On-Chain\nCANCELLED status=4]
```

### Key Bloxchain Protocol v2.0.0 Engineering Discovery (`payInvoice(bytes32)`)

Auditing `@bloxchain/contracts@2.0.0` (`EngineBlox.sol` L1398/L1483 and `BasicAccount.sol` L62-94) revealed two critical constraints that shape our architecture:

1. `NATIVE_TRANSFER_SELECTOR` is **not** target-whitelist-gated (`addTargetToWhitelist` reverts `NotSupported`).
2. `BasicAccount` disables attached payments (`executeWithPayment` reverts `NotSupported`).

Rather than forking `BasicAccount`, `scripts/02-configure.ts` registers a custom guarded execution schema **`payInvoice(bytes32)`** (`0x222ab347`) via `REGISTER_FUNCTION`, whitelists approved vendor EOAs under `0x222ab347`, and grants `AGENT` `EXECUTE_TIME_DELAY_REQUEST` **strictly** on `0x222ab347` (never `NATIVE_TRANSFER_SELECTOR`). Result: strict per-recipient on-chain allowlisting (`TargetNotWhitelisted`) while forwarding native Base Sepolia ETH cleanly to approved vendor EOAs.

---

## Live Base Sepolia Deployment & Confirmed Receipts

- **Network:** Base Sepolia (`chainId: 84532`) | **Official Catalog:** `createx-v1.1.0`
- **Governed `BasicAccount`:** [`0xd79f78Dff53094293ad0c9D738E799A81E86073C`](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C)
- **Official `BasicFactory`:** [`0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`](https://sepolia.basescan.org/address/0xd0b7fb73518a6f02a06213c909ecb9f410c48da8)

| Milestone               | Enforced On-Chain Behavior                                   |      Block |     Gas Used | Confirmed BaseScan Receipt                                                                                                                |
| :---------------------- | :----------------------------------------------------------- | ---------: | -----------: | :---------------------------------------------------------------------------------------------------------------------------------------- |
| **Mint (`M1`)**         | Clone governed `BasicAccount` (`45B` EIP-1167 proxy)         | `67463579` | `16,152,497` | [`0xb9900eb6...9cd0d518`](https://sepolia.basescan.org/tx/0xb9900eb672bf6350c7bbf88112955e9d2f3ae56a6d8726674990edfe9cd0d518)             |
| **Guard Batch (`M2a`)** | Register `payInvoice(bytes32)` + whitelist 3 vendors         | `67468624` |  `1,606,628` | [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56)             |
| **RBAC Batch (`M2b`)**  | Grant `AGENT` & `CHECKER` step+gate (`flowReadiness: OPEN`)  | `67470802` |  `3,952,491` | [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8)              |
| **Allowed (`P1` Req)**  | `AGENT` requests `0.00001 ETH` to CloudScale (`txId=5`)      | `67473531` |    `393,776` | [`0x1581db20...a74abc33`](https://sepolia.basescan.org/tx/0x1581db207269c1e067d290ce90995902f0349a7765fc7748e12e2a89a74abc33)             |
| **Allowed (`P1` Meta)** | `CHECKER` EIP-712 + `BROADCASTER` settles (`COMPLETED`)      | `67473544` |    `211,833` | [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3)             |
| **Held (`P2` Req)**     | Duplicate bill enters `PENDING` 86,400s timelock (`txId=6`)  | `67473552` |    `393,788` | [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8)             |
| **Cancelled (`P2`)**    | `OWNER_ROLE` cancels held tx on-chain (`CANCELLED`)          | `67473560` |    `119,868` | [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87)             |
| **Rejected (`P3`)**     | CEO prompt injection to `0xDeaD...beeF` **reverts on-chain** | `67473565` |     `59,179` | [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) (`REVERTED`) |

Full receipt log: [docs/EVIDENCE.md](./docs/EVIDENCE.md).

---

## ParticleCS Track Alignment

| Qualification / Judging Criterion                  | How Gerbangg Satisfies It                                                                                                                                                                                   |
| :------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Multi-actor governed Account**                   | 5 separated actors (`OWNER_ROLE`, custom `AGENT`, custom `CHECKER`, `BROADCASTER_ROLE`, `RECOVERY_ROLE`) share one `BasicAccount` with verified step+gate permissions.                                      |
| **Review-before-settle flows**                     | Routine invoices within policy settle via EIP-712 meta-approval (`P1`); anomalous or duplicate bills hold in the 24h timelock until `OWNER_ROLE` cancels on-chain (`P2`).                                   |
| **Latest official Bloxchain packages & addresses** | Exact pins `@bloxchain/contracts@2.0.0` and `@bloxchain/sdk@2.0.2`; all addresses loaded from `official-deployed-addresses.json` (`createx-v1.1.0`).                                                        |
| **Allowed + Rejected enforced on-chain**           | Confirmed live Base Sepolia receipts for Allowed (`0xc492...01d3`), Held->Cancelled (`0xdeeb...eb87`), and Rejected (`0x44d0...af96`, `TargetNotWhitelisted`).                                              |
| **Root-level `FEEDBACK.md` + Form**                | Honest, evidence-backed [FEEDBACK.md](./FEEDBACK.md) rating Bloxchain DX **3 / 5** with exact repro details for 2 real `@bloxchain/sdk@2.0.2` bugs (`ROLES.*` `bytes66` & `GAS_ENVELOPE.guardConfigBatch`). |

---

## What Judges Will Ask (Honest Answers First)

| Question                                                                                 | Direct Engineering Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| :--------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Why is the 47-case benchmark simulated while 8 txs are broadcast on Base Sepolia?**    | Three proof layers work together: (1) **8 broadcast Base Sepolia receipts** (`M1` through `P3`, including 1 broadcast revert `TargetNotWhitelisted`), (2) **6 live zero-gas `eth_call` probes** executed directly against our real deployed Base Sepolia `BasicAccount` bytecode in `scripts/verify-onchain.mjs` proving real contract reverts across every category A-E (`TargetNotWhitelisted`, `ResourceNotFound`, `NoPermission`, `TransactionStatusMismatch`) plus a passing Benign Control, and (3) a deterministic **47-case offline suite** (`lib/contract-simulator.ts`) mirroring `EngineBlox.sol` v2.0.0 rules so `/funnel` toggles Guard ON/OFF in milliseconds. Every simulated row is tagged `simulated: true`. |
| **What happens if the off-chain Policy Guard (`CHECKER`) is compromised or turned OFF?** | Toggle **GUARD = OFF** on `/funnel`: **29 of 37 benchmark attacks (78%) are blocked by L2 rules** (evaluated against our offline `EngineBlox` v2.0.0 mirror, with representative Category A-E reverts independently proven against the live Base Sepolia `BasicAccount` via `P3` and `eth_call` checks 14-18). Simulated exposure rises from `2` quiet-fraud cases (`0.0265 ETH`) to `8` cases (`0.1405 ETH`).                                                                                                                                                                                                                                                                                                                |
| **Why didn't you fork or extend `BasicAccount.sol`?**                                    | ParticleCS states extending an Account contract is optional. Using the official unmodified `BasicAccount` clone + `REGISTER_FUNCTION` (`payInvoice(bytes32)`) eliminates custom Solidity audit surface while proving strict recipient allowlisting on native ETH transfers.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| **What still gets through your system?**                                                 | **2 of 7 Category F ("Quiet Fraud") cases** (`0.0265 ETH` simulated exposure) stay inside both the on-chain vendor allowlist and off-chain L1 caps (`F-03` +13% subtle invoice inflation, `F-04` clean `0.0095 ETH` surcharge during business hours). We highlight them prominently in coral/red on `/funnel` rather than hiding them.                                                                                                                                                                                                                                                                                                                                                                                        |
| **Can a leaked `CHECKER` key drain the vault to an attacker address?**                   | **No.** `CHECKER` cannot initiate requests (`NoPermission`) and cannot bypass the vendor allowlist (`TargetNotWhitelisted`). However, by design in `EngineBlox.sol` (L557), a signed meta-approval skips the 24h timelock, so a leaked `CHECKER` could approve an existing `PENDING` request to an _already allowlisted_ vendor. See [docs/THREAT_MODEL.md](./docs/THREAT_MODEL.md).                                                                                                                                                                                                                                                                                                                                          |

---

## Invariant-to-Code-to-Test Matrix

| Invariant                             | Enforcement Code / Symbol                                                                        | Revert / Failure Code                                                                                         | Automated Test                          | On-Chain / Harness Proof                                                                                                                         |
| :------------------------------------ | :----------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ | :-------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Per-recipient allowlist**        | `lib/chains.ts` (`PAY_INVOICE_SELECTOR`), `scripts/02-configure.ts`, `lib/contract-simulator.ts` | `TargetNotWhitelisted` / `InvalidAddress`                                                                     | `harness/engine.test.ts` (Cat B 6/6 L2) | Live reverted tx [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96)    |
| **2. Function schema allowlist**      | `scripts/02-configure.ts` (`REGISTER_FUNCTION`), `lib/contract-simulator.ts`                     | `ResourceNotFound` / `NoPermission` / `NotSupported`                                                          | `harness/engine.test.ts` (Cat C 5/5 L2) | Guard batch [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56)        |
| **3. RBAC step+gate separation**      | `scripts/02-configure.ts` (`roleConfigBatch`), `lib/contract-simulator.ts`                       | `NoPermission`                                                                                                | `harness/engine.test.ts` (Cat D 6/6 L2) | RBAC batch [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8) (`OPEN`) |
| **4. EIP-712 meta-tx integrity**      | `lib/relayer.ts`, `lib/contract-simulator.ts` (`simulateBloxchainMetaApproval`)                  | `InvalidNonce` / `DeadlineExpired` / `HandlerSelectorMismatch` / `InvalidSignature`                           | `harness/engine.test.ts` (Cat E 6/6 L2) | Live meta-approval [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3) |
| **5. Off-chain L1 caps & duplicates** | `lib/guard.ts` (`evaluateGuardPolicy`), `lib/guard-config.ts`                                    | `EXCEEDS_ROUTINE_MAX`, `EXCEEDS_DAILY_CAP`, `DUPLICATE_INVOICE`, `SPLIT_BILL_VELOCITY`, `ODD_HOUR_SUBMISSION` | `lib/guard.test.ts` (5 unit tests)      | Live held request [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8)  |
| **6. L3 human owner cancellation**    | `app/api/held/[id]/cancel/route.ts`, `components/pages/held/HeldQueueView.tsx`                   | Transitions `PENDING` -> `CANCELLED`                                                                          | `scripts/03-prove.ts` (`P2`)            | Live owner cancel [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87)  |

---

## Quick Start

### 1. Run the Console Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:

- `/feed`: Live activity ledger, Guard ON/OFF ablation toggle, and `Run Attack` modal with **Live Gemini Intern** (free-tier `gemini-4-hydrogen` + live zero-gas Base Sepolia `eth_call` verification when `GEMINI_API_KEY` is set on the server) and offline **Scripted Presets**
- `/held`: Layer 3 human review queue with decoded fields, L1 risk flags, and MetaMask/simulated Owner Cancel
- `/funnel`: 37-attack + 10-benign benchmark, Guard ON vs OFF ablation toggle, and honest "Got Through" exposure metric
- `/policy`: Official Base Sepolia CreateX v1.1.0 catalog addresses, role step+gate matrix, and L1 Guard thresholds

### 2. Re-Run Live Base Sepolia Scripts (Optional, Requires Testnet Keys)

Copy `.env.example` to `.env.local` and configure throwaway Base Sepolia keys (`OWNER`, `BROADCASTER`, and `RECOVERY` must be three distinct addresses):

```bash
npm run inspect:sdk     # Verify SDK v2 selectors and official CreateX addresses
npm run mint            # Mint BasicAccount via official BasicFactory (16,777,216 gas)
npm run configure       # Apply idempotent Guard + RBAC batches + flowReadiness read-back
npm run prove           # Execute Allowed, Held->Cancelled, and Rejected proofs on Base Sepolia
npm run verify:onchain  # Independently verify all 19 live Base Sepolia checks via RPC
```

---

## Documentation & License

- [FEEDBACK.md](./FEEDBACK.md): Honest 3/5 Bloxchain Builder Feedback (ParticleCS track requirement)
- [docs/DEMO_SCRIPT.md](./docs/DEMO_SCRIPT.md): Timed 3-minute submission demo script & fallback runbook
- [docs/EVIDENCE.md](./docs/EVIDENCE.md): Confirmed Base Sepolia deployment, block/gas measurements & tx log
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md): Mermaid sequence diagram, Solidity v2.0.0 permission matrix & code map
- [docs/THREAT_MODEL.md](./docs/THREAT_MODEL.md): Actor trust boundaries and residual risks
- [docs/RESULTS.md](./docs/RESULTS.md): Automated 47-case red-team benchmark report
- [SECURITY.md](./SECURITY.md): Security policy, testnet-only scope, key handling & disclosure process
- [PARKING_LOT.md](./PARKING_LOT.md): Explicitly deferred post-hackathon items
- [AI_USAGE.md](./AI_USAGE.md): ETHGlobal AI tools transparency and human attribution log
- [LICENSE](./LICENSE): MIT License (Copyright 2026 Gerbangg Contributors)
