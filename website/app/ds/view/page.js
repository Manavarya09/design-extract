import DsView from './DsView';

// The shell for every docs site. /ds/<slug> and /ds/d_<token> are served from
// this page (see scripts/build-static.mjs and next.config.mjs); the browser
// reads the ref, loads the site from the API and sets the real title and
// robots. Until then the generic values below apply, and they say noindex.
export const metadata = {
  title: 'Design system docs — designlang',
  description: 'Hosted design system documentation: colours, typography, spacing, motion and components.',
  robots: { index: false, follow: false },
};

export default function DsViewPage() {
  return (
    <>
      <DsView />
      <noscript>
        <p style={{ position: 'fixed', inset: 0, zIndex: 600, background: '#fff', padding: 24, textAlign: 'center' }}>
          This design system documentation needs JavaScript. The site owner can export it as a static ZIP that works without.
        </p>
      </noscript>
    </>
  );
}
