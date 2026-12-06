Build a React UI component called `Accordion`: "Accordion".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Sections that open and close, one at a time or several, as a bordered panel or as plain ruled rows. A row can carry a leading icon and a trailing line that sums up what is inside; the height animates unless reduced motion is on.

## How it works

One section open at a time or several. A row can carry a leading icon and a trailing line that sums up what is inside. The height animates with CSS grid rows, and not at all under reduced motion.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type AccordionProps = React.ComponentProps<
  typeof AccordionPrimitive.Root
> & {
  look?: keyof typeof looks
}

export type AccordionTriggerProps = React.ComponentProps<
  typeof AccordionPrimitive.Trigger
> & {
  /** Drawn in a small tile before the title. */
  icon?: React.ReactNode
  /** A short line after the title, such as the current setting. */
  meta?: React.ReactNode
  /** The heading level the row sits at in the page. */
  level?: 2 | 3 | 4 | 5
}

export type AccordionContentProps = Omit<
  React.ComponentProps<typeof AccordionPrimitive.Content>,
  "forceMount"
> & {
  /** Lines the content up with the title when the rows have icons. */
  inset?: boolean
}
```

## Keyboard and screen readers

Each row is a heading holding a button that says whether its section is open. Enter or Space opens and closes it, the up and down arrows move between rows, Home and End jump to the first and last. Closed sections are hidden from the tab order and from screen readers.

## Done when

- The file exports `Accordion` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
