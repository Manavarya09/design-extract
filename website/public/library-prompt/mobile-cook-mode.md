Build a React Native mobile app screen called `CookMode`: "Cook mode".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-cook-mode.json
```

It writes `components/mobile/cook-mode.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A recipe one step at a time: a segmented progress line, the step number set very large, the instruction in big type to read from across the kitchen with a tip beneath it, a timer card with the time set very large beside a ring that empties, start, pause and reset, a checklist of what the step uses, and back and next buttons filling the foot.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the timer ring and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `CookMode`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CookIngredient = {
  id: string
  /** "2 tbsp". */
  amount: string
  name: string
}

export type CookStep = {
  id: string
  /** A few words for the step: "Sear the ribs". */
  title: string
  /** The instruction, written to be read from across the kitchen. */
  text: string
  /** What this step uses. */
  ingredients?: CookIngredient[]
  /** A timer for the step, in seconds, and its name. */
  timer?: { label: string; seconds: number }
  /** A short tip under the instruction. */
  tip?: string
}

export type CookModeProps = {
  recipe?: string
  /** "Serves 4". */
  serves?: string
  steps?: CookStep[]
  /** The index of the step on show, from 0. */
  step?: number
  onStepChange?: (index: number) => void
  /** Ids of the ingredients ticked off. */
  checked?: string[]
  onToggleIngredient?: (id: string) => void
  /** Seconds left on the step's timer. Leave out for the full time. */
  remaining?: number
  running?: boolean
  onStart?: () => void
  onPause?: () => void
  onReset?: () => void
  onClose?: () => void
}
```

Defaults, when a prop is left out:

- `CookMode`: `recipe = "Red wine short ribs"`, `serves = "Serves 4"`, `steps = STEPS`, `step = 1`, `checked = []`, `running = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CookMode steps={STEPS} step={step} onStepChange={go} checked={checked} onToggleIngredient={…} remaining={remaining} running={running} onStart={…} onPause={…} onReset={…} />
```

## Screen readers and touch

The progress line reads the step and the total. The timer reads the time left in words, and its buttons say whether they start, pause or reset it. Each ingredient is a checkbox that reads its amount and name. The next button names the step it goes to and the back button is marked disabled on the first step. Every control is at least 44 points.

## Done when

- The file exports `CookMode` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
