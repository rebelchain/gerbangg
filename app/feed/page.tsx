import { FeedView } from '@/components/pages/feed';
import { readAttempts } from '@/lib/log';

export const dynamic = 'force-dynamic';

export default function FeedPage() {
  const attempts = readAttempts();
  return <FeedView initialAttempts={attempts} />;
}
