Build a React UI component called `Textarea`: "Textarea".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A multi-line field that grows with its text up to a set number of rows, then scrolls. It takes a label, a hint, an error and a character count against a soft limit: going over is allowed, shown in the count and marks the field invalid, so a pasted draft is never cut short.

## How it works

A multi-line field that grows with its text from `rows` up to `maxRows`, then scrolls. It can carry a label, a hint, an error and a character count against a limit. The limit is soft: going over is allowed, shown in the count and marks the field invalid, so a pasted draft is never cut short.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TextareaProps = Omit<React.ComponentProps<"textarea">, "rows"> & {
  label?: React.ReactNode
  /** Set after the label, e.g. "Optional". */
  note?: React.ReactNode
  /** Help shown under the field. */
  hint?: React.ReactNode
  /** When set, the field is marked invalid and this takes the hint's place. */
  error?: React.ReactNode
  /** Rows shown when empty. */
  rows?: number
  /** Rows it grows to before it scrolls. Set equal to `rows` to stop it growing. */
  maxRows?: number
  /** A soft character limit, shown as a count under the field. */
  limit?: number
  /** Classes for the wrapper around the label, field and messages. */
  wrapperClassName?: string
}
```

## Keyboard and screen readers

The label is tied with for/id, and the hint, error and count are linked with aria-describedby, so they are read when the field is focused. Over the limit or with an error the field is marked aria-invalid, and errors are shown with an icon and weight rather than colour. Near the limit a polite status says how many characters are left, instead of announcing every key.

## Done when

- The file exports `Textarea` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
