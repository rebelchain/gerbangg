import { NextRequest, NextResponse } from 'next/server';
import type { Hex } from 'viem';
import { readAttempts, updateAttemptById } from '@/lib/log';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: 'Invalid attempt id.' }, { status: 400 });
  }

  let cancelTxHash: Hex | undefined;
  let cancelledBy = 'Owner (Simulated)';

  try {
    const body = (await req.json()) as { cancelTxHash?: string; ownerAddress?: string };
    if (body.cancelTxHash && /^0x[0-9a-fA-F]{64}$/.test(body.cancelTxHash)) {
      cancelTxHash = body.cancelTxHash as Hex;
      cancelledBy = body.ownerAddress
        ? `Owner (${body.ownerAddress.slice(0, 6)}...${body.ownerAddress.slice(-4)})`
        : 'Owner (MetaMask)';
    }
  } catch {
    // Empty body is valid for simulated cancellation
  }

  const existing = readAttempts().find((a) => a.id === id);
  if (!existing) {
    return NextResponse.json({ error: 'Held request not found.' }, { status: 404 });
  }
  if (existing.outcome !== 'HELD') {
    return NextResponse.json(
      { error: `Request is already ${existing.outcome} and cannot be cancelled.` },
      { status: 409 }
    );
  }

  const updated = updateAttemptById(id, (rec) => ({
    ...rec,
    outcome: 'CANCELLED',
    stoppedBy: 'L3',
    cancelTxHash: cancelTxHash ?? rec.cancelTxHash,
    simulated: cancelTxHash ? false : rec.simulated,
    contractDecision: {
      ...rec.contractDecision,
      stage: 'CANCEL',
      statusAfter: 'CANCELLED',
    },
    notes: cancelTxHash
      ? `Cancelled on-chain by ${cancelledBy} via cancelTimeLockExecution(txId=${rec.txId ?? '?'}).`
      : `Cancelled in L3 human queue via simulated owner cancelTimeLockExecution(txId=${rec.txId ?? '?'}).`,
  }));

  return NextResponse.json({ attempt: updated });
}
