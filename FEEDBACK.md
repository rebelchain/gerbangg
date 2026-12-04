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
- **Package versions:** `@bloxchain/sdk` TODO · `@bloxchain/contracts` TODO (npm major 2; copy exact versions from `package.json`)
- **Governed Account address(es):** TODO (BasicAccount minted via BasicFactory; add Base Sepolia BaseScan link)

## Setup closest to what we built

- [ ] Multiple actors sharing one governed Account ← intended
- [ ] Multiple governed Accounts working together
- [ ] Both of the above
- [ ] Mostly a single actor / still exploring

TODO: tick the true one. Actors in our build: human owner, request-only agent (custom `AGENT` role), automated checker (Policy Guard, custom `CHECKER` role), relayer (Broadcaster).

## What we actually got working on-chain

Tick **only** items that have a transaction hash in `docs/EVIDENCE.md`.

- [ ] Allowlisted contracts and actions — evidence: TODO tx/link
- [ ] Review window / time-locked approval — evidence: TODO tx/link (note: held requests wait under the 1-day time lock and can be cancelled; signed approval skips the time lock by design — describe exactly what was exercised)
- [ ] On-chain cancellation or rejection — evidence: TODO tx/link (✅ allowed tx: TODO · ⛔ rejected tx: TODO · cancel tx: TODO)
- [ ] Meta-transactions (signed off-chain) — evidence: TODO tx/link
- [ ] Extended an Account contract — (not planned)
- [ ] Other: TODO

## Developer experience

- **Overall rating (1 = major blockers · 5 = smooth end-to-end):** TODO (owner decides)
- **One-sentence summary:** TODO

### What caused the most friction or took the longest

TODO — be specific (setup, roles/steps/gates, allowlists, signing, reject path, docs, gas). Build this from the friction log below.

### Friction log (append as you go — dated, specific)

<!-- Format: - YYYY-MM-DD HH:MM WIB — <area> — what we tried → what went wrong → how we solved it / still unsolved -->

- 2026-12-04 (planning, from reading docs; not yet coded) — versions/docs — Our plan assumed the SDK 1.x line. The docs changelog (2026-12-03) moved install guidance to npm major 2 and says major 1 does not match the current official deployments, while the Protocol reference pages are still pinned to `contracts-v1.0.0` and an older changelog entry mentions 1.4.0. → It took extra reading to work out which line to install. → Resolved by following the "major 2 / npm latest, lock exact versions" guidance; to be confirmed when we install.
- 2026-12-04 (planning, from reading docs; not yet tested) — allowlist/cancel — The state-machine page says cancelling a pending request does not re-check the target whitelist, but the guard-controller page says cancel and complete revert after a target is delisted while a request is pending. → Unsolved by reading; we will test on Base Sepolia and record the result here.
- 2026-12-04 (planning) — deploy/ownership — The official factory requires the owner to be the wallet that sends the mint, so a setup script needs the owner key; our first design assumed an owner that only signs in a browser. → Redesigned: throwaway testnet owner key in `.env.local` for setup scripts, same key imported into the browser wallet for cancel.
- TODO next entry (add real friction as it happens)

### What worked well

- TODO

### Suggestions for the docs / SDK / contracts

- TODO (candidate from planning, keep only if still true after coding: reconcile the cancel-after-delist behaviour between the state-machine and guard-controller pages; align Protocol page pin with the npm major 2 line)

## Next steps

- **Plan to continue after the hackathon:** TODO (Yes / Maybe / No)
- **Follow-up from the Bloxchain team (on X):** TODO (Yes / No thanks)
- **Anything else:** TODO

## Submission notes

- Builder Feedback Form completed: TODO (yes/no, date) — form: https://forms.gle/DKkTisEkeEeh7nay7
- Link to this file (given in the form): `https://github.com/<user>/<repo>/blob/main/FEEDBACK.md`
