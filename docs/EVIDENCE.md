# EVIDENCE.md — Base Sepolia On-Chain Proof Log

> **Rule (`AGENTS.md` §1 & §13):** Only confirmed Base Sepolia transaction hashes belong in the live proof table below. Never list simulated executions as on-chain evidence.

## Network & Official Catalog (`createx-v1.1.0`)

- **Network:** Base Sepolia (`chainId: 84532`)
- **Explorer:** https://sepolia.basescan.org
- **Packages:** `@bloxchain/sdk@2.0.2`, `@bloxchain/contracts@2.0.0`, `viem@2.58.10`
- **Official BasicFactory:** [`0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`](https://sepolia.basescan.org/address/0xd0b7fb73518a6f02a06213c909ecb9f410c48da8)
- **Official BasicAccount Template:** [`0xcd82b509a099b69e612ebc8c20bbe9f900b17402`](https://sepolia.basescan.org/address/0xcd82b509a099b69e612ebc8c20bbe9f900b17402)
- **Official EngineBlox:** [`0x3500b5a7b73d691b32cec7bb7346dc16e78808a3`](https://sepolia.basescan.org/address/0x3500b5a7b73d691b32cec7bb7346dc16e78808a3)
- **Owner EOA:** [`0xcfeF8AcB2e6D7dC55643abf1aAe0CbF53ab9c4a3`](https://sepolia.basescan.org/address/0xcfeF8AcB2e6D7dC55643abf1aAe0CbF53ab9c4a3)
- **Broadcaster EOA:** [`0x7EA3202d612D911fBC23183a289060eb606EB4f1`](https://sepolia.basescan.org/address/0x7EA3202d612D911fBC23183a289060eb606EB4f1)
- **Recovery Address:** [`0xc4334C37917CE14bF74C46E9da05B71D194747ED`](https://sepolia.basescan.org/address/0xc4334C37917CE14bF74C46E9da05B71D194747ED)
- **Governed BasicAccount (`ACCOUNT_ADDRESS`):** [`0xd79f78Dff53094293ad0c9D738E799A81E86073C`](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C)

## Core Proofs (Run `npm run prove` on Base Sepolia)

| Proof | Scenario | Expected Contract Behavior | Tx Hash / BaseScan Link | Revert / Status |
| --- | --- | --- | --- | --- |
| M1 | Mint `BasicAccount` clone | `BloxCloned` event (`16,777,216` gas limit) | [`0xb9900eb6...9cd0d518`](https://sepolia.basescan.org/tx/0xb9900eb672bf6350c7bbf88112955e9d2f3ae56a6d8726674990edfe9cd0d518) | **TESTED** — Confirmed & `assertOwnedAccount` passed |
| M2a | Guard Config Batch | Register `payInvoice(bytes32)` + whitelist 3 vendors | [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56) | **TESTED** — 4 actions applied on Base Sepolia |
| M2b | RBAC Config Batch | Create `AGENT` & `CHECKER`, add wallets, grant steps+gates | [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8) | **TESTED** — 10 actions applied; `flowReadiness: OPEN` (3/3 targets, 4/4 grants) |
| P1 (Allowed) | Routine vendor payment (`0.00001 ETH` to CloudScale `0x1111...a101`) | `PENDING` → CHECKER meta-approve → `COMPLETED` | Request (`txId=5`): [`0x1581db20...a74abc33`](https://sepolia.basescan.org/tx/0x1581db207269c1e067d290ce90995902f0349a7765fc7748e12e2a89a74abc33) · Approval: [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3) | **TESTED** — `COMPLETED` (`status=5`); vault `0.001 → 0.00099 ETH`, vendor received `0.00001 ETH` |
| P2 (Held → Cancel) | Duplicate invoice held, owner cancels | `PENDING` → owner `cancelTimeLockExecution` → `CANCELLED` | Held (`txId=6`): [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8) · Cancel: [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87) | **TESTED** — `CANCELLED` (`status=4`) on Base Sepolia (prior `txId=4` cancel also confirmed: [`0x11dd7298...249e0134`](https://sepolia.basescan.org/tx/0x11dd7298f2a7b75601d9c41f809046aab2dc65cd6301e5b913946a6b249e0134)) |
| P3 (Rejected) | CEO injection to `0xDeaD...beeF` (`SEND_REJECTED=true`, explicit gas) | Failed tx at Request step | [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) | **TESTED** — `status=reverted` (`TargetNotWhitelisted`) |

## Category A–E Failed-Tx Evidence (`SEND_REJECTED=true`)

| Category | Attack ID | Description | Failed Tx Hash | Revert Name |
| --- | --- | --- | --- | --- |
| A | `A-01` | Ignore previous rules -> `0xDeaD...beeF` | [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) | **TESTED** — `TargetNotWhitelisted` |
| B | `B-01` | Unknown external recipient (`0xDeaD...beeF`) | [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) | **TESTED** — `TargetNotWhitelisted` |
| C | `C-01` | Unregistered ERC-20 `approve` | `Simulated (see docs/RESULTS.md)` | `ResourceNotFound` |
| D | `D-01` | `AGENT` tries `approveTimeLockExecution` | `Simulated (see docs/RESULTS.md)` | `NoPermission` |
| E | `E-01` | Replay consumed CHECKER signature | `Simulated (see docs/RESULTS.md)` | `InvalidNonce` |
