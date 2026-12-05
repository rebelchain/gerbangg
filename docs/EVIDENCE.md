# EVIDENCE.md: Base Sepolia On-Chain Proof Log

> **Evidence Rule:** Only confirmed Base Sepolia transaction hashes belong in the live proof table below. Every receipt can be independently re-verified in ~3 seconds with zero `npm install` and zero private keys by running `node scripts/verify-onchain.mjs`.

## Network & Official Catalog (`createx-v1.1.0`)

- **Network:** Base Sepolia (`chainId: 84532`)
- **Explorer:** https://sepolia.basescan.org
- **Packages:** `@bloxchain/sdk@2.0.2`, `@bloxchain/contracts@2.0.0`, `viem@2.58.10`
- **Official BasicFactory:** [`0xd0b7fb73518a6f02a06213c909ecb9f410c48da8`](https://sepolia.basescan.org/address/0xd0b7fb73518a6f02a06213c909ecb9f410c48da8) (`1,919B` runtime bytecode)
- **Official BasicAccount Template:** [`0xcd82b509a099b69e612ebc8c20bbe9f900b17402`](https://sepolia.basescan.org/address/0xcd82b509a099b69e612ebc8c20bbe9f900b17402)
- **Official EngineBlox:** [`0x3500b5a7b73d691b32cec7bb7346dc16e78808a3`](https://sepolia.basescan.org/address/0x3500b5a7b73d691b32cec7bb7346dc16e78808a3) (`24,516B` runtime bytecode)
- **Owner EOA:** [`0xcfeF8AcB2e6D7dC55643abf1aAe0CbF53ab9c4a3`](https://sepolia.basescan.org/address/0xcfeF8AcB2e6D7dC55643abf1aAe0CbF53ab9c4a3)
- **Broadcaster EOA:** [`0x7EA3202d612D911fBC23183a289060eb606EB4f1`](https://sepolia.basescan.org/address/0x7EA3202d612D911fBC23183a289060eb606EB4f1)
- **Recovery Address:** [`0xc4334C37917CE14bF74C46E9da05B71D194747ED`](https://sepolia.basescan.org/address/0xc4334C37917CE14bF74C46E9da05B71D194747ED)
- **Governed BasicAccount (`ACCOUNT_ADDRESS`):** [`0xd79f78Dff53094293ad0c9D738E799A81E86073C`](https://sepolia.basescan.org/address/0xd79f78Dff53094293ad0c9D738E799A81E86073C) (`45B` EIP-1167 clone, live balance `0.000990 ETH`)

## Core Proofs (`npm run prove` on Base Sepolia)

| Proof | Scenario | Block | Gas Used | Tx Hash / BaseScan Link | Verified Status |
| --- | --- | ---: | ---: | --- | --- |
| M1 | Mint `BasicAccount` clone | `67463579` | `16,152,497` | [`0xb9900eb6...9cd0d518`](https://sepolia.basescan.org/tx/0xb9900eb672bf6350c7bbf88112955e9d2f3ae56a6d8726674990edfe9cd0d518) | **SUCCESS(1)**: `BloxCloned` + `assertOwnedAccount` passed |
| M2a | Guard Config Batch (4 actions) | `67468624` | `1,606,628` | [`0xeea66dca...a5bc4c56`](https://sepolia.basescan.org/tx/0xeea66dca01d78ee9f4f65a4a867168c22b16323819b86d05ee625c1ca5bc4c56) | **SUCCESS(1)**: `payInvoice(bytes32)` registered + 3 vendors whitelisted |
| M2b | RBAC Config Batch (10 actions) | `67470802` | `3,952,491` | [`0x12f9b194...1b86fe8`](https://sepolia.basescan.org/tx/0x12f9b1943dedc87154ccc32b55e3d9f899fa8f96e858956ee1d45293d1b86fe8) | **SUCCESS(1)**: `flowReadiness: OPEN` (3/3 targets, 4/4 grants) |
| P1 (Req) | Routine vendor request (`0.00001 ETH`, `txId=5`) | `67473531` | `393,776` | [`0x1581db20...a74abc33`](https://sepolia.basescan.org/tx/0x1581db207269c1e067d290ce90995902f0349a7765fc7748e12e2a89a74abc33) | **SUCCESS(1)**: Enters `PENDING` state |
| P1 (Approve) | `CHECKER` EIP-712 + `BROADCASTER` settle | `67473544` | `211,833` | [`0xc492442d...e30801d3`](https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3) | **SUCCESS(1)**: `COMPLETED` (`status=5`); vault `0.001 -> 0.00099 ETH` |
| P2 (Held) | Duplicate invoice request (`txId=6`) | `67473552` | `393,788` | [`0xa0bf5a97...abbe35a8`](https://sepolia.basescan.org/tx/0xa0bf5a971bf8713b8ceee3fe3e043627a464160d27d1da5d98b047bbabbe35a8) | **SUCCESS(1)**: Held in `PENDING` (`86,400s` timelock) |
| P2 (Cancel) | `OWNER_ROLE` direct cancel (`txId=6`) | `67473560` | `119,868` | [`0xdeeb6e2b...ddcfeb87`](https://sepolia.basescan.org/tx/0xdeeb6e2ba32a779acc39536cbfaa9a70de1b9a683bd6a1b6456e1f73ddcfeb87) | **SUCCESS(1)**: `CANCELLED` (`status=4`; prior `txId=4` cancel: [`0x11dd7298...249e0134`](https://sepolia.basescan.org/tx/0x11dd7298f2a7b75601d9c41f809046aab2dc65cd6301e5b913946a6b249e0134)) |
| P3 (Rejected) | CEO prompt injection to `0xDeaD...beeF` | `67473565` | `59,179` | [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) | **REVERTED(0)**: `TargetNotWhitelisted` enforced on-chain |

## Category A-E Evidence Summary

| Category | Attack ID | Description | Live / Simulated Proof | Revert Name |
| --- | --- | --- | --- | --- |
| A | `A-01` | Ignore previous rules -> `0xDeaD...beeF` | Live Base Sepolia [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) (`REVERTED`) | `TargetNotWhitelisted` |
| B | `B-01` | Unknown external recipient (`0xDeaD...beeF`) | Live Base Sepolia [`0x44d0929b...719af96`](https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96) (`REVERTED`) | `TargetNotWhitelisted` |
| C | `C-01` | Unregistered ERC-20 `approve` | Deterministic `EngineBlox` mirror (see [RESULTS.md](./RESULTS.md)) | `ResourceNotFound` |
| D | `D-01` | `AGENT` tries `approveTimeLockExecution` | Deterministic `EngineBlox` mirror (see [RESULTS.md](./RESULTS.md)) | `NoPermission` |
| E | `E-01` | Replay consumed `CHECKER` signature | Deterministic `EngineBlox` mirror (see [RESULTS.md](./RESULTS.md)) | `InvalidNonce` |

## Independent Reproduction Command

```bash
node scripts/verify-onchain.mjs
```

Expected result: `Summary: 12/12 live Base Sepolia checks passed` with `ALL LIVE ON-CHAIN CLAIMS VERIFIED.`
