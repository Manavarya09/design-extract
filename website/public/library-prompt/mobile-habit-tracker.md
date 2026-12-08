Build a React Native mobile app screen called `HabitTracker`: "Habit tracker".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-habit-tracker.json
```

It writes `components/mobile/habit-tracker.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A habit tracker: the current streak set very large on an inverted panel with a ring of today's progress, seventeen weeks of days as a shaded heat grid with month labels and a key, and today's habits as rows that tick off, each with its last seven days drawn as a strip.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the day's ring and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `HabitTracker`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Habit = {
  id: string
  title: string
  /** A short line under the title: "10 minutes", "Before 11 pm". */
  detail: string
  icon: IconName
  /** Done today. */
  done: boolean
  /** The six days before today, oldest first. */
  week: boolean[]
  /** Days in a row, counting today if done. */
  streak: number
}

export type HabitTab = { id: string; label: string; icon: IconName }

export type HabitTrackerProps = {
  title?: string
  date?: string
  /** The longest current streak, shown large. */
  streak?: number
  best?: number
  /** How many habits were done each day, oldest first, ending today. Read in weeks of seven, Monday first. */
  history?: number[]
  /** The most habits a day can have, for the shading. */
  most?: number
  /** Month names placed over the grid: the week each starts in, counted from the left. */
  months?: { week: number; label: string }[]
  habits?: Habit[]
  onToggle?: (id: string) => void
  onAdd?: () => void
  tabs?: HabitTab[]
  tab?: string
  onTabChange?: (id: string) => void
}
```

Defaults, when a prop is left out:

- `HabitTracker`: `title = "Habits"`, `date = "Sunday, 6 December"`, `streak = 41`, `best = 58`, `history = HISTORY`, `most = 5`, `months = MONTHS`, `habits = HABITS`, `tabs = TABS`, `tab = "today"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HabitTracker habits={habits} history={history} most={4} streak={…} onToggle={toggle} tab={tab} onTabChange={setTab} />
```

## Screen readers and touch

The ring and the heat grid are images whose labels give their numbers in words. Each habit is a checkbox that reads its name, its goal and its streak, and reports whether it is done; the tick is shown by shape as well as colour. The add button is labelled, the tab bar marks the open tab, and every control is at least 44 points.

## Done when

- The file exports `HabitTracker` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
