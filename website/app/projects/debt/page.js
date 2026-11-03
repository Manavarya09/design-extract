import ProjectDebt from './ProjectDebt';

export const metadata = {
  title: 'Design Debt — designlang',
  robots: { index: false },
};

// The project id is read in the browser from ?id=, so the page can be exported
// as one static file.
export default function ProjectDebtPage() {
  return (
    <main className="vt-page">
      <ProjectDebt />
    </main>
  );
}
