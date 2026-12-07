Build a React UI component called `Tooltip`: "Tooltip".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A small label that appears beside a control on hover or focus. A plain variant for a name and a rich variant with a title, a line of explanation and a shortcut; four sides, with an arrow.

## How it works

A small inverted label beside a control. Plain for a name; rich for a title, a line of explanation and a shortcut. Four sides, with an arrow. `TooltipBubble` is the label alone, as a still picture.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TooltipText = {
  /** The label. With nothing else set the tooltip is the plain kind. */
  title: React.ReactNode
  /** A line of explanation. Setting this, or `shortcut`, makes the rich kind. */
  description?: React.ReactNode
  /** Keys shown as caps, one entry per key. A hint only: bind them yourself. */
  shortcut?: string[]
}

export type TooltipProps = TooltipText & {
  side?: Side
  align?: "start" | "center" | "end"
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
  /** The control the tooltip describes: one element that can take focus. */
  children: React.ReactElement
}

export type TooltipBubbleProps = Omit<React.ComponentProps<"div">, "title"> &
```

## Keyboard and screen readers

Built on Radix Tooltip: it shows on keyboard focus as well as hover, Escape hides it, and the text is tied to the control as its description. Icon buttons still need their own label; the tooltip does not replace it.

## Done when

- The file exports `Tooltip` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
