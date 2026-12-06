Build a React website section called `AnnouncementBar`: "Announcement bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

One line across the top of the page with a link and a dismiss button, in three tones.

## How it works

Written for the pack; no third-party code.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type AnnouncementBarProps = {
  label?: string
  message?: string
  link?: { label: string; href: string }
  /** inverted: page text colour as the fill. accent: the brand colour. plain: a ruled strip on the page. */
  tone?: "inverted" | "accent" | "plain"
  dismissible?: boolean
  onDismiss?: () => void
  className?: string
}
```

## Keyboard and screen readers

The dismiss button has a name. The bar is a labelled region, so it can be skipped. The pulsing dot stops with reduced motion.

## Done when

- The file exports `AnnouncementBar` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
