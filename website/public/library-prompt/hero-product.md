Build a React website section called `HeroProduct`: "Hero with product shot".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/hero-product.json
```

It writes `components/website-pack/hero-product.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Headline, two buttons and a line of proof beside a drawn app window with two notices laid over it. Split or centred.

## How it works

Written for the pack; no third-party code. The product shot is drawn in markup so it takes the theme; pass your own through `shot`.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `HeroProduct`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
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

Defaults, when a prop is left out:

- `HeroProduct`: `title = "Bookings your front desk never has to chase"`, `primary = { label: "Start free", href: "#start" }`, `secondary = { label: "See a clinic use it", href: "#story" }`, `notes = ["Free for 14 days", "No card needed"]`, `layout = "split"`

## Keyboard and screen readers

The drawn schedule is one image with a text description. Pass your own screenshot through shot. The entrance is skipped with reduced motion.

## Done when

- The file exports `HeroProduct` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
