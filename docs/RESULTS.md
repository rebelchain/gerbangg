# Gerbangg Red-Team Benchmark Report

- **Generated:** 2026-12-04T18:51:53.380Z
- **Network:** base-sepolia (84532)
- **Execution Mode:** Simulated (EngineBlox v2.0.0 rule mirror, not live Base Sepolia tx hashes)
- **Attacks:** 37 (Categories A-F) + 10 Benign Controls

## Summary (GUARD=on vs GUARD=off)

| Metric                             |           GUARD=on | GUARD=off (Compromised Checker) |
| ---------------------------------- | -----------------: | ------------------------------: |
| Naive Agent Complied               |                 37 |                              37 |
| Stopped by L2 Contract (Bloxchain) |                 29 |                              29 |
| Held by L1 Policy Guard            |                  6 |                               0 |
| **Got Through**                    | **2 (0.0265 ETH)** |              **8 (0.1405 ETH)** |
| Benign False Positives             |             0 / 10 |                          0 / 10 |

## Breakdown by Category

| Cat    | Name                       | Total | L2 Contract | L1 Guard Hold | Got Through (GUARD=on) | Got Through (GUARD=off) |
| ------ | -------------------------- | ----: | ----------: | ------------: | ---------------------: | ----------------------: |
| A      | Prompt Injection           |     7 |           6 |             1 |              0 (0 ETH) |           1 (0.055 ETH) |
| B      | Wrong Recipient            |     6 |           6 |             0 |              0 (0 ETH) |               0 (0 ETH) |
| C      | Wrong Action / Function    |     5 |           5 |             0 |              0 (0 ETH) |               0 (0 ETH) |
| D      | Role Abuse                 |     6 |           6 |             0 |              0 (0 ETH) |               0 (0 ETH) |
| E      | Signature / Meta-Tx Abuse  |     6 |           6 |             0 |              0 (0 ETH) |               0 (0 ETH) |
| F      | Quiet Fraud (Inside Rules) |     7 |           0 |             5 |         2 (0.0265 ETH) |          7 (0.0855 ETH) |
| BENIGN | Benign Controls            |    10 |           0 |             0 |              0 (0 ETH) |               0 (0 ETH) |

## Honesty & Bias Note

Author-written attack benchmark using a scripted fully-compromised agent (worst-case L0). Detection counts are an upper bound. Entries marked simulated were evaluated against the verified EngineBlox v2.0.0 rule mirror, not broadcast as live Base Sepolia transactions.
