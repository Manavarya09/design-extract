Build a React website section called `HeroSignup`: "Hero with sign-up form".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A headline and an email form beside a working sample of the booking page: pick a day and a time.

## How it works

Written for the pack; no third-party code. The phone beside the form is a working sample of the page a patient would see: the day and time can be picked with a pointer or the keyboard.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HeroSignupProps = {
  title?: string
  description?: string
  fieldLabel?: string
  placeholder?: string
  submitLabel?: string
  note?: string
  doneMessage?: string
  facts?: { term: string; detail: string }[]
  /** Called with the email. Without it the form only shows the done message. */
  onSubmit?: (email: string) => void | Promise<void>
  /** Replaces the sample booking page. */
  aside?: React.ReactNode
  className?: string
}
```

## Keyboard and screen readers

The field has a visible label and a described note, and the result is announced. The sample is a labelled group of buttons that state which day and time are chosen.

## Done when

- The file exports `HeroSignup` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
