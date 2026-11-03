import IntelHome from './IntelHome';

export const metadata = {
  title: 'Market Intel — designlang',
  description: 'Know the moment a competitor changes: pricing, positioning, launches, design and stack, checked daily, with a brief every Monday.',
  robots: { index: false },
};

export default function IntelPage() {
  return <main><IntelHome /></main>;
}
