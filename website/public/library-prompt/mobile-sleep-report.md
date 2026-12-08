Build a React Native mobile app screen called `SleepReport`: "Sleep report".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-sleep-report.json
```

It writes `components/mobile/sleep-report.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A night of sleep: the hours set very large beside a score ring, a stage chart that steps between awake, REM, light and deep sleep across the night with a time axis, the four stages as tiles with their share, and the week's bedtimes as floating bars from bed to wake that pick a night.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the stage chart, the score ring and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `SleepReport`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SleepStage = 0 | 1 | 2 | 3

export type SleepNight = {
  id: string
  /** One letter under the bar: "M". */
  short: string
  name: string
  /** Hours on a clock that runs past midnight: 23.5 is 11:30 pm, 30.75 is 6:45 am. */
  bed: number
  wake: number
}

export type SleepReportProps = {
  title?: string
  date?: string
  /** Out of 100. */
  score?: number
  /** A word for the score: "Good". */
  verdict?: string
  /** The stage for each ten minutes of the night, from going to bed. */
  stages?: SleepStage[]
  /** When the night began, on the same clock as SleepNight. */
  start?: number
  week?: SleepNight[]
  /** The id of the night on show. */
  night?: string
  onNightChange?: (id: string) => void
  onBack?: () => void
  onShare?: () => void
}
```

Defaults, when a prop is left out:

- `SleepReport`: `title = "Last night"`, `date = "Saturday into Sunday"`, `score = 86`, `verdict = "Good"`, `stages = STAGES`, `start = 23`, `week = WEEK`, `night = "sun"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SleepReport title={…} date={…} stages={stages} start={n.bed} score={score} verdict={verdict} week={WEEK} night={night} onNightChange={setNight} />
```

## Screen readers and touch

The score ring and the stage chart are images whose labels give the score and the time in each stage, which are also written out in the tiles. The week is a tab list; each bar reads its day and its bed and wake times and the open night is marked. Every control is at least 44 points.

## Done when

- The file exports `SleepReport` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
