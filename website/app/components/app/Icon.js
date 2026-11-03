// Line icons for the app shell, drawn on a 20px grid with a 1.6 stroke so
// they sit with the 14px interface type. One path set per sidebar item.

const P = {
  home: 'M3.5 9 10 3.5 16.5 9M5.5 7.5V16h9V7.5M8.5 16v-4h3v4',
  retheme: 'M10 3.5a6.5 6.5 0 1 0 0 13c1 0 1.5-.6 1.5-1.4 0-1.2-1-1.4-1-2.3 0-.8.6-1.3 1.5-1.3H14a2.5 2.5 0 0 0 2.5-2.5C16.5 6 13.6 3.5 10 3.5ZM6.5 9.5h.01M8.5 6.5h.01M12 6.5h.01',
  guard: 'M10 3 4.5 5v4.6c0 3.4 2.3 6.1 5.5 7.4 3.2-1.3 5.5-4 5.5-7.4V5L10 3ZM7.5 10l1.8 1.8L12.8 8',
  intel: 'M3.5 16.5h13M5.5 13.5V10M9 13.5V6.5M12.5 13.5V9M16 13.5V4.5',
  projects: 'M3.5 6.5h13v9h-13zM3.5 6.5 5 4h4l1.5 2.5',
  search: 'M9 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM13.5 13.5 17 17',
  history: 'M3.5 10a6.5 6.5 0 1 0 2-4.7M3.5 3.5v2.8h2.8M10 6.5V10l2.5 1.5',
  debt: 'M4 16V9.5M8 16V5.5M12 16v-4M16 16V7.5',
  system: 'M4 4h5v5H4zM11 4h5v5h-5zM4 11h5v5H4zM11 11h5v5h-5z',
  fonts: 'M4 16 8 4h1l4 12M5.5 12h6M13 16h4M15 9v7',
  assets: 'M3.5 4.5h13v11h-13zM3.5 13l4-4 3.5 3.5 2-2 3.5 3.5M12.5 8h.01',
  stack: 'M10 3.5 3.5 7 10 10.5 16.5 7 10 3.5ZM3.5 10.5 10 14l6.5-3.5M3.5 13.5 10 17l6.5-3.5',
  robustness: 'M10 3.5v13M3.5 10h13M5.4 5.4l9.2 9.2M14.6 5.4l-9.2 9.2',
  docs: 'M5.5 3.5h6l3 3v10h-9zM11.5 3.5v3h3M7.5 10h5M7.5 13h5',
  guidelines: 'M4.5 4.5c2-1 4-1 5.5.5 1.5-1.5 3.5-1.5 5.5-.5v11c-2-1-4-1-5.5.5-1.5-1.5-3.5-1.5-5.5-.5zM10 5v11',
  kit: 'M3.5 5.5h6v4h-6zM11.5 5.5h5v9h-5zM3.5 11.5h6v3h-6z',
  timemachine: 'M10 16.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM10 6v4H6.5',
  deep: 'M3.5 5h13M5.5 10h11M7.5 15h9M3.5 5v10',
  monitors: 'M2.5 10s2.7-5 7.5-5 7.5 5 7.5 5-2.7 5-7.5 5-7.5-5-7.5-5ZM10 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  compete: 'M4 15.5V8.5M8 15.5v-11M12 15.5V11M16 15.5V6.5M3 15.5h14',
  changelog: 'M5 4.5h10M5 8.5h10M5 12.5h6M5 16.5h4',
  assistant: 'M4 4.5h12v8.5H9l-3.5 3v-3H4z',
  team: 'M7.5 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM3 16c0-2.5 2-4 4.5-4s4.5 1.5 4.5 4M13 4.8a2.5 2.5 0 0 1 0 4.4M14.5 12.2c1.6.5 2.5 1.9 2.5 3.8',
  integrations: 'M7.5 3.5v4M12.5 3.5v4M5.5 7.5h9v2.5a4.5 4.5 0 0 1-9 0zM10 14.5v2',
  connect: 'M6.5 7 3.5 10l3 3M13.5 7l3 3-3 3M11 5l-2 10',
  extension: 'M8.5 4.5a1.5 1.5 0 0 1 3 0v1h3.5V9h-1a1.5 1.5 0 0 0 0 3h1v3.5H11v-1a1.5 1.5 0 0 0-3 0v1H4.5V12h1a1.5 1.5 0 0 0 0-3h-1V5.5h4z',
  key: 'M12.5 10.5a3.5 3.5 0 1 0-3-3.5L3.5 13v3h3v-1.5H8V13h1.5l1.4-1.4a3.5 3.5 0 0 0 1.6-1.1Z',
  agency: 'M3.5 16.5V6.5h5v10M8.5 16.5V3.5h8v13M11 6.5h3M11 9.5h3M11 12.5h3M5.5 9.5h1M5.5 12.5h1M2.5 16.5h15',
  reports: 'M5.5 3.5h9v13h-9zM8 13V10.5M10 13V8M12 13v-3.5',
  bulk: 'M3.5 4.5h4v4h-4zM9.5 4.5h7M9.5 7h4.5M3.5 11.5h4v4h-4zM9.5 11.5h7M9.5 14h4.5',
  usage: 'M3.5 6h13v8.5h-13zM3.5 9h13M6 12h3',
  settings: 'M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4',
  lock: 'M6 9V7a4 4 0 0 1 8 0v2M5 9h10v7.5H5z',
  chevron: 'M7.5 5 12.5 10l-5 5',
  menu: 'M3.5 6h13M3.5 10h13M3.5 14h13',
  close: 'M5 5l10 10M15 5 5 15',
  collapse: 'M3.5 4h13v12h-13zM8 4v12M13 8l-2 2 2 2',
  plus: 'M10 4.5v11M4.5 10h11',
  arrow: 'M4.5 10h11M11 5.5l4.5 4.5-4.5 4.5',
  external: 'M8 4.5H4.5v11h11V12M11 3.5h5.5V9M16.5 3.5 9 11',
  signout: 'M8 4.5H4.5v11H8M12 6.5 15.5 10 12 13.5M15.5 10H8',
  bolt: 'M11 3 5 11h4.5l-1 6 6-8H10l1-6Z',
};

export default function Icon({ name, size = 18, className }) {
  const d = P[name] || P.projects;
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
