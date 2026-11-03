import { SITE_URL } from '../seo-config';
import StatusView from './StatusView';
import './status.css';

export const metadata = {
  title: 'Status — designlang',
  description: 'Live status of designlang.app: uptime, queue depth, the monitor worker and how long extractions take.',
  alternates: { canonical: `${SITE_URL}/status` },
};

export default function StatusPage() {
  return (
    <main className="ops-page">
      <h1 className="ops-title">designlang <strong>status</strong></h1>
      <StatusView />
    </main>
  );
}
