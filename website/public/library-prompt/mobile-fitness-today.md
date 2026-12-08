Build a React Native mobile app screen called `FitnessToday`: "Fitness today".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-fitness-today.json
```

It writes `components/mobile/fitness-today.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A day of activity: a week strip of small rings to pick a day, three large concentric rings with the move total in the middle, the three numbers in columns, calories by the hour as a bar chart with the busiest hour picked out, heart rate and steps tiles, and a start button.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the rings, the charts and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `FitnessToday`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FitnessGoal = {
  id: string
  label: string
  value: number
  goal: number
  /** Shown after the numbers: "kcal", "min", "hr". */
  unit: string
}

export type FitnessDay = {
  id: string
  /** One letter over the small rings: "M". */
  short: string
  /** The full name, for screen readers. */
  name: string
  /** The day's three shares of their goals, each 0 to 1 or more, outermost first. */
  rings: [number, number, number]
}

export type FitnessTab = { id: string; label: string; icon: IconName }

export type FitnessTodayProps = {
  title?: string
  date?: string
  initials?: string
  /** The three rings, outermost first. */
  goals?: FitnessGoal[]
  week?: FitnessDay[]
  /** The id of the day that is open. Today is last. */
  day?: string
  onDayChange?: (id: string) => void
  /** Calories burned in each hour from 6 in the morning, for the bar chart. */
  hours?: number[]
  /** The hour now, counted from 6 (so 9 is 3 pm). Later bars are drawn empty. */
  now?: number
  heartRate?: number
  steps?: number
  onStartWorkout?: () => void
  onProfile?: () => void
  tabs?: FitnessTab[]
  tab?: string
  onTabChange?: (id: string) => void
}
```

Defaults, when a prop is left out:

- `FitnessToday`: `title = "Today"`, `date = "Sunday, 6 December"`, `initials = "RN"`, `goals = GOALS`, `week = WEEK`, `day = "sun"`, `hours = HOURS`, `now = 10`, `heartRate = 64`, `steps = 8412`, `tabs = TABS`, `tab = "today"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FitnessToday title={…} date={…} goals={goals} week={week} day={day} onDayChange={setDay} onStartWorkout={start} tab={tab} onTabChange={setTab} />
```

## Screen readers and touch

The large rings are one image whose label reads each goal's numbers, which are also written out beside them. The week strip is a tab list that names each day and marks the open one. The hourly chart is an image named with its busiest hour. Every control is at least 44 points.

## Done when

- The file exports `FitnessToday` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
