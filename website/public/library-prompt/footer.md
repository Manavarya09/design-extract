Build a React website section called `Footer`: "Footer with link columns".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/footer.json
```

It writes `components/website-pack/footer.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Brand, a status line, four columns of links, a legal row, and the brand name set very large as an outline.

## How it works

Written for the pack; no third-party code. The brand name is set very large across the foot as an outline; it is decoration and is hidden from screen readers.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `Footer`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FooterColumn = {
  title: string
  links: { label: string; href: string }[]
}

export type FooterProps = {
  brand?: string
  blurb?: string
  columns?: FooterColumn[]
  legal?: { label: string; href: string }[]
  /** The line after the year, usually the company's legal name. */
  owner?: string
  /** Pass the year yourself. Reading the clock here would stop the page
   *  from being prerendered. Left out, the line shows no year. */
  year?: number
  /** A line saying the service is up, with a link to the status page. */
  status?: { label: string; href: string }
  /** Sets the brand name very large across the foot, as an outline. */
  wordmark?: boolean
  className?: string
}
```

Defaults, when a prop is left out:

- `Footer`: `brand = "Harbor"`, `blurb = "Online booking, reminders and a waiting list for clinics of one to fifty rooms."`, `columns = defaultColumns`, `owner = "Harbor Scheduling Ltd"`, `status = { label: "All systems normal", href: "#status" }`, `wordmark = true`

## Keyboard and screen readers

Each column is a labelled navigation region. The outlined name is decoration and is hidden from screen readers.

## Done when

- The file exports `Footer` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
