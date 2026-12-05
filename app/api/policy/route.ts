import { NextResponse } from 'next/server';
import { buildPolicySnapshot } from '@/lib/policy';

export async function GET() {
  const policy = buildPolicySnapshot();
  return NextResponse.json({ policy });
}
