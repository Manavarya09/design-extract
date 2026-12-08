Build a React website section called `HowItWorks`: "How it works steps".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/how-it-works.json
```

It writes `components/website-pack/how-it-works.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Three numbered steps on a line, each with a small drawing of what you do in it. The line runs down the side on a phone.

## How it works

Written for the pack; no third-party code. Each step has a small drawing of what you do in it; the numbers sit on a line that runs through the steps.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `HowItWorks`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HowItWorksStep = {
  title: string
  description: string
  time?: string
  /** One of the drawn pictures, or your own node. */
  visual?: "hours" | "link" | "reminder" | React.ReactNode
}

export type HowItWorksProps = {
  title?: string
  description?: string
  steps?: HowItWorksStep[]
  className?: string
}
```

Defaults, when a prop is left out:

- `HowItWorks`: `title = "Running by this afternoon"`, `description = "Three steps, and the third one is doing nothing."`, `steps = defaultSteps`

## Keyboard and screen readers

An ordered list, so the count and order are announced. The numerals and drawings are decoration.

## Done when

- The file exports `HowItWorks` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
