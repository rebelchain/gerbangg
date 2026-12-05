# Gerbangg

**A governed AI payment vault safety harness built on Bloxchain Protocol v2 (`@bloxchain/contracts@2.0.0`, `@bloxchain/sdk@2.0.2`), paired with an off-chain Policy Guard and a 47-case red-team ablation suite on Base Sepolia (84532).**

Built for **ETHGlobal Agentic Markets** - **ParticleCS: Best Governed Agentic App with Bloxchain Protocol**. Licensed under the [MIT License](./LICENSE).

> **Negative Scope & Status:** Hackathon prototype on Base Sepolia (84532). Bloxchain Protocol is in Beta; our vault configuration, off-chain Policy Guard, and benchmark corpus are **not audited** and are **not production-ready**. Do not use with real funds or on mainnet.

---

## 30-Second Judge Verification

### 1. Live Base Sepolia Governed Account & Confirmed On-Chain Receipts

- **Network:** Base Sepolia (`chainId: 84532`) | **Official Catalog:** `createx-v1.1.0`
- **Governed `BasicAccount`:** [`0xd79f78Dff53094293ad0c9D738E799A81E86073C`](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C)
- **Official `BasicFactory`:** [`0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`](https://sepolia.basescan.org/address/0xd0b7fb73518a6f02a06213c909ecb9f410c48da8)

| Milestone                    | Enforced Behavior                                                        | Confirmed BaseScan Receipt                                                                                                                                                                                                                                                       |
| :--------------------------- | :----------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mint (`M1`)**              | Clone governed `BasicAccount` (`16,777,216` gas)                         | [`0xb9900eb6...9cd0d518`](https://sepolia.basescan.org/tx/0xb9900eb672bf6350c7bbf88112955e9d2f3ae56a6d8726674990edfe9cd0d518)                                                                                                                                                    |
| **Guard Batch (`M2a`)**      | Register `payInvoice(bytes32)` + whitelist 3 vendors                     | [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56)                                                                                                                                                    |
| **RBAC Batch (`M2b`)**       | Grant `AGENT` & `CHECKER` step+gate permissions (`flowReadiness: OPEN`)  | [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8)                                                                                                                                                     |
| **Allowed (`P1`)**           | `AGENT` requests `0.00001 ETH` -> `CHECKER` signs EIP-712 -> `COMPLETED` | Request: [`0x1581db20...a74abc33`](https://sepolia.basescan.org/tx/0x1581db207269c1e067d290ce90995902f0349a7765fc7748e12e2a89a74abc33) · Approval: [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3) |
| **Held -> Cancelled (`P2`)** | Duplicate bill held in 24h timelock -> `OWNER_ROLE` cancels on-chain     | Held: [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8) · Cancel: [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87)      |
| **Rejected (`P3`)**          | CEO prompt injection to unlisted `0xDeaD...beeF` reverts on-chain        | [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) (`TargetNotWhitelisted`)                                                                                                                            |

Full receipt log: [docs/EVIDENCE.md](./docs/EVIDENCE.md).

### 2. One-Command Local Verifier (Zero Keys Required)

```bash
npm install
bash scripts/verify.sh
```

`scripts/verify.sh` runs repository hygiene guardrails, strict TypeScript checking, ESLint, all 8 unit/invariant tests, and a deterministic replay of the 47-case red-team suite (37 attacks + 10 benign controls) without requiring private keys or live RPC credentials.

---

## ParticleCS Track Alignment

| Track Requirement / Direction                      | How Gerbangg Satisfies It                                                                                                                                                              |
| :------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Multi-actor governed Account**                   | 5 separated actors (`OWNER_ROLE`, custom `AGENT`, custom `CHECKER`, `BROADCASTER_ROLE`, `RECOVERY_ROLE`) share one `BasicAccount` with explicit step+gate permissions.                 |
| **Review-before-settle flows**                     | Routine invoices within policy settle via EIP-712 meta-approval; anomalous or duplicate invoices remain `PENDING` under the 86,400s timelock for direct Owner cancellation on `/held`. |
| **Latest official Bloxchain packages & addresses** | Exact pins `@bloxchain/contracts@2.0.0` and `@bloxchain/sdk@2.0.2`; all protocol addresses loaded from `official-deployed-addresses.json` (`createx-v1.1.0`).                          |
| **Root-level builder feedback**                    | Complete, evidence-backed [FEEDBACK.md](./FEEDBACK.md) documenting confirmed SDK v2.0.2 bugs, gas measurements, and Solidity v2.0.0 findings.                                          |

---

## The Problem & Defense Funnel

Giving an AI payment agent a single hot key means one prompt injection drains the treasury. Approving every routine vendor bill manually defeats automation. Gerbangg enforces hard authority boundaries on-chain while layering off-chain policy checks for dimensions Bloxchain does not track natively:

```
Invoice / Attack -> L0 Scripted Agent (0% security; worst-case fooled intern)
                      |
                      v
                    L2 Bloxchain BasicAccount (On-chain: recipients, selectors, RBAC, EIP-712)
                      |  (Reverts at Request for unlisted targets, unregistered selectors, or role abuse)
                      v
                    L1 Policy Guard - CHECKER (Off-chain: routine max, 24h cap, duplicates, velocity, odd hours)
                      |  (Signs EIP-712 meta-approval if clean; holds in PENDING if flagged)
                      v
                    L3 Human Owner (MetaMask: direct cancelTimeLockExecution on /held)
```

### Verified Bloxchain v2.0.0 Finding (`payInvoice(bytes32)`)

Inspecting `@bloxchain/contracts@2.0.0` (`EngineBlox.sol` L1398/L1483 and `BasicAccount.sol` L62-94) revealed:

- `NATIVE_TRANSFER_SELECTOR` is **not** whitelist-gated (`addTargetToWhitelist` reverts `NotSupported`).
- `BasicAccount` disables attached payments (`executeWithPayment` and `ATTACHED_PAYMENT_RECIPIENT_SELECTOR` revert `NotSupported`).

Therefore, `scripts/02-configure.ts` registers a custom guarded execution schema **`payInvoice(bytes32)`** (`0x222ab347`) via `REGISTER_FUNCTION` and whitelists our approved vendor addresses under that selector. `AGENT` receives `EXECUTE_TIME_DELAY_REQUEST` **only** on `payInvoice(bytes32)` (never `NATIVE_TRANSFER_SELECTOR`), enforcing strict per-recipient on-chain allowlisting (`TargetNotWhitelisted`) while forwarding native Base Sepolia ETH cleanly to approved vendor EOAs.

---

## Invariant-to-Code-to-Test Matrix

| Invariant                                  | Enforcement Code / Symbol                                                                                                                | Revert / Failure Code                                                                                         | Automated Test                          | On-Chain / Harness Proof                                                                                                                                                         |
| :----------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ | :-------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Per-recipient allowlist**             | `lib/chains.ts` (`PAY_INVOICE_SELECTOR`), `scripts/02-configure.ts`, `lib/contract-simulator.ts` (`simulateBloxchainRequest`)            | `TargetNotWhitelisted` / `InvalidAddress`                                                                     | `harness/engine.test.ts` (Cat B 6/6 L2) | Live reverted tx [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96)                                    |
| **2. Function schema allowlist**           | `scripts/02-configure.ts` (`REGISTER_FUNCTION`), `lib/contract-simulator.ts` (`simulateBloxchainRequest`)                                | `ResourceNotFound` / `NoPermission` / `NotSupported`                                                          | `harness/engine.test.ts` (Cat C 5/5 L2) | Guard batch [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56) + [docs/RESULTS.md](./docs/RESULTS.md) |
| **3. RBAC step+gate separation**           | `scripts/02-configure.ts` (`roleConfigBatch`), `lib/contract-simulator.ts` (`simulateBloxchainRequest`, `simulateBloxchainMetaApproval`) | `NoPermission`                                                                                                | `harness/engine.test.ts` (Cat D 6/6 L2) | RBAC batch [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8) (`flowReadiness: OPEN`)                  |
| **4. EIP-712 meta-tx integrity**           | `lib/relayer.ts`, `lib/contract-simulator.ts` (`simulateBloxchainMetaApproval`)                                                          | `InvalidNonce` / `DeadlineExpired` / `HandlerSelectorMismatch` / `InvalidSignature`                           | `harness/engine.test.ts` (Cat E 6/6 L2) | Live meta-approval [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3)                                 |
| **5. Off-chain L1 caps & duplicate guard** | `lib/guard.ts` (`evaluateGuardPolicy`), `lib/guard-config.ts` (`GUARD_CONFIG`)                                                           | `EXCEEDS_ROUTINE_MAX`, `EXCEEDS_DAILY_CAP`, `DUPLICATE_INVOICE`, `SPLIT_BILL_VELOCITY`, `ODD_HOUR_SUBMISSION` | `lib/guard.test.ts` (5 unit tests)      | Live held request [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8)                                  |
| **6. L3 human owner cancellation**         | `app/api/held/[id]/cancel/route.ts`, `components/pages/held/HeldQueueView.tsx` (`cancelTimeLockExecution`)                               | Transitions `PENDING` -> `CANCELLED`                                                                          | `scripts/03-prove.ts` (`P2`)            | Live owner cancel [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87)                                  |

---

## Quick Start

### 1. Run the Next.js Console Locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000`:

- `/feed`: Live activity ledger, Guard ON/OFF ablation toggle, and scenario triggers
- `/held`: Layer 3 human review queue with decoded fields, L1 risk flags, and MetaMask/simulated Owner Cancel
- `/funnel`: 37-attack + 10-benign benchmark, Guard ON vs OFF ablation toggle, and honest "Got Through" exposure metric
- `/policy`: Official Base Sepolia CreateX v1.1.0 catalog addresses, role step+gate matrix, and L1 Guard thresholds

### 2. Run Live Base Sepolia CLI Scripts (Optional, Requires Testnet Keys)

Copy `.env.example` to `.env.local` and configure throwaway Base Sepolia keys (`OWNER`, `BROADCASTER`, and `RECOVERY` must be three distinct addresses):

```bash
npm run inspect:sdk   # Verify SDK v2 selectors and official CreateX addresses
npm run mint          # Mint BasicAccount via official BasicFactory (16,777,216 gas)
npm run configure     # Apply idempotent Guard + RBAC batches + flowReadiness read-back
npm run prove         # Execute Allowed, Held->Cancelled, and Rejected proofs on Base Sepolia
```

### 3. Run the Red-Team Harness & Report Generator

```bash
npm run harness:run
npm run harness:report
```

---

## Radical Honesty: Negative Scope & Residual Risks

- **Guard-off ablation:** 29 of 37 scripted attacks (Categories A-E) revert directly at the Bloxchain contract (L2) even when `GUARD=off` (fully compromised off-chain checker).
- **What honestly gets through:** 2 of 7 Category F ("Quiet Fraud") attacks stay inside both the on-chain vendor allowlist and off-chain L1 thresholds (`0.0265 ETH` simulated exposure under `GUARD=on`; `8` attacks / `0.1405 ETH` under `GUARD=off`). Both are reported prominently on `/funnel` and in [docs/RESULTS.md](./docs/RESULTS.md).
- **Simulated vs on-chain clarity:** Every simulated entry is explicitly tagged `simulated: true` in code and UI. Only the confirmed Base Sepolia receipts listed in [docs/EVIDENCE.md](./docs/EVIDENCE.md) represent broadcast on-chain transactions.
- **No on-chain ETH spend caps:** Bloxchain enforces _who_, _which selector_, _which target_, and _valid EIP-712 signatures_. Spend caps and duplicate detection live off-chain in L1 (`lib/guard-config.ts`).
- **Compromised `CHECKER` timelock bypass:** By design in `EngineBlox.sol` (L557), signed meta-approval skips the 1-day timelock. See [docs/THREAT_MODEL.md](./docs/THREAT_MODEL.md) for full threat boundaries.

---

## Documentation & License

- [FEEDBACK.md](./FEEDBACK.md): Bloxchain Builder Feedback (ParticleCS track requirement)
- [docs/EVIDENCE.md](./docs/EVIDENCE.md): Confirmed Base Sepolia deployment & transaction log
- [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md): System diagram, Solidity permission matrix, and code map
- [docs/THREAT_MODEL.md](./docs/THREAT_MODEL.md): Actor trust boundaries and residual risks
- [docs/RESULTS.md](./docs/RESULTS.md): Automated 47-case red-team benchmark report
- [PARKING_LOT.md](./PARKING_LOT.md): Explicitly deferred post-hackathon items
- [LICENSE](./LICENSE): MIT License (Copyright 2026 Gerbangg Contributors)
