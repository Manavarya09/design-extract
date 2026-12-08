Build a React Native mobile app screen called `Plans`: "Plans".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-plans.json
```

It writes `components/mobile/plans.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A subscription screen with a close button, a short heading, three benefits and a choice of yearly or monthly, where yearly shows its saving. Under the Start free trial button are the price for the picked plan, how it renews in plain words, and Restore purchase.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `Plans`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Plan = {
  id: string
  name: string
  /** The amount charged each time, such as "$39.99". */
  price: string
  /** How often, after the amount: "a year". */
  period: string
  /** A second line, such as what a year works out to each month. */
  note?: string
  /** A short tag on the card, such as the saving against the other plan. */
  badge?: string
  /** The full sentence shown under the button when this plan is picked. */
  priceLine: string
  /** How the plan renews, in plain words, for the small print. */
  renewal: string
}

export type PlansProps = {
  title?: string
  lede?: string
  benefits?: string[]
  /** Two read best: they sit side by side. */
  plans?: Plan[]
  /** The plan picked. Leave out and the screen keeps track itself, starting with the first. */
  planId?: string
  onPlanChange?: (id: string) => void
  buttonLabel?: string
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** Called with the picked plan's id. */
  onStart?: (id: string) => void
  onRestore?: () => void
  onClose?: () => void
}
```

Defaults, when a prop is left out:

- `Plans`: `title = "Read without limits"`, `lede = "Try Fernbook Plus free for 7 days."`, `plans = PLANS`, `buttonLabel = "Start free trial"`, `busy = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Plans planId={planId} onPlanChange={setPlanId} busy={busy} buttonLabel={…} onStart={() => { setBusy(true) setTimeout(() => { setBusy(false) setStarted(true) }, 900) }} />
```

## Screen readers and touch

The two plans are radio buttons in a named group; each reads its name, price and saving and reports whether it is checked. The price line under the button is announced when the plan changes. The close button has a spoken name, the main button reports busy, and every control is at least 44 points tall.

## Done when

- The file exports `Plans` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
