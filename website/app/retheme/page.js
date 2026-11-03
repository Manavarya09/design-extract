import RethemeView from './RethemeView';

export const metadata = {
  title: 'Re-theme your app — designlang',
  description: "Put your real app in any site's design system. designlang opens a draft pull request that rewrites your theme files, with before and after screenshots and a brand match score.",
};

// The project id is read in the browser from ?project=, so the page can be
// exported as one static file.
export default function RethemePage() {
  return (
    <main>
      <RethemeView />
    </main>
  );
}
