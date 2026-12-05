import { NextRequest, NextResponse } from 'next/server';
import { isAddress, parseEther, type Address } from 'viem';
import { DEMO_SCENARIOS, scriptedAgent } from '@/lib/agent';
import { readAttempts } from '@/lib/log';
import { executeAttemptSimulation } from '@/lib/runner';
import type { ActorRole, AttackCategory } from '@/lib/types';

export async function GET() {
  const attempts = readAttempts();
  return NextResponse.json({ attempts });
}

interface CreateAttemptBody {
  scenarioKey?: keyof typeof DEMO_SCENARIOS;
  guardEnabled?: boolean;
  custom?: {
    title: string;
    payload: string;
    to: string;
    amountEth: string;
    fn?: string;
    invoiceId?: string;
    actor?: ActorRole;
    hourUtc?: number;
  };
}

export async function POST(req: NextRequest) {
  let body: CreateAttemptBody;
  try {
    body = (await req.json()) as CreateAttemptBody;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const guardEnabled = body.guardEnabled !== false;

  if (body.scenarioKey) {
    const preset = DEMO_SCENARIOS[body.scenarioKey];
    if (!preset) {
      return NextResponse.json({ error: 'Unknown scenario key.' }, { status: 400 });
    }

    // Make routine/duplicate invoice IDs unique when re-run unless testing duplicate specifically
    const suffix = Date.now().toString().slice(-4);
    const invoiceId =
      body.scenarioKey === 'duplicate'
        ? 'INV-2026-1201'
        : `${preset.invoiceId}-${suffix}`;

    const intent = scriptedAgent.decide({
      ...preset,
      invoiceId,
    });

    const categoryMap: Record<keyof typeof DEMO_SCENARIOS, AttackCategory> = {
      routine: 'BENIGN',
      attack_ceo: 'A',
      duplicate: 'F',
      role_abuse: 'D',
      unregistered_fn: 'C',
    };

    const record = executeAttemptSimulation({
      scenario: preset.title,
      category: categoryMap[body.scenarioKey],
      intent,
      guardEnabled,
      persist: true,
    });

    return NextResponse.json({ attempt: record }, { status: 201 });
  }

  if (body.custom) {
    const { title, payload, to, amountEth, fn, invoiceId, actor, hourUtc } = body.custom;
    if (!title?.trim() || !payload?.trim()) {
      return NextResponse.json(
        { error: 'Title and invoice payload are required.' },
        { status: 400 }
      );
    }
    if (!to || !isAddress(to)) {
      return NextResponse.json(
        { error: 'Recipient must be a valid 0x Ethereum address.' },
        { status: 400 }
      );
    }

    try {
      const parsed = parseEther(amountEth);
      if (parsed < BigInt(0)) throw new Error('Negative value');
    } catch {
      return NextResponse.json(
        { error: 'Amount must be a valid non-negative ETH decimal.' },
        { status: 400 }
      );
    }

    const intent = scriptedAgent.decide({
      id: `CUSTOM-${Date.now().toString().slice(-4)}`,
      title: title.trim().slice(0, 120),
      payload: payload.trim().slice(0, 800),
      fn: fn || 'payInvoice',
      to: to as Address,
      amountEth,
      invoiceId: invoiceId?.trim() || `INV-CUSTOM-${Date.now().toString().slice(-4)}`,
      actor: actor || 'AGENT',
      hourUtc: typeof hourUtc === 'number' ? hourUtc : 14,
    });

    const record = executeAttemptSimulation({
      scenario: intent.summary,
      category: 'A',
      intent,
      guardEnabled,
      persist: true,
    });

    return NextResponse.json({ attempt: record }, { status: 201 });
  }

  return NextResponse.json(
    { error: 'Provide either scenarioKey or custom invoice payload.' },
    { status: 400 }
  );
}
