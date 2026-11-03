import LogView from '../LogView';

// The shell for every changelog. /log/<slug> and /log/u_<token> are served
// from this page (see scripts/build-static.mjs); the browser reads the ref,
// loads the log from the API and sets the real title, canonical, robots and
// JSON-LD. Until then the generic values below apply.
export const metadata = {
  title: 'Design changelog — designlang',
  description: 'A public history of confirmed design changes on a live website: colors, type and spacing, before and after.',
};

export default function LogViewPage() {
  return (
    <>
      <LogView />
      <noscript>
        <p style={{ padding: 24, textAlign: 'center' }}>
          This design changelog needs JavaScript. Its Atom feed works without it.
        </p>
      </noscript>
    </>
  );
}
