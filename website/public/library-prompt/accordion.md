Build a React UI component called `Accordion`: "Accordion".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/accordion.json
```

It writes `components/designlang/accordion.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Sections that open and close, one at a time or several, as a bordered panel or as plain ruled rows. A row can carry a leading icon and a trailing line that sums up what is inside; the height animates unless reduced motion is on.

## How it works

The height animates with CSS grid rows, and not at all under reduced motion.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type AccordionProps = React.ComponentProps<
  typeof AccordionPrimitive.Root
> & {
  look?: "panel" | "plain"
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

What the named options look like:

- `"panel"`: A bordered panel with a hairline between rows.
- `"plain"`: Rows only, ruled above and below, for use inside a page or a card.

Defaults, when a prop is left out:

- `Accordion`: `look = "panel"`
- `AccordionTrigger`: `level = 3`
- `AccordionContent`: `inset = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Accordion type="single" collapsible defaultValue="hours" className="mt-5">
<Accordion type="multiple" look="plain" defaultValue={…} className="mt-5" >
<AccordionItem value="hours">
<AccordionTrigger icon={Clock} meta="Six days, from 08:00">
<AccordionTrigger icon={Bell} meta="2 of 3 switched on">
<AccordionTrigger icon={Queue} meta="6 people waiting">
<AccordionContent inset>
<AccordionContent className="text-muted-foreground">
```

## Keyboard and screen readers

Each row is a heading holding a button that says whether its section is open. Enter or Space opens and closes it, the up and down arrows move between rows, Home and End jump to the first and last. Closed sections are hidden from the tab order and from screen readers.

## Done when

- The file exports `Accordion`, `AccordionItem`, `AccordionTrigger`, `AccordionContent` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
