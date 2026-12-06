Build a React website section called `Faq`: "Frequently asked questions".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Heading and a contact card on the left; on the right, questions that open in place, filtered by topic.

## How it works

Written for the pack; no third-party code. The keyboard behaviour follows the accordion pattern in the WAI-ARIA Authoring Practices: each question is a button in a heading, Enter or Space toggles it, and Up, Down, Home and End move between questions. Topics filter the list.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FaqItem = { question: string; answer: string; topic?: string }

export type FaqProps = {
  title?: string
  description?: string
  /** Who answers, shown as a small card under the heading. */
  contact?: { label: string; href: string; people?: string[]; note?: string }
  items?: FaqItem[]
  /** Shows the topic filter when items carry topics. */
  filter?: boolean
  /** Index of the question open at first, or -1 for none. */
  defaultOpen?: number
  className?: string
}
```

## Keyboard and screen readers

Each question is a button that states whether its answer is open. Enter or Space toggles; Up, Down, Home and End move between questions. Closed answers are out of the tab order. The topic buttons state which is chosen.

## Done when

- The file exports `Faq` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
