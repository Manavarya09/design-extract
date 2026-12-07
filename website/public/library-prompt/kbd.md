Build a React UI component called `Kbd`: "Kbd".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A key cap for a single key and a group that sets several as a shortcut, such as Cmd+K. Two sizes, an inverted tone for dark fills, and an optional separator between keys.

## How it works

A key cap for one key and a group that sets several side by side as a shortcut. Two sizes, and an inverted tone for use on a dark fill.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type KbdProps = React.ComponentProps<"kbd"> & {
  size?: keyof typeof sizes
  tone?: keyof typeof tones
  /** The key's spoken name when the cap shows a symbol, e.g. "Command" for ⌘. */
  label?: string
}

export type KbdGroupProps = React.ComponentProps<"kbd"> & {
  /** Set between keys: "+" for keys held together, "then" for keys in turn. */
  separator?: React.ReactNode
}
```

## Keyboard and screen readers

Uses the kbd element, with a group nested as kbd inside kbd as HTML describes for shortcuts. A cap that shows a symbol can carry a spoken name, so a screen reader says Command rather than the glyph. Nothing here takes focus.

## Done when

- The file exports `Kbd` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
