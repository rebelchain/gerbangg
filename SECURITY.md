# SECURITY.md: Security Policy & Scope Disclosure

## 1. Hackathon Prototype Scope (Do Not Use With Real Funds)

**Gerbangg** is an unaudited hackathon prototype deployed exclusively on **Base Sepolia (`chainId: 84532`)** over **Bloxchain Protocol v2 (Beta)**.

- Do **not** deploy this repository on mainnet or fund it with real assets.
- All setup scripts (`scripts/01-mint.ts`, `scripts/02-configure.ts`, `scripts/03-prove.ts`) are intended solely for throwaway testnet keys.
- Known architectural limitations and residual risks (including the 2 Category F quiet-fraud cases that pass within policy thresholds and `CHECKER` timelock-bypass mechanics) are documented openly in [docs/THREAT_MODEL.md](./docs/THREAT_MODEL.md).

## 2. Secret & API Key Handling

- **`GEMINI_API_KEY`** is read strictly on the server inside `app/api/agent/run/route.ts` and `lib/live-agent.ts`. It is never prefixed with `NEXT_PUBLIC_` and never exposed to browser bundles.
- No private keys, RPC secrets, or `.env.local` files are committed to the repository. Automated guardrails in `scripts/check-hygiene.mjs` scan all source and documentation files on every CI run.
- Owner cancellation in `/held` uses client-side MetaMask (`wagmi` injected connector) for live Base Sepolia transactions without handling raw owner private keys in the browser.

## 3. Reporting a Vulnerability

If you discover a security bug in Gerbangg's off-chain Policy Guard (`lib/guard.ts`), live agent route (`app/api/agent/run/route.ts`), or Bloxchain integration scripts (`scripts/*`):

1. Do **not** open a public issue containing exploitable details or private credentials.
2. Report privately via GitHub Security Advisories on [`rebelchain/gerbangg`](https://github.com/rebelchain/gerbangg/security/advisories).
3. Include reproduction steps, affected file paths, and expected vs. observed behavior.

For vulnerabilities in the underlying Bloxchain smart contracts (`@bloxchain/contracts@2.0.0`) or SDK (`@bloxchain/sdk@2.0.2`), please report directly to the ParticleCS / Bloxchain team.
