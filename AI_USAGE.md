# AI_USAGE.md: Transparency & Attribution

In accordance with ETHGlobal's **Use of AI Tools** guidelines, this file documents how AI tools assisted development of **Gerbangg** and what was engineered, audited, deployed, and verified directly by the human builder.

## Human Builder Responsibilities & Direct Work

- **Problem framing & security architecture:** Designed the 5-actor Bloxchain governance split (`OWNER_ROLE`, custom `AGENT`, custom `CHECKER`, `BROADCASTER_ROLE`, `RECOVERY_ROLE`), the `L0/L1/L2/L3` defense funnel, and the Guard-ON vs Guard-OFF ablation methodology.
- **Smart-contract source auditing (`@bloxchain/contracts@2.0.0`):** Manually audited `EngineBlox.sol` (L498-510, L1387-1483) and `BasicAccount.sol` (L62-94) to uncover why `NATIVE_TRANSFER_SELECTOR` cannot be target-whitelisted and designed the custom `payInvoice(bytes32)` (`0x222ab347`) selector pattern on unmodified `BasicAccount`.
- **Live Base Sepolia deployment & key custody:** Provisioned throwaway testnet keys, funded wallets on Base Sepolia (`84532`), executed and debugged live transactions (`M1`, `M2a`, `M2b`, `P1`, `P2`, `P3`), diagnosed the `@bloxchain/sdk@2.0.2` `ROLES.*` `bytes66` encoding bug and `GAS_ENVELOPE.guardConfigBatch` out-of-gas revert (`0xa89134e2...`), and verified all receipts on BaseScan.
- **Deployment, CI & demo verification:** Configured GitHub branches/PRs, Vercel production deployment (`https://gerbangg.vercel.app`), GitHub Actions CI, Bloxchain Builder Feedback submission, and recorded the live human-narrated demo video.

## AI-Assisted Work

AI coding assistants were used as productivity tools under human direction for:

- **Frontend UI & state scaffolding:** Next.js App Router views (`components/layout/*`, `components/pages/*`), Tailwind v4 editorial styling (`app/globals.css`), and Zustand store wiring (`stores/useConsoleStore.ts`).
- **Boilerplate & test/harness authoring:** Drafting initial TypeScript types (`types/index.ts`), deterministic red-team JSON fixtures (`harness/attacks/*.json`), Live Gemini Intern adapter (`lib/live-agent.ts`, `lib/base-sepolia-probe.ts`), unit tests (`lib/guard.test.ts`, `harness/engine.test.ts`, `lib/live-agent.test.ts`), and verification scripts (`scripts/verify.sh`, `scripts/verify-onchain.mjs`, `scripts/check-hygiene.mjs`).
- **Documentation editing:** Structuring and tightening Markdown tables, Mermaid diagrams, and copy in `README.md`, `docs/*`, `SECURITY.md`, and `FEEDBACK.md` from human-verified on-chain logs and RPC measurements.

All generated code, documentation, and on-chain claims were reviewed, tested, and verified against live Base Sepolia RPC (`node scripts/verify-onchain.mjs`) and automated checks (`bash scripts/verify.sh`) by the human builder.
