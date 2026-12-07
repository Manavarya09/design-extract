Build a React UI component called `OtpInput`: "One-time code input".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Boxes for a verification code, six by default, with optional groups (123 456), digits only or letters and digits, a label, a hint and an error. Typing fills the next box, pasting fills them all, and Backspace steps back.

## How it works

A row of boxes for a verification code. Underneath is one real input, so there is one label, one value, autofill from a text message (autocomplete="one-time-code") and the number keypad on phones; the boxes are only drawn. Typing fills the next box, pasting fills them all, Backspace steps back, the arrow keys and Home and End move between boxes.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OtpInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "size" | "maxLength"
> & {
  /** How many boxes. */
  length?: number
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Called once every box is filled. */
  onComplete?: (value: string) => void
  /** Digits only (the default), or letters and digits. */
  mode?: "numeric" | "alphanumeric"
  /** Draw a gap with a dash after every this many boxes, e.g. 3 for 123-456. */
  groupSize?: number
  label?: React.ReactNode
  hint?: React.ReactNode
  /** When set, the code is marked invalid and this is shown under it. */
  error?: React.ReactNode
  /** Classes for the wrapper around the label, boxes and messages. */
  wrapperClassName?: string
}
```

## Keyboard and screen readers

One real input sits under the drawn boxes, so the code has one label, one value and one place in the tab order, and phones offer the number keypad and the code from a text message (inputmode numeric, autocomplete one-time-code). The arrow keys, Home and End move between boxes. The hint and error are linked with aria-describedby and an error sets aria-invalid; the boxes themselves are hidden from screen readers.

## Done when

- The file exports `OtpInput` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
