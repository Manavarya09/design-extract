Build a React UI component called `Switch`: "Switch".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

An on/off switch in two sizes, with an optional label and description on either side. The thumb stretches while pressed and lands with a slight overshoot; the track fills with the accent when on.

## How it works

An on/off control in two sizes. The thumb stretches while it is pressed and settles with a small overshoot when it lands; the track fills with the theme's accent when on. With a label it becomes a row (switch, label and a description), and the hit area reaches past the drawn track.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: keyof typeof tracks
  /** With a label the switch renders as a row: switch, label, description. */
  label?: React.ReactNode
  description?: React.ReactNode
  /** Which side of the label the switch sits on. */
  side?: "start" | "end"
  /** Classes for the row (only used with a label). */
  rowClassName?: string
}
```

## Keyboard and screen readers

Built on Radix Switch: a button with the switch role that Space and Enter toggle, announced as on or off. The label is tied with for/id so clicking it toggles too, the description is read through aria-describedby, and focus shows a visible outline. Without a label, pass aria-label or aria-labelledby.

## Done when

- The file exports `Switch` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
