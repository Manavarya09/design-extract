import ProjectsView from './ProjectsView';

export const metadata = {
  title: 'Projects — designlang',
  description: 'Save a site\'s design system, keep every version, and see exactly what changed between them.',
  robots: { index: false },
};

export default function ProjectsPage() {
  return (
    <main className="vt-page">
      <ProjectsView />
    </main>
  );
}
