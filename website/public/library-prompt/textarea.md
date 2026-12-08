Build a React UI component called `Textarea`: "Textarea".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/textarea.json
```

It writes `components/designlang/textarea.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A multi-line field that grows with its text up to a set number of rows, then scrolls. It takes a label, a hint, an error and a character count against a soft limit: going over is allowed, shown in the count and marks the field invalid, so a pasted draft is never cut short.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `Textarea`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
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

Defaults, when a prop is left out:

- `Textarea`: `rows = 3`, `maxRows = 8`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Textarea name="update" label="Public update" hint="Shown on the status page and sent by text to 2,140 subscribers." limit={280} rows={3} maxRows={7} value={update} onChange={…} />
<Textarea name="steps" label="What the on-call engineer did" required placeholder="Each step on its own line, with the time." rows={3} maxRows={5} value={steps} onChange={…} error={…} />
<Textarea name="private" label="Private note" note="Optional" rows={2} maxRows={4} placeholder="Only your team sees this." hint="Grows from two lines to four, then scrolls." />
```

## Keyboard and screen readers

The label is tied with for/id, and the hint, error and count are linked with aria-describedby, so they are read when the field is focused. Over the limit or with an error the field is marked aria-invalid, and errors are shown with an icon and weight rather than colour. Near the limit a polite status says how many characters are left, instead of announcing every key.

## Done when

- The file exports `Textarea` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
