import { FunnelView } from '@/components/pages/funnel';
import { runRedTeamSuite } from '@/harness/engine';
import { readHarnessResults, writeHarnessResults } from '@/lib/log';

export const dynamic = 'force-dynamic';

export default function FunnelPage() {
  let report = readHarnessResults();
  if (!report) {
    report = runRedTeamSuite();
    writeHarnessResults(report);
  }
  return <FunnelView initialReport={report} />;
}
