// JSON-LD for a page. The content is server-literal data from lib/marketing,
// never user input. "<" is escaped so the string cannot close the script tag.
export default function JsonLd({ data }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
