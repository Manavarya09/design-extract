import OpsView from './OpsView';
import '../../status/status.css';

export const metadata = {
  title: 'Ops — designlang',
  robots: { index: false, follow: false },
};

export default function OpsPage() {
  return (
    <main className="ops-page">
      <h1 className="ops-title">designlang <strong>ops</strong></h1>
      <OpsView />
    </main>
  );
}
