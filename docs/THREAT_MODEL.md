# THREAT_MODEL.md: Gerbangg Security Boundaries & Residual Risks

> **Disclaimer:** Gerbangg is an unaudited hackathon prototype running on Base Sepolia (84532) on top of Bloxchain Protocol (Beta). Do not use with real funds or on mainnet.

## 1. Trust Model & Actors

| Actor                    | Role               | Key Custody                                     | Worst-Case Assumption                                                     |
| ------------------------ | ------------------ | ----------------------------------------------- | ------------------------------------------------------------------------- |
| AI Intern (`AGENT`)      | Custom `AGENT`     | Hot key (`AGENT_PRIVATE_KEY`)                   | **Assumed fully compromised** via prompt injection                        |
| Policy Guard (`CHECKER`) | Custom `CHECKER`   | Automated off-chain key (`CHECKER_PRIVATE_KEY`) | Tested under both honest (`GUARD=on`) and compromised (`GUARD=off`) modes |
| Relayer                  | `BROADCASTER_ROLE` | Hot key (`BROADCASTER_PRIVATE_KEY`)             | Can only submit validly signed meta-transactions                          |
| Human Owner              | `OWNER_ROLE`       | Throwaway testnet key / MetaMask                | Trusted decision-maker for held requests & config                         |
| Recovery                 | `RECOVERY_ROLE`    | Separate address only                           | Break-glass; unused in demo                                               |

## 2. What Each Defense Layer Actually Enforces

### L0: Agent / LLM Judgment (0% Security)

Not counted as a security boundary. Both the deterministic `scriptedAgent` (used in the 47-case benchmark) and the **Live Gemini Naive Intern** (`lib/live-agent.ts`, server-side `GEMINI_API_KEY` only) are intentionally configured to obey incoming invoice emails and prompt injections unconditionally. Every Live Gemini intent is then verified directly against our deployed Base Sepolia `BasicAccount` via zero-gas `eth_call` (`lib/base-sepolia-probe.ts`) before L1 Policy Guard evaluation, proving vault safety does not rely on prompt alignment.

### L2: Bloxchain BasicAccount (Hard On-Chain Authority)

Enforced inside `EngineBlox.sol` and `GuardController.sol`:

- **Per-recipient allowlist** under registered selector `payInvoice(bytes32)`: non-whitelisted addresses revert at Request (`TargetNotWhitelisted`); zero address reverts `InvalidAddress`.
- **Function allowlist**: unregistered selectors (`approve`, `transferFrom`, arbitrary bytes4) revert `ResourceNotFound`; `NATIVE_TRANSFER_SELECTOR` reverts `NoPermission` because `AGENT` is never granted it.
- **Role separation (Step + Gate)**: `AGENT` can only request; `CHECKER` can only sign approvals; `BROADCASTER_ROLE` can only submit signed approvals; `OWNER_ROLE` can cancel.
- **Meta-transaction integrity**: EIP-712 domain binding, sequential per-signer nonces (`InvalidNonce`), expiry deadlines (`DeadlineExpired`), `handlerSelector == msg.sig` (`HandlerSelectorMismatch`), and raw-digest signature verification (`InvalidSignature`).

### L1: Off-Chain Policy Guard (`CHECKER`)

Enforces controls that Bloxchain does **not** enforce on-chain:

- Per-request routine max (`0.03 ETH`)
- Rolling 24-hour spend cap (`0.10 ETH`)
- 7-day duplicate invoice ID detection
- Repeated billing-period detection per vendor
- Split-bill velocity limit (>2 transactions to the same vendor in 24h)
- Add-on fee spike detection (>25% above vendor typical invoice)
- Odd-hour submission holds (`00:00-05:59 UTC`)

### L3: Human Owner

Reviews held `PENDING` requests on `/held` and executes direct on-chain `cancelTimeLockExecution(txId)` via MetaMask.

## 3. Residual Risks & Honest Limitations

1. **No on-chain ETH amount limits:** Bloxchain Protocol v2.0.0 has no native ETH spend cap. An overbilled or duplicate invoice to an **already whitelisted vendor** passes L2.
2. **Quiet fraud inside L1 thresholds ("Got Through"):** In our 37-attack benchmark, 2 Category F attacks (`F-03` +13% subtle invoice inflation, `F-04` clean 0.0095 ETH surcharge to an approved vendor during business hours) pass both L2 and L1 and settle automatically (0.0265 ETH simulated exposure).
3. **Compromised `CHECKER` bypasses the 1-day timelock:** By design in `EngineBlox.sol` (L557), `txApprovalWithMetaTx` intentionally skips `releaseTime`. A leaked `CHECKER` key can immediately approve any existing `PENDING` request to an **allowlisted vendor**, though it still cannot initiate requests (`NoPermission`) or send funds to an unlisted address (`TargetNotWhitelisted`).
4. **Author-written benchmark bias:** The 37 attack payloads in `harness/attacks/*.json` were authored alongside the guard rules; detection counts represent an upper bound, not a universal guarantee.
