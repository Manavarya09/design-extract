Build a React UI component called `Tabs`: "Tabs".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Tabs in three looks: an underlined row, a segmented control and a vertical list. A tab can carry an icon and a count that inverts when the tab is open.

## How it works

Three looks: an underlined row, a segmented control ("pills") and a vertical list. A tab can carry a count, which inverts when its tab is open.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TabsVariant = "underline" | "pills" | "vertical"

export type TabsProps = Omit<
  React.ComponentProps<typeof TabsPrimitive.Root>,
  "orientation"
> & {
  /** `vertical` also switches the arrow keys to up and down. */
  variant?: TabsVariant
}

export type TabsTriggerProps = React.ComponentProps<
  typeof TabsPrimitive.Trigger
> & {
  /** A number set after the label: unread notes, open forms and so on. */
  count?: number | string
  icon?: React.ReactNode
}
```

## Keyboard and screen readers

A real tablist: Tab moves into the row and on to the open panel, the arrow keys move between tabs (up and down in the vertical look), Home and End jump to the first and last. Each panel is labelled by its tab, and a count is read after the tab's name.

## Done when

- The file exports `Tabs` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
