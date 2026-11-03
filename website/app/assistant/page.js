import AssistantView from './AssistantView';

export const metadata = {
  title: 'AI Design Assistant — designlang',
  description: 'Ask questions about a saved design system and generate components that use its tokens.',
  robots: { index: false },
};

export default function AssistantPage() {
  return (
    <main className="vt-page">
      <AssistantView />
    </main>
  );
}
