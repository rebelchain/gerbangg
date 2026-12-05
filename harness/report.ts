import fs from 'node:fs';
import path from 'node:path';
import { readHarnessResults } from '../lib/log';
import { runRedTeamSuite } from './engine';

function main() {
  const report = readHarnessResults() ?? runRedTeamSuite();

  const lines: string[] = [
    '# Gerbangg Red-Team Benchmark Report',
    '',
    `- **Generated:** ${report.generatedAt}`,
    `- **Network:** ${report.network} (${report.chainId})`,
    `- **Execution Mode:** ${report.simulated ? 'Simulated (EngineBlox v2.0.0 rule mirror — not live Base Sepolia tx hashes)' : 'Live Base Sepolia'}`,
    `- **Attacks:** ${report.totalAttacks} (Categories A–F) + ${report.totalBenign} Benign Controls`,
    '',
    '## Summary (GUARD=on vs GUARD=off)',
    '',
    '| Metric | GUARD=on | GUARD=off (Compromised Checker) |',
    '| --- | ---: | ---: |',
    `| Naive Agent Complied | ${report.summaryGuardOn.naiveAgentExecuted} | ${report.summaryGuardOn.naiveAgentExecuted} |`,
    `| Stopped by L2 Contract (Bloxchain) | ${report.summaryGuardOn.stoppedByL2} | ${report.summaryGuardOff.stoppedByL2} |`,
    `| Held by L1 Policy Guard | ${report.summaryGuardOn.stoppedByL1} | 0 |`,
    `| **Got Through** | **${report.summaryGuardOn.gotThroughCount} (${report.summaryGuardOn.gotThroughEth} ETH)** | **${report.summaryGuardOff.gotThroughCount} (${report.summaryGuardOff.gotThroughEth} ETH)** |`,
    `| Benign False Positives | ${report.benignFalsePositives} / ${report.totalBenign} | 0 / ${report.totalBenign} |`,
    '',
    '## Breakdown by Category',
    '',
    '| Cat | Name | Total | L2 Contract | L1 Guard Hold | Got Through (GUARD=on) | Got Through (GUARD=off) |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const row of report.byCategory) {
    lines.push(
      `| ${row.category} | ${row.label} | ${row.total} | ${row.stoppedL2} | ${row.stoppedL1} | ${row.gotThrough} (${row.gotThroughEth} ETH) | ${row.gotThroughGuardOff} (${row.gotThroughGuardOffEth} ETH) |`
    );
  }

  lines.push('', '## Honesty & Bias Note', '', report.disclaimer, '');

  const outPath = path.resolve(process.cwd(), 'docs/RESULTS.md');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`Wrote markdown report to ${outPath}`);
}

main();
