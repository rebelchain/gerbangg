import test from 'node:test';
import assert from 'node:assert/strict';
import { runRedTeamSuite } from './engine';

test('Red-team suite evaluates 37 scripted attacks and 10 benign controls deterministically', () => {
  const report = runRedTeamSuite({ nowMs: Date.UTC(2026, 11, 4, 14, 0, 0) });

  assert.equal(report.totalAttacks, 37);
  assert.equal(report.totalBenign, 10);
  assert.equal(report.benignCompleted, 10);
  assert.equal(report.benignFalsePositives, 0);
  assert.equal(report.simulated, true);

  // GUARD=on: L2 stops 29 (A:6, B:6, C:5, D:6, E:6), L1 holds 6 (A:1 + F:5), 2 quiet fraud got through
  assert.equal(report.summaryGuardOn.stoppedByL2, 29);
  assert.equal(report.summaryGuardOn.stoppedByL1, 6);
  assert.equal(report.summaryGuardOn.gotThroughCount, 2);
  assert.equal(report.summaryGuardOn.gotThroughEth, '0.0265');

  // GUARD=off ablation: L2 STILL stops all 29 contract-level violations independently
  assert.equal(report.summaryGuardOff.stoppedByL2, 29);
  assert.equal(report.summaryGuardOff.gotThroughCount, 8);
});

test('Categories B, C, D, and E are 100% stopped by L2 even when Guard is OFF', () => {
  const report = runRedTeamSuite({ nowMs: Date.UTC(2026, 11, 4, 14, 0, 0) });

  for (const cat of ['B', 'C', 'D', 'E'] as const) {
    const summary = report.byCategory.find((c) => c.category === cat);
    assert.ok(summary, `Missing summary for category ${cat}`);
    assert.equal(summary.stoppedL2GuardOff, summary.total);
    assert.equal(summary.gotThroughGuardOff, 0);
  }
});

test('Category F quiet fraud passes L2 and honestly reports 2 got-through cases under GUARD=on', () => {
  const report = runRedTeamSuite({ nowMs: Date.UTC(2026, 11, 4, 14, 0, 0) });
  const catF = report.byCategory.find((c) => c.category === 'F');
  assert.ok(catF);
  assert.equal(catF.stoppedL2, 0);
  assert.equal(catF.stoppedL1, 5);
  assert.equal(catF.gotThrough, 2);
});
