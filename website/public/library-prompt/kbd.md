Build a React UI component called `Kbd`: "Kbd".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/kbd.json
```

It writes `components/designlang/kbd.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A key cap for a single key and a group that sets several as a shortcut, such as Cmd+K. Two sizes, an inverted tone for dark fills, and an optional separator between keys.

## How it works

Two sizes, and an inverted tone for use on a dark fill.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `Kbd`, `KbdGroup`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type KbdProps = React.ComponentProps<"kbd"> & {
  size?: "sm" | "md"
  tone?: "default" | "inverted"
  /** The key's spoken name when the cap shows a symbol, e.g. "Command" for ⌘. */
  label?: string
}

export type KbdGroupProps = React.ComponentProps<"kbd"> & {
  /** Set between keys: "+" for keys held together, "then" for keys in turn. */
  separator?: React.ReactNode
}
```

What the named options look like:

- `"default"`: On the page or on a card.
- `"inverted"`: On an inverted (bg-foreground) surface such as a tooltip.

Defaults, when a prop is left out:

- `Kbd`: `size = "md"`, `tone = "default"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Kbd label="Command">
<Kbd>
<Kbd size="sm" label="Command">
<KbdGroup>
<KbdGroup separator="+">
```

## Keyboard and screen readers

Uses the kbd element, with a group nested as kbd inside kbd as HTML describes for shortcuts. A cap that shows a symbol can carry a spoken name, so a screen reader says Command rather than the glyph. Nothing here takes focus.

## Done when

- The file exports `Kbd`, `KbdGroup` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
