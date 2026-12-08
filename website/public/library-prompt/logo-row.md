Build a React website section called `LogoRow`: "Logo row".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/logo-row.json
```

It writes `components/website-pack/logo-row.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Customer names drifting sideways as a marquee that pauses under the pointer. Takes image logos when you have them.

## How it works

Written for the pack; no third-party code. The names drift sideways as a marquee: the list is rendered twice and the track moves by one copy. With reduced motion, or marquee={false}, it is a plain wrapped row.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `LogoRow`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LogoRowItem = {
  name: string
  /** An image URL. Without it the name is set as a wordmark. */
  src?: string
}

export type LogoRowProps = {
  statement?: string
  logos?: LogoRowItem[]
  marquee?: boolean
  /** Seconds for one pass. */
  duration?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `LogoRow`: `statement = "1,200 clinics take their bookings through Harbor"`, `logos = defaultLogos`, `marquee = true`, `duration = 36`

## Keyboard and screen readers

The names are a list; the second copy that closes the loop is hidden from screen readers. With reduced motion the row stands still and wraps.

## Done when

- The file exports `LogoRow` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
