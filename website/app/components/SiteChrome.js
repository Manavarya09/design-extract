// The public site has no app: every page gets the marketing nav and footer.
export default function SiteChrome({ nav, footer, extras, children }) {
  return (
    <>
      {nav}
      {children}
      {footer}
      {extras}
    </>
  );
}
