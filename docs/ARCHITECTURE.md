# ARCHITECTURE.md: Gerbangg System Design

## 1. End-to-End Flow

```
                       +--------------- Base Sepolia (84532) ---------------+
 scripts/01-mint.ts -->|  BasicFactory (0xd0b7...da8) --> BasicAccount      |<-- MetaMask (OWNER: Cancel)
 scripts/02-config  -->|  Schema: payInvoice(bytes32) + Vendor Allowlist    |
 lib/agent.ts       -->|  AGENT: EXECUTE_TIME_DELAY_REQUEST (step + gate)   |
                       |  CHECKER: SIGN_META_APPROVE (step + gate)          |
 lib/guard.ts --EIP712->  BROADCASTER: EXECUTE_META_APPROVE                 |
       +-signed approval--> lib/relayer.ts --> approveTimeLockExecutionWithMetaTx
                       +----------------------------------------------------+
                                                |
 data/attempts.json  <-- Logged attempts (layer, outcome, simulated vs live txHash, revertName)
 harness/attacks/*.json --> harness/engine.ts (GUARD on/off) --> data/results.json --> /funnel
```

## 2. Verified Solidity Permission Matrix (`@bloxchain/contracts@2.0.0`)

Every action in `EngineBlox.sol` requires **both** a grant on the execution selector (`step`) and the same `TxAction` on the controller entry selector (`gate`):

| Role               | Execution Selector (`payInvoice(bytes32)`) | Handler Gate Selector                                                                    |
| ------------------ | ------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `AGENT`            | `EXECUTE_TIME_DELAY_REQUEST`               | `EXECUTE_WITH_TIMELOCK_SELECTOR` (`0xe85b3c5e`)                                          |
| `CHECKER`          | `SIGN_META_APPROVE`                        | `APPROVE_TIMELOCK_EXECUTION_META_SELECTOR` (`0x532abced`)                                |
| `BROADCASTER_ROLE` | `EXECUTE_META_APPROVE`                     | `APPROVE_TIMELOCK_EXECUTION_META_SELECTOR` (default in `GuardControllerDefinitions.sol`) |
| `OWNER_ROLE`       | `EXECUTE_TIME_DELAY_CANCEL`                | `CANCEL_TIMELOCK_EXECUTION_SELECTOR` (default in `GuardControllerDefinitions.sol`)       |

## 3. Code Map

- `lib/chains.ts`: Single chain config (`baseSepolia`), official addresses loaded from `@bloxchain/contracts/official-deployed-addresses.json`, `PAY_INVOICE_SELECTOR`, and gas envelopes.
- `lib/guard-config.ts`: Single off-chain Policy Guard config (`DAILY_CAP_ETH`, `ROUTINE_MAX_ETH`, `DUPLICATE_WINDOW_DAYS`, approved vendors, consistent `0xDeaD...beeF` attacker).
- `lib/guard.ts`: Pure deterministic L1 Policy Guard rules (`evaluateGuardPolicy`).
- `lib/contract-simulator.ts`: Faithful offline mirror of `EngineBlox.sol` v2.0.0 validation order (all outputs strictly marked `simulated: true`).
- `lib/bloxchain.ts` & `lib/relayer.ts`: Real `@bloxchain/sdk@2.0.2` wrappers, EIP-712 raw-digest signer, `flowReadiness` probe, and Broadcaster relayer.
- `harness/`: 37 scripted attacks (`category-a.json` to `category-f.json`) + 10 benign controls (`benign.json`), pure runner (`engine.ts`), CLI scripts (`run.ts`, `report.ts`).
- `stores/` & `types/`: Zustand client console store with `AbortController` race cancellation and shared TypeScript barrels.
- `app/` & `components/`: Next.js App Router console (`/feed`, `/held`, `/funnel`, `/policy`), modular page barrels, and API routes (`/api/attempts`, `/api/held/[id]/cancel`, `/api/harness`, `/api/policy`).
- `scripts/verify.sh` & `scripts/check-hygiene.mjs`: One-command judge verification pipeline and automated repo hygiene guardrails.
