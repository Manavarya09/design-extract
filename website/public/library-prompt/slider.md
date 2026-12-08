Build a React UI component called `Slider`: "Slider".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/slider.json
```

It writes `components/designlang/slider.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A slider for one value or a range, with an optional label and value readout above the track and optional marks below it, as plain ticks or ticks with words. Values are written by a format function, so units and words read the same everywhere.

## How it works

The thumb grows a little under the pointer and its hit area reaches past the drawn circle.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Slider`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SliderMark = number | { value: number; label?: React.ReactNode }

export type SliderProps = Omit<
  React.ComponentProps<typeof SliderPrimitive.Root>,
  "children"
> & {
  /** Names the slider; shown above the track. */
  label?: React.ReactNode
  /** Help under the track. */
  hint?: React.ReactNode
  /** How a value is written in the readout and read out by screen readers. */
  formatValue?: (value: number) => string
  /** Show the value (or range) at the end of the label line. On by default with a label. */
  showValue?: boolean
  /** Ticks under the track: values, or values with a word. */
  marks?: SliderMark[]
  /** Names for each thumb of a range, read after the label. */
  thumbLabels?: string[]
  /** Classes for the wrapper around the label, track, marks and hint. */
  wrapperClassName?: string
}
```

Defaults, when a prop is left out:

- `Slider`: `formatValue = (v) => String(v)`, `min = 0`, `max = 100`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Slider label="Distance" min={2} max={20} step={0.5} minStepsBetweenThumbs={2} value={distance} onValueChange={setDistance} formatValue={…} marks={…} />
<Slider label="Most climbing" min={0} max={1200} step={50} value={climb} onValueChange={setClimb} formatValue={…} hint="Total height gained over the walk." />
<Slider label="Longest drive" min={15} max={90} step={15} value={drive} onValueChange={setDrive} formatValue={minutes} marks={…} />
```

## Keyboard and screen readers

Built on Radix Slider: each thumb has the slider role, the arrow keys move by one step, Page Up and Page Down by ten, Home and End jump to the ends. Each thumb is named by the label (plus minimum or maximum in a range) and announces the formatted value through aria-valuetext. The marks and the readout are hidden from screen readers, as the thumbs already say the same.

## Done when

- The file exports `Slider` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
