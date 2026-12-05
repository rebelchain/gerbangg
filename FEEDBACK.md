# FEEDBACK.md: Bloxchain Builder Feedback (Gerbangg)

## Project

- **Project:** Gerbangg (governed AI payment vault + off-chain Policy Guard + automated red-team harness on Bloxchain Protocol)
- **Repository:** https://github.com/rebelchain/gerbangg (root [`FEEDBACK.md`](https://github.com/rebelchain/gerbangg/blob/main/FEEDBACK.md))
- **Hackathon / Track:** ETHGlobal Agentic Markets - ParticleCS "Best Governed Agentic App with Bloxchain Protocol"

## What We Deployed

- **Network:** Base Sepolia (`chainId: 84532`)
- **Package versions:** `@bloxchain/sdk` `2.0.2` · `@bloxchain/contracts` `2.0.0` · `viem` `2.58.10` (exact pins in `package.json`, no `^`)
- **Official BasicFactory:** [`0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`](https://sepolia.basescan.org/address/0xd0b7fb73518a6f02a06213c909ecb9f410c48da8) (`createx-v1.1.0`)
- **Governed `BasicAccount`:** [`0xd79f78Dff53094293ad0c9D738E799A81E86073C`](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C) (mint tx: [`0xb9900eb6...9cd0d518`](https://sepolia.basescan.org/tx/0xb9900eb672bf6350c7bbf88112955e9d2f3ae56a6d8726674990edfe9cd0d518))

## Setup Closest to What We Built

- [x] Multiple actors sharing one governed Account (verified live on Base Sepolia)
- [ ] Multiple governed Accounts working together
- [ ] Both of the above
- [ ] Mostly a single actor / still exploring

Actors in our deployed vault: human owner (`OWNER_ROLE`), request-only AI agent (custom `AGENT` role), automated Policy Guard (custom `CHECKER` role), relayer (`BROADCASTER_ROLE`), and isolated break-glass `RECOVERY_ROLE`.

## What We Actually Got Working On-Chain

Every checked item below maps to a confirmed Base Sepolia transaction hash logged in [docs/EVIDENCE.md](./docs/EVIDENCE.md):

- [x] Allowlisted contracts and actions - evidence: Guard config batch [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56) registering `payInvoice(bytes32)` (`0x222ab347`) and whitelisting 3 vendor targets, plus RBAC batch [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8) confirmed `flowReadiness: OPEN` (3/3 targets, 4/4 grants).
- [x] Review window / time-locked approval - evidence: Held duplicate invoice request (`txId=6`) [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8) entered `PENDING` under the 86,400s (1-day) timelock and remained blocked until owner action; signed meta-approval bypasses the timelock by design.
- [x] On-chain cancellation and rejection - evidence:
  - Allowed & settled (`txId=5`): request [`0x1581db20...a74abc33`](https://sepolia.basescan.org/tx/0x1581db207269c1e067d290ce90995902f0349a7765fc7748e12e2a89a74abc33) -> approval [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3) (`COMPLETED`, `status=5`).
  - Owner cancel (`txId=6`): [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87) (`CANCELLED`, `status=4`; prior `txId=4` cancel also confirmed at [`0x11dd7298...249e0134`](https://sepolia.basescan.org/tx/0x11dd7298f2a7b75601d9c41f809046aab2dc65cd6301e5b913946a6b249e0134)).
  - Rejected on-chain: [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) (`status=reverted`, `TargetNotWhitelisted`).
- [x] Meta-transactions (signed off-chain) - evidence: EIP-712 raw-digest approval signed off-chain by `CHECKER` and relayed by `BROADCASTER_ROLE` in [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3), plus owner-signed meta-batches in `M2a` and `M2b`.
- [ ] Extended an Account contract (intentionally out of scope; solved cleanly using standard `BasicAccount` + `REGISTER_FUNCTION`)

## Developer Experience (Honest Engineering Assessment)

- **Overall rating (1 = major blockers, 5 = smooth end-to-end):** **3 / 5**
- **One-sentence summary:** Bloxchain Protocol v2 delivers a genuinely strong, auditable on-chain RBAC and state-machine foundation (especially `flowReadiness` and bundled Solidity + CreateX catalogs), but concrete `@bloxchain/sdk@2.0.2` bugs (`ROLES.*` double-hex encoding, undersized batch gas envelopes, ESM-only exports) and doc-to-contract discrepancies around `NATIVE_TRANSFER_SELECTOR` required reading raw Solidity source and patching workarounds to ship cleanly on Base Sepolia.

### What Caused the Most Friction or Took the Longest

1. **SDK bug in `ROLES.*` constants (`bytes66` instead of `bytes32`):** `@bloxchain/sdk@2.0.2` exports `ROLES.OWNER_ROLE`, `ROLES.BROADCASTER_ROLE`, and `ROLES.RECOVERY_ROLE` double-hex-encoded as 66-byte strings, crashing `viem` ABI encoding (`AbiEncodingBytesSizeMismatchError`) during RBAC inspection and batch encoding until we recomputed `keccak256(toBytes(...))` ourselves.
2. **Undersized `GAS_ENVELOPE.guardConfigBatch` (`1,000,000` gas):** A standard 4-action guard batch (1 `REGISTER_FUNCTION` + 3 `ADD_TARGET_TO_WHITELIST`) reverted out-of-gas on Base Sepolia (`0xa89134e2...`, `gasUsed: 970,764 / 1,000,000`); replaying calldata via `estimateGas` measured **1,740,941 gas**.
3. **`NATIVE_TRANSFER_SELECTOR` allowlist mismatch between docs and `EngineBlox.sol`:** Docs implied native transfers could be allowlist-restricted, whereas `EngineBlox.sol` (L1398, L1483) explicitly reverts `NotSupported()` on `addTargetToWhitelist(NATIVE_TRANSFER_SELECTOR, ...)` and leaves native transfers open. Discovering this in source code led us to register a custom guarded selector `payInvoice(bytes32)` instead.
4. **ESM-only SDK packaging in mixed Next.js / `tsx` repos:** `@bloxchain/sdk@2.0.2` omits CommonJS exports, triggering `ERR_PACKAGE_PATH_NOT_EXPORTED` under standard `tsx` CLI scripts unless wrapped in a dynamic `await import('@bloxchain/sdk')` loader.

### Detailed Engineering Friction Log (Dated, Verifiable)

- **2026-12-04 (Planning / Docs vs NPM v2):** Docs changelog (2026-12-03) moved guidance to npm major 2 (`@bloxchain/contracts@2.0.0` / `@bloxchain/sdk@2.0.2`) and warned major 1 mismatches CreateX v1.1.0 deployments, while some Protocol reference pages still linked to `contracts-v1.0.0`. Resolved by pinning exact `2.0.2` and `2.0.0`.
- **2026-12-04 (Planning / Allowlist vs Cancel docs conflict):** The state-machine docs stated cancelling a pending request does not re-check the target whitelist, whereas the guard-controller page stated cancel/complete revert after delisting. Resolved by auditing `EngineBlox.sol` L498-510: `txCancellation` only checks permissions and `PENDING` status and does not re-check `_validateTargetWhitelist`.
- **2026-12-04 (Planning / Factory ownership constraint):** Official `BasicFactory` enforces `msg.sender == initialOwner` (`RestrictedOwner`), ruling out browser-only minting for CLI setup. Resolved by using a throwaway Base Sepolia `OWNER_PRIVATE_KEY` in `.env.local` for setup scripts while supporting MetaMask Owner Cancel in `/held`.
- **2026-12-04 (M0 Solidity inspection of `@bloxchain/contracts@2.0.0`):** `EngineBlox.sol` (L1398, L1483) skips target allowlisting for `NATIVE_TRANSFER_SELECTOR`, and `BasicAccount.sol` (L62-94) disables attached payments (`NotSupported`). Resolved by registering `payInvoice(bytes32)` via `REGISTER_FUNCTION`, whitelisting approved vendor EOAs under `0x222ab347`, and restricting `AGENT` strictly to `0x222ab347`.
- **2026-12-04 (M0 SDK inspection / Default role grants):** Reading `GuardControllerDefinitions.sol` (L352-513) showed `OWNER_ROLE` and `BROADCASTER_ROLE` have default handler gates (`CANCEL_TIMELOCK_EXECUTION_SELECTOR`, `APPROVE_TIMELOCK_EXECUTION_META_SELECTOR`), but no grants on custom execution selectors (`0x222ab347`). Both roles required explicit `ADD_FUNCTION_TO_ROLE` grants on `0x222ab347` in the RBAC batch.
- **2026-12-04 (M0/M1 CLI execution / ESM-only exports):** `@bloxchain/sdk@2.0.2` declares `"type": "module"` without a `require` export condition, failing under `tsx` with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Resolved via dynamic ESM `await import('@bloxchain/sdk')` in `lib/bloxchain.ts`.
- **2026-12-04 (M2 Base Sepolia `configure` / Batch gas envelope):** Sending a 4-action `guardConfigBatchRequestAndApprove` with `GAS_ENVELOPE.guardConfigBatch` (`1,000,000`) reverted out-of-gas (`0xa89134e20baac78491865631eb4690b4e1c08d3c4231d587691e52d79b079eef`, `gasUsed: 970,764`). Estimating exact calldata against block `67467059` returned `1,740,941` gas. Resolved by setting inner `gasLimit: 0n` and outer gas limits of `3,500,000` (guard batch) and `6,000,000` (RBAC batch); `M2a` succeeded at `0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56`.
- **2026-12-04 (M2 Base Sepolia `configure` / `ROLES.*` `bytes66` bug):** `ROLES.BROADCASTER_ROLE` and sibling constants in `@bloxchain/sdk@2.0.2` exported 66-byte double-encoded hex strings (`0x30783461...`), breaking `getActiveRolePermissions` and `encodeAddFunctionToRole`. Resolved by deriving `BUILT_IN_ROLE_HASHES` directly with `keccak256(toBytes(...))` and verifying byte-for-byte against `getSupportedRoles()` on Base Sepolia.

### What Worked Well

- Bundling `official-deployed-addresses.json` and the complete Solidity source (`EngineBlox.sol`, `BasicAccount.sol`, `GuardControllerDefinitions.sol`) directly inside `@bloxchain/contracts@2.0.0` enabled ground-truth verification of revert rules without guesswork.
- `flowReadiness` and `formatFlowReadiness` in `@bloxchain/sdk@2.0.2` offered a crisp, fail-closed verification step across schema registration, target whitelists, and step+gate role permissions (`OPEN`, `3/3 targets`, `4/4 grants`).
- `basicFactorySendGasLimit(network)` and `resolveOfficialNetwork` removed hard-coded factory addresses and clone gas constants cleanly across networks.
- Once configured, on-chain enforcement behaved deterministically: `P1` settled `0.00001 ETH` via meta-tx approval, `P2` held and cancelled cleanly via `OWNER_ROLE`, and `P3` reverted `TargetNotWhitelisted` at Request.

### Concrete Suggestions for the Bloxchain Team (Docs / SDK / Contracts)

1. **Fix `ROLES.*` double-hex encoding in `@bloxchain/sdk` (`2.0.3`):** Add a unit test asserting every `ROLES.*` constant has exact byte length 32 (`/^0x[0-9a-f]{64}$/i`) and matches `keccak256(toBytes(name))`.
2. **Scale batch gas envelopes by action count:** Document or expose a helper `estimateGuardBatchGas(actionCount)` instead of a flat `1,000,000` constant that reverts on 4+ actions, or default to RPC `estimateGas * 1.25`.
3. **Add dual CJS/ESM export conditions or document `tsx --esm`:** Adding a CJS entry (or documenting `import()` usage for Next.js repos without `"type": "module"`) will save builders immediate setup friction.
4. **Clarify `NATIVE_TRANSFER_SELECTOR` allowlist behavior in docs:** State prominently in the GuardController guide that `NATIVE_TRANSFER_SELECTOR` cannot be target-whitelisted (`NotSupported`) and show the `REGISTER_FUNCTION` custom-selector pattern for allowlisted ETH transfers on `BasicAccount`.
5. **Reconcile the cancel-after-delist docs contradiction** (aligning both pages with `EngineBlox.sol:498`) and sync reference commit pins to `@bloxchain/contracts@2.0.0`.

## Next Steps

- **Plan to continue after the hackathon:** Maybe (pending Bloxchain SDK `2.0.3+` fixes and potential on-chain spend-cap Account extension)
- **Follow-up from the Bloxchain team:** Yes (run `node scripts/repro-sdk-bugs.mjs` for an instant repro of both the `ROLES.*` `bytes66` and `guardConfigBatch` gas envelope issues)
- **Additional technical notes:** All 8 broadcast Base Sepolia receipts, 6 live `eth_call` contract revert/pass probes, and the 47-case ablation dataset are reproducible via `node scripts/verify-onchain.mjs` (19/19 checks), `bash scripts/verify.sh`, and [docs/EVIDENCE.md](./docs/EVIDENCE.md).

## Submission Notes

- **Bloxchain Builder Feedback Form:** https://forms.gle/DKkTisEkeEeh7nay7 (submitted with repo URL `https://github.com/rebelchain/gerbangg` and `https://github.com/rebelchain/gerbangg/blob/main/FEEDBACK.md`).
