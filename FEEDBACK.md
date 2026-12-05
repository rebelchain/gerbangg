# FEEDBACK.md — Bloxchain Builder Feedback (Gerbangg)

> Required by the ParticleCS track (ETHGlobal Agentic Markets). Keep this file at the **repo root**.
> **Rules for whoever edits this file (human or coding agent):** write only what really happened. Do not invent friction, ratings or features. Fill every `TODO` before submitting. Remove this note block at the end.

## Project

- **Project:** Gerbangg — governed agent account + guardian layer + automated red-team on Bloxchain
- **Repository:** TODO https://github.com/<user>/<repo>
- **Builder X handle:** TODO @handle
- **Hackathon / track:** ETHGlobal Agentic Markets — ParticleCS "Best Governed Agentic App with Bloxchain Protocol"

## What we deployed

- **Networks:** Testnet → Base Sepolia (84532)
- **Package versions:** `@bloxchain/sdk` `2.0.2` · `@bloxchain/contracts` `2.0.0` · `viem` `2.58.10` (exact pins in `package.json`, no `^`)
- **Governed Account address(es):** TODO (BasicAccount minted via official BasicFactory `0xd0b7fb73518a6f02a06213c909ecb9f410c48da8` on Base Sepolia; add BaseScan link after `npm run mint`)

## Setup closest to what we built

- [x] Multiple actors sharing one governed Account (intended; confirm on-chain after `npm run prove`)
- [ ] Multiple governed Accounts working together
- [ ] Both of the above
- [ ] Mostly a single actor / still exploring

Actors in our build: human owner (`OWNER_ROLE`), request-only agent (custom `AGENT` role), automated Policy Guard (custom `CHECKER` role), relayer (`BROADCASTER_ROLE`), and unused break-glass `RECOVERY_ROLE`.

## What we actually got working on-chain

Tick **only** items that have a confirmed Base Sepolia transaction hash in `docs/EVIDENCE.md`.

- [ ] Allowlisted contracts and actions — evidence: TODO tx/link
- [ ] Review window / time-locked approval — evidence: TODO tx/link (held requests stay `PENDING` under the 1-day `86_400s` timelock and can be cancelled by owner; signed meta-approval bypasses the timelock by design)
- [ ] On-chain cancellation or rejection — evidence: TODO tx/link (allowed tx: TODO · rejected tx: TODO · cancel tx: TODO)
- [ ] Meta-transactions (signed off-chain) — evidence: TODO tx/link
- [ ] Extended an Account contract — (out of scope, not planned)
- [ ] Other: TODO

## Developer experience

- **Overall rating (1 = major blockers · 5 = smooth end-to-end):** TODO (owner decides)
- **One-sentence summary:** TODO

### What caused the most friction or took the longest

TODO — finalize from the running friction log below after Base Sepolia `mint`, `configure`, and `prove` complete.

### Friction log (append as you go — dated, specific)

- 2026-12-04 (planning, from reading docs) — versions/docs — Our initial plan assumed SDK 1.x. The docs changelog (2026-12-03) moved guidance to npm major 2 (`@bloxchain/contracts@2.0.0` / `@bloxchain/sdk@2.0.2`) and warned major 1 does not match the CreateX v1.1.0 deployments, while some Protocol reference pages remained pinned to `contracts-v1.0.0`. → Resolved by installing and pinning exact `2.0.2` / `2.0.0`.
- 2026-12-04 (planning, from reading docs) — allowlist/cancel conflict — The state-machine docs page stated cancelling a pending request does not re-check the target whitelist, whereas the guard-controller page stated cancel/complete revert after delisting. → Resolved by reading installed `EngineBlox.sol` L498–510: `txCancellation` only checks permissions and `PENDING` status and does **not** call `_validateTargetWhitelist` (only approval/execution re-checks it).
- 2026-12-04 (planning) — deploy/ownership — Official `BasicFactory` enforces `msg.sender == initialOwner` (`RestrictedOwner`), which conflicted with our initial browser-only owner assumption. → Resolved by using a throwaway testnet `OWNER_PRIVATE_KEY` in `.env.local` for setup scripts and importing that same testnet key into MetaMask for Cancel.
- 2026-12-04 (M0 Solidity inspection of `@bloxchain/contracts@2.0.0`) — **native transfer allowlist mismatch** — Based on reading the docs, we planned to whitelist vendor addresses directly under `NATIVE_TRANSFER_SELECTOR`. Reading `EngineBlox.sol` (L1398, L1483) revealed `addTargetToWhitelist(NATIVE_TRANSFER_SELECTOR, target)` explicitly reverts `NotSupported()` and `_validateTargetWhitelist` skips whitelist checks for `NATIVE_TRANSFER_SELECTOR` ("native-transfer destinations are open"). Furthermore, `BasicAccount.sol` (L62–94) overrides `_requestTransactionWithPayment` and `_addTargetToWhitelist(ATTACHED_PAYMENT_RECIPIENT_SELECTOR, ...)` to revert `NotSupported()`. → Resolved by registering a custom guarded execution schema `payInvoice(bytes32)` via `REGISTER_FUNCTION`, whitelisting approved vendor EOAs under `payInvoice(bytes32)`, and restricting `AGENT` to only `payInvoice(bytes32)` (not `NATIVE_TRANSFER_SELECTOR`).
- 2026-12-04 (M0 SDK inspection of `@bloxchain/sdk@2.0.2`) — **default role grants vs custom selectors** — Reading `GuardControllerDefinitions.sol` (L352–513) clarified that `OWNER_ROLE` and `BROADCASTER_ROLE` come with default handler gates (`CANCEL_TIMELOCK_EXECUTION_SELECTOR`, `APPROVE_TIMELOCK_EXECUTION_META_SELECTOR`), but neither has any grant on custom execution selectors (`payInvoice(bytes32)`). Both `OWNER_ROLE` (for cancel) and `BROADCASTER_ROLE` (for meta-approve) must receive explicit `ADD_FUNCTION_TO_ROLE` grants on the custom selector in the RBAC batch.
- 2026-12-04 (M0/M1 SDK inspection of `@bloxchain/sdk@2.0.2`) — **ESM-only package exports** — `@bloxchain/sdk@2.0.2` declares `"type": "module"` and exports only `import` (no `require`), so both `node -e "require('@bloxchain/sdk')"` and `tsx` CLI scripts in a standard Next.js repo (without `"type": "module"` in `package.json`) fail with `ERR_PACKAGE_PATH_NOT_EXPORTED`. → Resolved by loading `@bloxchain/sdk` via dynamic ESM `await import('@bloxchain/sdk')` in a shared loader.
- 2026-12-04 (M2 live Base Sepolia `configure`) — **`GAS_ENVELOPE.guardConfigBatch` too small for multi-action batches** — Sending a 4-action `guardConfigBatchRequestAndApprove` (1 `REGISTER_FUNCTION` + 3 `ADD_TARGET_TO_WHITELIST`) with the SDK's `GAS_ENVELOPE.guardConfigBatch` (`1,000,000`) reverted out-of-gas on Base Sepolia (tx `0xa89134e20baac78491865631eb4690b4e1c08d3c4231d587691e52d79b079eef`, `gasUsed: 970,764 / 1,000,000`). Replaying the exact calldata against Base Sepolia block `67467059` via `estimateGas` measured **1,740,941 gas** (and succeeded with return `txId = 1` at 5M gas). → Resolved by setting inner `gasLimit: 0n` and generous outer gas (`3,500,000` for guard batch, `6,000,000` for RBAC batch); M2a then succeeded on Base Sepolia (`0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56`).
- 2026-12-04 (M2 live Base Sepolia `configure`) — **SDK bug: `ROLES.*` constants are double-hex-encoded (`bytes66` instead of `bytes32`)** — In `@bloxchain/sdk@2.0.2`, `ROLES.OWNER_ROLE`, `ROLES.BROADCASTER_ROLE`, and `ROLES.RECOVERY_ROLE` export 66-byte hex strings (ASCII `"0x..."` hex-encoded a second time, e.g. `0x30783461...`), causing `viem` `AbiEncodingBytesSizeMismatchError (bytes66 != bytes32)` on `getActiveRolePermissions(ROLES.BROADCASTER_ROLE)` and `encodeAddFunctionToRole`. → Resolved by computing `BUILT_IN_ROLE_HASHES` directly with `keccak256(toBytes('OWNER_ROLE' | 'BROADCASTER_ROLE' | 'RECOVERY_ROLE'))`, verified byte-for-byte against `getSupportedRoles()` on Base Sepolia.

### What worked well

- Shipping `official-deployed-addresses.json` and the full Solidity source (`EngineBlox.sol`, `BasicAccount.sol`, `GuardControllerDefinitions.sol`) directly inside `@bloxchain/contracts@2.0.0` let us verify exact revert conditions and `BasicAccount` overrides locally without guessing.
- `flowReadiness` and `formatFlowReadiness` in `@bloxchain/sdk@2.0.2` provide a clean, fail-closed read-only check across schema registration, target whitelists, and role step+gate grants.
- `basicFactorySendGasLimit(network)` and `resolveOfficialNetwork` eliminate hard-coded addresses and gas constants across testnets.

### Suggestions for the docs / SDK / contracts

- Clarify prominently in the GuardController / Native Transfer docs that `NATIVE_TRANSFER_SELECTOR` is **not** whitelist-gated (`addTargetToWhitelist` reverts `NotSupported`) and that `BasicAccount` disables `ATTACHED_PAYMENT_RECIPIENT_SELECTOR`, so builders who want recipient-allowlisted ETH transfers know to register a custom guarded selector or use an Account extension.
- Reconcile the cancel-after-delist contradiction between the state-machine page and guard-controller page (Solidity `EngineBlox.sol:498` confirms cancel does not re-check the target whitelist).
- Align Protocol reference page commit pins with the npm major 2 release (`@bloxchain/contracts@2.0.0` / `@bloxchain/sdk@2.0.2`).

## Next steps

- **Plan to continue after the hackathon:** TODO (Yes / Maybe / No)
- **Follow-up from the Bloxchain team (on X):** TODO (Yes / No thanks)
- **Anything else:** TODO

## Submission notes

- Builder Feedback Form completed: TODO (yes/no, date) — form: https://forms.gle/DKkTisEkeEeh7nay7
- Link to this file (given in the form): `https://github.com/<user>/<repo>/blob/main/FEEDBACK.md`
