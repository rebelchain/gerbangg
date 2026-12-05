import { FeedView } from '@/components/pages/feed';
import { readAttempts } from '@/lib/log';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const attempts = readAttempts();
  return <FeedView initialAttempts={attempts} />;
}
