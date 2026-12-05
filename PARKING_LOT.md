# PARKING_LOT.md — Deferred Ideas (Scope Contract)

Ideas explicitly kept out of MVP scope per `AGENTS.md` §3 & §13 so we ship a rock-solid Base Sepolia demo before the Dec 6 deadline:

1. **Owner Approve via MetaMask (`signMetaTransactionWithWallet`)** — Stretch after P0 Cancel works end-to-end.
2. **Vendor-removed-while-pending ablation** — Confirmed from `EngineBlox.sol` L498 & L566 that delisting blocks approval (`TargetNotWhitelisted`) while still allowing owner Cancel; stage live on Base Sepolia only after the 3 core proofs are recorded.
3. **LLM Agent mode (`recorded` / live model)** — `lib/agent.ts` exposes a clean `AgentDecider` interface so an LLM adapter can plug in later without changing any contract or guard code.
4. **Multi-account fleet / custom Account extension** — Explicitly out of scope for hackathon MVP.
5. **Telegram / Discord notifications & MCP server** — Deferred post-hackathon.
