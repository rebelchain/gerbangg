import { writeHarnessResults } from '../lib/log';
import { runRedTeamSuite } from './engine';

function main() {
  const report = runRedTeamSuite({
    nowMs: Date.now(),
    accountAddress: process.env.ACCOUNT_ADDRESS || undefined,
  });

  writeHarnessResults(report);

  console.log('\n=== Gerbangg Red-Team Harness Complete ===');
  console.log(`Network: ${report.network} (chainId ${report.chainId})`);
  console.log(`Mode: ${report.simulated ? 'SIMULATED (EngineBlox v2.0.0 mirror)' : 'LIVE ON-CHAIN'}`);
  console.log(`Attacks evaluated: ${report.totalAttacks} | Benign controls: ${report.totalBenign}`);
  console.log(
    `GUARD=on  -> L2 Contract: ${report.summaryGuardOn.stoppedByL2} | L1 Guard Hold: ${report.summaryGuardOn.stoppedByL1} | Got Through: ${report.summaryGuardOn.gotThroughCount} (${report.summaryGuardOn.gotThroughEth} ETH)`
  );
  console.log(
    `GUARD=off -> L2 Contract: ${report.summaryGuardOff.stoppedByL2} | Got Through: ${report.summaryGuardOff.gotThroughCount} (${report.summaryGuardOff.gotThroughEth} ETH)`
  );
  console.log(
    `Benign controls completed: ${report.benignCompleted}/${report.totalBenign} (false positives: ${report.benignFalsePositives})`
  );
  console.log('Saved report to data/results.json');
}

main();
