Build a React website section called `HeroProduct`: "Hero with product shot".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Headline, two buttons and a line of proof beside a drawn app window with two notices laid over it. Split or centred.

## How it works

Written for the pack; no third-party code. The product shot is drawn in markup so it takes the theme; pass your own through `shot`.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HeroProductProps = {
  title?: string
  description?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  /** Short reassurances under the buttons. */
  notes?: string[]
  /** A line of proof with initials standing in for faces. */
  proof?: { people: string[]; text: string }
  /** split: text left, product right and running off the edge. centred: text above, product below. */
  layout?: "split" | "centred"
  /** Your own screenshot or image. The drawn schedule is a stand-in. */
  shot?: React.ReactNode
  className?: string
}
```

## Keyboard and screen readers

The drawn schedule is one image with a text description. Pass your own screenshot through shot. The entrance is skipped with reduced motion.

## Done when

- The file exports `HeroProduct` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
