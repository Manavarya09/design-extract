Build a React Native mobile app screen called `WorkoutLive`: "Workout live".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-workout-live.json
```

It writes `components/mobile/workout-live.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A workout in progress: the interval's name and the time left set very large inside two concentric rings, the outer for the interval and the inner for the whole workout, heart rate, pace and distance in columns, a heart rate zone bar with a marker and the target zone shaded, the intervals still to come with their zones and lengths, and large end, pause and skip controls.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the rings and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `WorkoutLive`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WorkoutInterval = {
  id: string
  name: string
  /** Length in seconds. */
  seconds: number
  /** The heart rate zone to hold, 1 to 5. */
  zone: number
  /** What to aim for, in words: "Pace 4:50 /km". */
  target: string
}

export type WorkoutLiveProps = {
  title?: string
  intervals?: WorkoutInterval[]
  /** Which interval is running, counted from 0. */
  current?: number
  /** Seconds left in the running interval. */
  remaining?: number
  heartRate?: number
  /** Where each of the five zones starts, then where the last one ends, in beats a minute. */
  zones?: [number, number, number, number, number, number]
  /** Minutes and seconds a kilometre: "4:52". */
  pace?: string
  /** Kilometres so far. */
  distance?: number
  paused?: boolean
  onPauseChange?: (paused: boolean) => void
  onSkip?: () => void
  onEnd?: () => void
  onLock?: () => void
  onMusic?: () => void
}
```

Defaults, when a prop is left out:

- `WorkoutLive`: `title = "Tempo intervals"`, `intervals = INTERVALS`, `current = 3`, `remaining = 168`, `heartRate = 164`, `zones = ZONES`, `pace = "4:52"`, `distance = 5.84`, `paused = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WorkoutLive intervals={INTERVALS} current={current} remaining={remaining} heartRate={heartRate} pace={…} distance={distance} paused={paused} onPauseChange={setPaused} onSkip={next} onEnd={…} />
```

## Screen readers and touch

The rings and the clock are one timer whose label reads the interval, the minutes and seconds left, whether it is paused, and how much of the workout is done. The zone bar is an image that reads the heart rate, its zone and the target zone, and the zone is also written above it. Pause says pause or resume, and skip names the interval it skips to. Every control is at least 44 points, and the three at the foot are much larger.

## Done when

- The file exports `WorkoutLive` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
