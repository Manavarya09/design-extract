Build a React Native mobile app screen called `BreathingTimer`: "Breathing timer".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-breathing-timer.json
```

It writes `components/mobile/breathing-timer.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A calm breathing session: a large circle that grows as you breathe in, stays full or empty while you hold and shrinks as you breathe out, with the phase and the seconds left set large inside it, soft rings around it and an outer ring with one arc per phase that fills as the phase passes; a line of advice, the rounds as a segmented progress line with the time left, box, 4-7-8 and coherent patterns to pick from, and start, pause and start again.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the phase ring.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `BreathingTimer`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BreathPhase = {
  kind: "inhale" | "hold" | "exhale"
  seconds: number
  /** A line under the circle, such as "In through the nose". */
  hint?: string
}

export type BreathPattern = {
  id: string
  name: string
  /** The counts, such as "4-7-8". */
  timing: string
  phases: BreathPhase[]
}

export type BreathingTimerProps = {
  title?: string
  /** A line above the title, such as the time of day. */
  eyebrow?: string
  /** Days in a row, shown at the top. Left out, no streak is shown. */
  streak?: number
  patterns?: BreathPattern[]
  pattern?: string
  onPatternChange?: (id: string) => void
  /** Which phase of the pattern is under way, from 0. */
  phase?: number
  /** Whole seconds gone in this phase. */
  second?: number
  /** Which round is under way, from 1. */
  round?: number
  rounds?: number
  running?: boolean
  onStartPause?: () => void
  onReset?: () => void
  onClose?: () => void
}
```

Defaults, when a prop is left out:

- `BreathingTimer`: `title = "Wind down"`, `eyebrow = "Tuesday evening"`, `streak = 12`, `patterns = PATTERNS`, `pattern = "box"`, `phase = 0`, `second = 0`, `round = 1`, `rounds = 6`, `running = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BreathingTimer patterns={PATTERNS} pattern={pattern} onPatternChange={(id) => { setPattern(id) setAt({ round: 1, phase: 0, second: 0 }) }} phase={at.phase} second={at.second} round={at.round} rounds={ROUNDS} running=…>
```

## Screen readers and touch

The title is a heading. The phase and the seconds left are read out as they change. The rounds are a progress bar that reports the round and the time left. The patterns are a radio group that reports the chosen one with its counts. The start button says whether it will start, resume or pause, and the close and start-again buttons are labelled. The drawn rings are hidden from screen readers. Every control is at least 44 points.

## Done when

- The file exports `BreathingTimer` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
