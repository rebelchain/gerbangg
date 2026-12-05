import { PolicyView } from '@/components/pages/policy';
import { buildPolicySnapshot } from '@/lib/policy';

export const dynamic = 'force-dynamic';

export default function PolicyPage() {
  const policy = buildPolicySnapshot();
  return <PolicyView policy={policy} />;
}
