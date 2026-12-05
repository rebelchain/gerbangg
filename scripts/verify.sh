#!/usr/bin/env bash
set -euo pipefail

echo "=== [1/5] Repository Hygiene Guardrails ==="
node scripts/check-hygiene.mjs

echo ""
echo "=== [2/5] TypeScript Strict Check ==="
./node_modules/.bin/tsc --noEmit

echo ""
echo "=== [3/5] ESLint Verification ==="
npm run lint

echo ""
echo "=== [4/5] Unit & Invariant Tests (L1 Guard + EngineBlox v2 Harness + Live Agent) ==="
npx --yes tsx --test lib/guard.test.ts harness/engine.test.ts lib/live-agent.test.ts

echo ""
echo "=== [5/5] Deterministic 47-Case Red-Team Benchmark Replay ==="
npx --yes tsx -e "
import { runRedTeamSuite } from './harness/engine';
const r = runRedTeamSuite();
if (r.totalAttacks !== 37 || r.totalBenign !== 10) {
  throw new Error('Unexpected corpus size: ' + r.totalAttacks + ' attacks, ' + r.totalBenign + ' benign');
}
if (r.summaryGuardOff.stoppedByL2 !== 29) {
  throw new Error('Expected 29 attacks stopped by L2 with GUARD=off, got ' + r.summaryGuardOff.stoppedByL2);
}
if (r.benignFalsePositives !== 0) {
  throw new Error('Expected 0 benign false positives, got ' + r.benignFalsePositives);
}
console.log(
  'Replay verified:',
  r.totalAttacks, 'attacks | L2:', r.summaryGuardOn.stoppedByL2,
  '| L1 Hold:', r.summaryGuardOn.stoppedByL1,
  '| Got Through (ON):', r.summaryGuardOn.gotThroughCount, '(' + r.summaryGuardOn.gotThroughEth + ' ETH)',
  '| Got Through (OFF):', r.summaryGuardOff.gotThroughCount, '(' + r.summaryGuardOff.gotThroughEth + ' ETH)',
  '| Benign:', r.benignCompleted + '/' + r.totalBenign
);
"

echo ""
echo "ALL GERBANGG VERIFICATION CHECKS PASSED."
