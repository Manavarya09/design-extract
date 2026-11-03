import WorkspaceView from './WorkspaceView';

export const metadata = {
  title: 'Workspace — designlang',
  description: 'Members, roles, invites, seats and the plan of your team workspace.',
  robots: { index: false },
};

export default function WorkspacePage() {
  return (
    <main className="vt-page">
      <WorkspaceView />
    </main>
  );
}
