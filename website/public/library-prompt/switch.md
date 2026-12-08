Build a React UI component called `Switch`: "Switch".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/switch.json
```

It writes `components/designlang/switch.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An on/off switch in two sizes, with an optional label and description on either side. The thumb stretches while pressed and lands with a slight overshoot; the track fills with the accent when on.

## How it works

With a label it becomes a row (switch, label and a description), and the hit area reaches past the drawn track.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Switch`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SwitchProps = React.ComponentProps<typeof SwitchPrimitive.Root> & {
  size?: "sm" | "md"
  /** With a label the switch renders as a row: switch, label, description. */
  label?: React.ReactNode
  description?: React.ReactNode
  /** Which side of the label the switch sits on. */
  side?: "start" | "end"
  /** Classes for the row (only used with a label). */
  rowClassName?: string
}
```

Defaults, when a prop is left out:

- `Switch`: `size = "md"`, `side = "start"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Switch side="end" defaultChecked label="Direct messages" description="A banner and a sound when someone writes to you." />
<Switch side="end" label="Mentions in threads you follow" description="Off means you only see them in the Activity tab." />
<Switch side="end" checked={quiet} onCheckedChange={setQuiet} label="Quiet hours" description={…} />
```

## Keyboard and screen readers

Built on Radix Switch: a button with the switch role that Space and Enter toggle, announced as on or off. The label is tied with for/id so clicking it toggles too, the description is read through aria-describedby, and focus shows a visible outline. Without a label, pass aria-label or aria-labelledby.

## Done when

- The file exports `Switch` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
