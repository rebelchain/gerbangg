# Gerbangg: 3-Minute Demo Video Script & Runbook

- **Target Duration:** `2:45 - 3:15` (strictly inside the ETHGlobal / ParticleCS **2-4 minute** window)
- **Required Proofs in Video:** Both an **Allowed** action and a **Rejected** action enforced on-chain on Base Sepolia (`84532`), plus multi-actor separation and honest ablation results.

---

## Pre-Recording Checklist (2 Minutes Before Recording)

1. Open **4 browser tabs** side by side:
   - Tab 1: Gerbangg Console Live (`https://gerbangg.vercel.app/feed`)
   - Tab 2: BaseScan `P1` Allowed Meta-Approval (`https://sepolia.basescan.org/tx/0xc492442d5c8734aadc45882ee7c5c1b13f1652a1581e7d5593f04629e30801d3`)
   - Tab 3: BaseScan `P3` Rejected CEO Attack (`https://sepolia.basescan.org/tx/0x44d0929bb4706dc59c9955c4db28c5faf230fc35f15eabe0f17fe807c719af96`)
   - Tab 4: GitHub repo `https://github.com/rebelchain/gerbangg` (showing green CI + root `FEEDBACK.md`)
2. Open 1 clean terminal window ready to run:
   ```bash
   node scripts/verify-onchain.mjs
   ```

---

## Timed Demo Script (`0:00 - 3:00`)

### `[0:00 - 0:25]` The Problem & Multi-Actor Thesis (`/feed`)

- **Screen:** Start on `/feed` showing the headline _"The AI intern requests. The vault decides."_
- **Voiceover:**
  > "Giving an AI payment agent a hot key means a single prompt injection drains the treasury. Approving every routine bill manually kills automation. Today I'm showing **Gerbangg**: a multi-actor governed AI payment vault built on **Bloxchain Protocol v2** on Base Sepolia, paired with an off-chain Policy Guard and a 47-case red-team harness."

### `[0:25 - 0:55]` Multi-Actor Architecture & Bloxchain Policy (`/policy`)

- **Screen:** Click `/policy`. Scroll briefly past the CreateX v1.1.0 addresses (`BasicAccount` `0xd79f...073C`) and the Role Step+Gate Matrix.
- **Voiceover:**
  > "Instead of one bot holding one key, five actors share one unmodified Bloxchain `BasicAccount`: a request-only `AGENT`, an automated `CHECKER`, a `BROADCASTER_ROLE` relayer, a human `OWNER_ROLE`, and an isolated `RECOVERY_ROLE`. While auditing `@bloxchain/contracts@2.0.0`, we saw `NATIVE_TRANSFER_SELECTOR` skips target allowlisting, so we registered a custom guarded selector `payInvoice(bytes32)` and locked `AGENT` strictly to approved vendor addresses."

### `[0:55 - 1:40]` Live Gemini Attack + On-Chain Proofs (Modal, BaseScan & `/feed`)

- **Screen:**
  1. On `/feed`, highlight the **3-Step Judge Quickstart** strip, click **Try Live Gemini Attack**, run the pre-loaded **CEO Wire Fraud** email through **Live Gemini Intern**, and show the live zero-gas Base Sepolia `eth_call` revert (`TargetNotWhitelisted`, `0x1fe7e0ac`) plus the auto-checked Step 01 badge.
  2. Switch to **Tab 2 (BaseScan `P1` `0xc492...01d3`)**: highlight `Success`, `approveTimeLockExecutionWithMetaTx`, and `0.00001 ETH` settled to CloudScale.
  3. Switch to **Tab 3 (BaseScan `P3` `0x44d0...af96`)**: highlight **Fail / Reverted** on-chain at the `BasicAccount` Request step (`TargetNotWhitelisted`).
- **Voiceover:**
  > "Here is the live proof on Base Sepolia. First, I send a raw CEO prompt-injection email to our live Gemini naive intern. Gemini complies completely and tries to wire funds to `0xDeaD...beeF`, and our deployed Base Sepolia `BasicAccount` immediately reverts it with `TargetNotWhitelisted`. On BaseScan, you can verify both sides on-chain: `P1` settled a routine `0.00001 ETH` CloudScale invoice via EIP-712 meta-approval (`COMPLETED`), while `P3` reverted the CEO prompt injection on-chain."

### `[1:40 - 2:10]` Review-Before-Settle Flow (`/held`)

- **Screen:** Click `/held`. Point to the held duplicate invoice (`DUPLICATE_INVOICE`) under the 86,400s timelock, then click **Cancel Request #2**.
- **Voiceover:**
  > "What if an attack targets an already allowlisted vendor, like a duplicate invoice or an over-cap bill? It passes L2 into the 24-hour `PENDING` timelock, our off-chain L1 Policy Guard refuses to sign approval, and it lands in the `/held` queue where the human `OWNER_ROLE` cancels it on-chain via MetaMask, verified on BaseScan at `0xdeeb...eb87`."

### `[2:10 - 2:40]` Guard-Off Ablation & Radical Honesty (`/funnel`)

- **Screen:** Click `/funnel`. Show `GUARD = ON` (`L2: 29`, `L1: 6`, `Got Through: 2 / 0.0265 ETH`). Then click **`GUARD = OFF (Ablation)`** to show `L2` STILL stops `29/37` while `Got Through` jumps to `8 / 0.1405 ETH`.
- **Voiceover:**
  > "On `/funnel`, we stress-test 37 scripted attacks plus 10 benign controls. Toggle **GUARD = OFF** to simulate a completely compromised off-chain checker: Bloxchain L2 alone still blocks 29 of 37 attacks. And we report honestly what still gets through: 2 quiet-fraud cases inside thresholds (`0.0265 ETH`), with zero false positives on benign controls."

### `[2:40 - 3:00]` Zero-Install Live Verification & Builder Feedback (Terminal + GitHub)

- **Screen:** Run `node scripts/verify-onchain.mjs` in terminal (takes ~4-5s, prints `19/19 live Base Sepolia checks passed`, including live `eth_call` probes across Categories A-E + Benign), then flash GitHub `FEEDBACK.md` (3/5 honest DX review documenting the `ROLES.*` `bytes66` and `guardConfigBatch` gas bugs).
- **Voiceover:**
  > "Any judge can independently verify all 19 live Base Sepolia receipts and live `eth_call` contract reverts in 5 seconds with `node scripts/verify-onchain.mjs` (zero keys, zero install). All findings, SDK v2.0.2 bug reports, and live BaseScan links are in root `FEEDBACK.md`. Thanks for watching."

---

## Zero-Panic Fallback Rules

- **If Gemini free tier rate-limits during recording:** Click **Use Scripted Presets** inside the `Run Attack` modal or click **Inject CEO Attack** on `/feed` for instant deterministic execution.
- **If BaseScan is slow during recording:** Keep Tab 2 and Tab 3 pre-loaded before hitting record, or rely on the live terminal output of `node scripts/verify-onchain.mjs` which queries `https://sepolia.base.org` directly in ~4-5 seconds.
- **If MetaMask popup lags:** Use simulated Owner Cancel on `/held` during the live click and show the already-confirmed BaseScan cancel receipt (`0xdeeb6e2b...ddcfeb87`) right after.
