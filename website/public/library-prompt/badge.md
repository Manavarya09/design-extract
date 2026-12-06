Build a React UI component called `Badge`: "Badge".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A status label in four looks (solid accent, inverted, outline, subtle panel), three sizes and pill or tag corners, with an optional dot or icon. It also comes as a removable chip and as a count that caps at 99+.

## How it works

three sizes and two shapes, with an optional dot or icon in front, a removable form whose remove button is labelled, and a count form that caps at a maximum and still tells a screen reader the real number.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  children: React.ReactNode
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  shape?: keyof typeof shapes
  /** A dot before the label: filled, a hollow ring, or filled with a slow ping. */
  dot?: boolean | "solid" | "ring" | "live"
  /** A small icon before the label. It is hidden from screen readers. */
  icon?: React.ReactNode
  /** Adds a remove button after the label. */
  onRemove?: () => void
  /** What the remove button is called. Defaults to "Remove" plus the label. */
  removeLabel?: string
}

export type CountBadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  count: number
  /** Counts above this show as "99+". */
  max?: number
  /** What is being counted, for screen readers: "unread", "on the waiting list". */
  label?: string
  variant?: keyof typeof variants
  size?: "sm" | "md"
}
```

## Keyboard and screen readers

A badge is plain text, so it is read in place; dots and icons are hidden from screen readers and no status relies on colour alone. The remove control is a real button named after the label it removes, reachable with Tab and pressed with Enter or Space. A capped count still reads out the real number and what it counts.

## Done when

- The file exports `Badge` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
