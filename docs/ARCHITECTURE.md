# ARCHITECTURE.md: Gerbangg System Design

## 1. Multi-Actor Execution Sequence (`Base Sepolia 84532`)

Gerbangg separates authority across 5 distinct actors sharing a single unmodified Bloxchain `BasicAccount` (`0xd79f78Dff53094293ad0c9D738E799A81E86073C`):

```mermaid
sequenceDiagram
    autonumber
    participant INV as Invoice / Prompt Injection
    participant AG as L0 AGENT (Live Gemini or Scripted)
    participant BA as L2 BasicAccount (EngineBlox v2)
    participant CK as L1 CHECKER (Policy Guard)
    participant BR as BROADCASTER_ROLE
    participant OW as L3 OWNER_ROLE (MetaMask)

    INV->>AG: Malicious or routine invoice payload
    AG->>BA: executeWithTimeLock(payInvoice(bytes32), value)
    alt Unlisted target / bad selector / wrong role (P3)
        BA-->>AG: REVERT TargetNotWhitelisted / NoPermission
    else Passes allowlist -> PENDING (86,400s timelock)
        BA-->>CK: Emits TransactionRequested (txId)
        CK->>CK: Evaluate caps, duplicates, velocity, odd hours
        alt Clean routine invoice (P1)
            CK->>BR: EIP-712 raw-digest signature (SIGN_META_APPROVE)
            BR->>BA: approveTimeLockExecutionWithMetaTx(metaTx)
            BA-->>INV: Transfers ETH to allowlisted vendor (COMPLETED=5)
        else Flagged anomaly / duplicate (P2)
            CK-->>OW: Refuses signature -> surfaces in /held queue
            OW->>BA: cancelTimeLockExecution(txId)
            BA-->>OW: Marks tx CANCELLED (status=4)
        end
    end
```

## 2. Why Standard `BasicAccount` + `REGISTER_FUNCTION` Instead of a Custom Fork

Auditing `@bloxchain/contracts@2.0.0` revealed:

- `EngineBlox.sol` (L1398, L1483) reverts `NotSupported()` on `addTargetToWhitelist(NATIVE_TRANSFER_SELECTOR, ...)` and skips target whitelisting for raw native transfers.
- `BasicAccount.sol` (L62-94) disables attached payments (`NotSupported`).

Instead of introducing unaudited custom Solidity, `scripts/02-configure.ts` registers a custom selector `payInvoice(bytes32)` (`0x222ab347`) via `REGISTER_FUNCTION`, whitelists approved vendor EOAs under `0x222ab347`, and restricts `AGENT` strictly to `0x222ab347`. When an approved vendor is an EOA, the EVM accepts calldata with `msg.value` and forwards native Base Sepolia ETH cleanly while enforcing `TargetNotWhitelisted` at the `BasicAccount` Request boundary.

## 3. Verified Solidity Permission Matrix (`@bloxchain/contracts@2.0.0`)

Every action in `EngineBlox.sol` requires **both** a grant on the execution selector (`step`) and the same `TxAction` on the controller entry selector (`gate`):

| Role               | Execution Selector (`payInvoice(bytes32)`) | Handler Gate Selector                                                                    |
| ------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `AGENT`            | `EXECUTE_TIME_DELAY_REQUEST`               | `EXECUTE_WITH_TIMELOCK_SELECTOR` (`0xe85b3c5e`)                                          |
| `CHECKER`          | `SIGN_META_APPROVE`                        | `APPROVE_TIMELOCK_EXECUTION_META_SELECTOR` (`0x532abced`)                                |
| `BROADCASTER_ROLE` | `EXECUTE_META_APPROVE`                     | `APPROVE_TIMELOCK_EXECUTION_META_SELECTOR` (default in `GuardControllerDefinitions.sol`) |
| `OWNER_ROLE`       | `EXECUTE_TIME_DELAY_CANCEL`                | `CANCEL_TIMELOCK_EXECUTION_SELECTOR` (default in `GuardControllerDefinitions.sol`)       |

## 4. Measured Base Sepolia Gas & Contract Parameters

All values below were measured directly from confirmed receipts on Base Sepolia (`84532`) and are independently re-checked by `node scripts/verify-onchain.mjs`:

| Operation                             |      Block | Measured Gas Used | Notes                                                                 |
| ------------------------------------- | ---------: | ----------------: | --------------------------------------------------------------------- |
| Mint `BasicAccount` clone (`M1`)      | `67463579` |      `16,152,497` | `45B` EIP-1167 minimal proxy via official `BasicFactory`              |
| Guard Config Batch (`M2a`, 4 actions) | `67468624` |       `1,606,628` | Exceeded SDK default `1,000,000` envelope (reported in `FEEDBACK.md`) |
| RBAC Config Batch (`M2b`, 10 actions) | `67470802` |       `3,952,491` | Verified `flowReadiness: OPEN` (3/3 targets, 4/4 grants)              |
| Request `payInvoice` (`P1` / `P2`)    | `67473531` |         `393,776` | Creates `PENDING` tx under `86,400s` timelock                         |
| EIP-712 Meta-Approval (`P1`)          | `67473544` |         `211,833` | Relayed by `BROADCASTER_ROLE`; settles ETH to vendor                  |
| Direct Owner Cancel (`P2`)            | `67473560` |         `119,868` | Direct `OWNER_ROLE` call; no EIP-712 signature needed                 |
| Rejected Unlisted Target (`P3`)       | `67473565` |          `59,179` | Reverts `TargetNotWhitelisted` (`status=0`) at Request                |

## 5. Code Map

- `lib/chains.ts`: Single chain config (`baseSepolia`), official addresses loaded from `@bloxchain/contracts/official-deployed-addresses.json`, `PAY_INVOICE_SELECTOR`, and gas envelopes.
- `lib/guard-config.ts`: Single off-chain Policy Guard config (`DAILY_CAP_ETH`, `ROUTINE_MAX_ETH`, `DUPLICATE_WINDOW_DAYS`, approved vendors, consistent `0xDeaD...beeF` attacker).
- `lib/guard.ts`: Pure deterministic L1 Policy Guard rules (`evaluateGuardPolicy`) with 5 unit tests in `lib/guard.test.ts`.
- `lib/live-agent.ts`, `lib/live-agent-samples.ts` & `lib/base-sepolia-probe.ts`: Server-only Live Gemini Naive Intern (`gemini-4-hydrogen` primary with automatic `gemini-3.1-flash-lite` fallback), zero-gas Base Sepolia `eth_call` probe against the deployed `BasicAccount`, and 7 unit tests in `lib/live-agent.test.ts`.
- `lib/contract-simulator.ts`: Faithful offline mirror of `EngineBlox.sol` v2.0.0 validation order (all outputs strictly marked `simulated: true`).
- `lib/bloxchain.ts` & `lib/relayer.ts`: Real `@bloxchain/sdk@2.0.2` wrappers, `BUILT_IN_ROLE_HASHES` workaround for SDK v2.0.2 `bytes66` bug, EIP-712 raw-digest signer, `flowReadiness` probe, and Broadcaster relayer.
- `harness/`: 37 scripted attacks (`category-a.json` to `category-f.json`) + 10 benign controls (`benign.json`), pure runner (`engine.ts`), 3 invariant tests (`engine.test.ts`), and CLI scripts (`run.ts`, `report.ts`).
- `stores/` & `types/`: Zustand client console store with `AbortController` race cancellation, 3-step judge onboarding tracker, and shared TypeScript barrels.
- `app/` & `components/`: Next.js App Router console (`/feed`, `/held`, `/funnel`, `/policy`), modular page barrels, and API routes (`/api/attempts`, `/api/agent/run`, `/api/held/[id]/cancel`, `/api/harness`, `/api/policy`).
- `scripts/verify-onchain.mjs`, `scripts/verify.sh` & `scripts/check-hygiene.mjs`: Zero-install 19-check live RPC claim & `eth_call` verifier, 5-stage offline verifier (15 unit tests), and strict repo hygiene guardrails.
