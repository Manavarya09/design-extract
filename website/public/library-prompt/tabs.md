Build a React UI component called `Tabs`: "Tabs".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/tabs.json
```

It writes `components/designlang/tabs.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Tabs in three looks: an underlined row, a segmented control and a vertical list. A tab can carry an icon and a count that inverts when the tab is open.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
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

Defaults, when a prop is left out:

- `Tabs`: `variant = "underline"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Tabs defaultValue="visits">
<Tabs variant="pills" defaultValue="week">
<Tabs variant="vertical" defaultValue="reminders" className="mt-5">
<TabsList aria-label="Patient record" className="px-5 sm:px-6">
<TabsList aria-label="Period">
<TabsTrigger value="visits" count={6}>
<TabsTrigger value="billing">
<TabsContent value="visits" className="bg-background">
<TabsContent value="notes" className="bg-background p-5 sm:p-6">
```

## Keyboard and screen readers

A real tablist: Tab moves into the row and on to the open panel, the arrow keys move between tabs (up and down in the vertical look), Home and End jump to the first and last. Each panel is labelled by its tab, and a count is read after the tab's name.

## Done when

- The file exports `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
