import ReportView from './ReportView';

export const metadata = {
  title: 'Design Debt report — designlang',
  robots: { index: false },
};

// The report id is read in the browser from ?id=, so the page can be exported
// as one static file.
export default function DebtReportPage() {
  return (
    <main>
      <ReportView />
    </main>
  );
}
