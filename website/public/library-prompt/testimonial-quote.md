Build a React website section called `TestimonialQuote`: "Testimonial quote".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

One long quote with its author, and the result it led to drawn beside it as before and after.

## How it works

Written for the pack; no third-party code. One long quote, with the result it led to drawn beside it as a before and after.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TestimonialQuoteProps = {
  quote?: string
  name?: string
  role?: string
  company?: string
  /** An image URL. Without it the initials are shown. */
  avatar?: string
  /** The measured change. `before` and `after` are numbers on the same scale. */
  result?: {
    label: string
    before: { value: number; text: string; caption: string }
    after: { value: number; text: string; caption: string }
  }
  link?: { label: string; href: string }
  className?: string
}
```

## Keyboard and screen readers

A figure with a caption. Initials stand in for a photo and are hidden from screen readers; the before and after are a description list.

## Done when

- The file exports `TestimonialQuote` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
