import { HeldQueueView } from '@/components/pages/held';
import { readAttempts } from '@/lib/log';
import { buildPolicySnapshot } from '@/lib/policy';

export const dynamic = 'force-dynamic';

export default function HeldPage() {
  const attempts = readAttempts();
  const policy = buildPolicySnapshot();
  return (
    <HeldQueueView
      initialAttempts={attempts}
      accountAddress={policy.accountAddress}
    />
  );
}
