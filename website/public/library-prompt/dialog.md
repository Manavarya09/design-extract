Build a React UI component called `Dialog`: "Dialog".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A centred panel over a dimmed page, with a header and optional icon tile, a body and a footer strip for actions. Three widths (sm, md, lg); the panel can also be rendered on its own as a still picture.

## How it works

A centred panel over a dimmed page, in three widths, with a header (optional icon tile), a scrolling body and a footer strip. `DialogPanel` and its parts also render on their own, outside a dialog, as a still picture of the panel.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DialogPanelProps = React.ComponentProps<"div"> & {
  size?: keyof typeof widths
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

## Keyboard and screen readers

Built on Radix Dialog: focus moves into the panel and is kept there, Escape or a click outside closes it, and focus returns to the control that opened it. The title and description name the dialog for screen readers and the close button has a label.

## Done when

- The file exports `Dialog` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
