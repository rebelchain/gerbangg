# PARKING_LOT.md: Deferred Ideas (Scope Contract)

Ideas intentionally kept out of the hackathon MVP scope so the Base Sepolia governed vault, Policy Guard, and red-team harness remain focused and verifiable:

1. **Owner Approve via MetaMask (`signMetaTransactionWithWallet`):** Stretch goal after L3 Owner Cancel works end-to-end.
2. **Vendor-removed-while-pending live ablation:** Confirmed from `EngineBlox.sol` L498 and L566 that delisting blocks approval (`TargetNotWhitelisted`) while still permitting owner Cancel; deferred as a live Base Sepolia extra proof after the 3 core proofs.
3. **LLM Agent mode (`recorded` / live model):** `lib/agent.ts` exposes a clean `AgentDecider` interface so an LLM adapter can plug in later without changing any contract or guard code.
4. **Multi-account fleet / custom Account extension:** Explicitly out of scope for hackathon MVP (e.g., on-chain rolling ETH spend caps via a custom Account extension).
5. **Telegram / Discord notifications & MCP server:** Deferred post-hackathon.
