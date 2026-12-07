'use client';

// The pipeline read-out under the stage: every extraction phase, with the
// current one lit and finished ones brighter. Order matches /api/extract STAGES.

const STAGES = [
  ['crawl', 'Page'],
  ['colors', 'Colour'],
  ['typography', 'Type'],
  ['spacing', 'Spacing'],
  ['shadows', 'Shadows'],
  ['borders', 'Radii'],
  ['components', 'Components'],
  ['regions', 'Regions'],
  ['a11y', 'Contrast'],
  ['score', 'Score'],
];

export default function StageTicker({ stage, stagesSeen = [] }) {
  const currentIdx = STAGES.findIndex(([key]) => key === stage);
  return (
    <ol className="thtr-ticker" aria-label="What designlang reads">
      {STAGES.map(([key, label], i) => {
        const seen = stagesSeen.includes(key);
        const active = key === stage;
        const done = seen && !active && (currentIdx === -1 || i < currentIdx);
        return (
          <li
            key={key}
            className={`thtr-tick ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
            aria-current={active ? 'step' : undefined}
          >
            {label}
          </li>
        );
      })}
    </ol>
  );
}
