import ManageView from './ManageView';
import '../log.css';

export const metadata = {
  title: 'Publish a design changelog — designlang',
  robots: { index: false },
};

export default function ManagePage() {
  return (
    <main className="cl-page">
      <header className="cl-hero" style={{ gridTemplateColumns: '1fr' }}>
        <div>
          <p className="cl-eyebrow">Design changelog</p>
          <h1 className="cl-title">Publish your site&rsquo;s design history</h1>
          <p className="cl-host">
            New logs are unlisted: only people with the private link can see them. Verify your domain to list one publicly,
            and unpublish whenever you like.
          </p>
        </div>
      </header>
      <ManageView />
    </main>
  );
}
