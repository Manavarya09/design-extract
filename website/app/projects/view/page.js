import ProjectView from './ProjectView';

export const metadata = {
  title: 'Project — designlang',
  robots: { index: false },
};

// The project id is read in the browser from ?id=, so the page can be exported
// as one static file.
export default function ProjectPage() {
  return (
    <main className="vt-page">
      <ProjectView />
    </main>
  );
}
