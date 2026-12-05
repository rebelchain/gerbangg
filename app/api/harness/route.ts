import { NextResponse } from 'next/server';
import { runRedTeamSuite } from '@/harness/engine';
import { readHarnessResults, writeHarnessResults } from '@/lib/log';

export async function GET() {
  let report = readHarnessResults();
  if (!report) {
    report = runRedTeamSuite();
    writeHarnessResults(report);
  }
  return NextResponse.json({ report });
}

export async function POST() {
  const report = runRedTeamSuite({
    nowMs: Date.now(),
    accountAddress: process.env.ACCOUNT_ADDRESS || undefined,
  });
  writeHarnessResults(report);
  return NextResponse.json({ report });
}
