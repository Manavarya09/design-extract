Build a React UI component called `Dialog`: "Dialog".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/dialog.json
```

It writes `components/designlang/dialog.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A centred panel over a dimmed page, with a header and optional icon tile, a body and a footer strip for actions. Three widths (sm, md, lg); the panel can also be rendered on its own as a still picture.

## How it works

`DialogPanel` and its parts also render on their own, outside a dialog, as a still picture of the panel.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `Dialog`, `DialogTrigger`, `DialogClose`, `DialogPanel`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogFooter`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DialogPanelProps = React.ComponentProps<"div"> & {
  size?: "sm" | "md" | "lg"
  /** Hide the corner close button, for a dialog that must be answered. */
  hideClose?: boolean
  closeLabel?: string
}

export type DialogContentProps = Omit<
  React.ComponentProps<typeof DialogPrimitive.Content>,
  "asChild"
> &

export type DialogHeaderProps = React.ComponentProps<"div"> & {
  /** A small drawing set in a tile beside the title. */
  icon?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `DialogPanel`: `size = "md"`, `hideClose = false`, `closeLabel = "Close"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Dialog>
<DialogTrigger asChild>
<DialogClose asChild>
<DialogPanel size="sm" className="max-w-none sm:max-w-md lg:max-w-none">
<DialogContent size="sm">
<DialogHeader icon={CalendarOff}>
<DialogTitle>
<DialogDescription>
<DialogBody className="grid gap-4">
<DialogFooter>
```

## Keyboard and screen readers

Built on Radix Dialog: focus moves into the panel and is kept there, Escape or a click outside closes it, and focus returns to the control that opened it. The title and description name the dialog for screen readers and the close button has a label.

## Done when

- The file exports `Dialog`, `DialogTrigger`, `DialogClose`, `DialogPanel`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogBody`, `DialogFooter` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
