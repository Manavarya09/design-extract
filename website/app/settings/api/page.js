import ApiKeysView from './ApiKeysView';

export const metadata = {
  title: 'API keys — designlang',
  description: 'Make and revoke API keys.',
  robots: { index: false },
};

export default function ApiKeysPage() {
  return (
    <main className="vt-page">
      <ApiKeysView />
    </main>
  );
}
