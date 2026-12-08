Build a React website section called `CtaBand`: "Call to action band".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/cta-band.json
```

It writes `components/website-pack/cta-band.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A band in the brand colour with a headline, one button, one link and a card from the product leaning out of it.

## How it works

Written for the pack; no third-party code.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `CtaBand`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CtaBandProps = {
  title?: string
  description?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  /** Replaces the drawn card. Pass null to leave the side empty. */
  aside?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `CtaBand`: `title = "Take your first online booking today"`, `primary = { label: "Start free", href: "#start" }`, `secondary = { label: "Book a 20-minute walkthrough", href: "#demo" }`

## Keyboard and screen readers

Focus rings on the band use the band’s own text colour so they stay visible. The drawn card is one image with a text description.

## Done when

- The file exports `CtaBand` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
