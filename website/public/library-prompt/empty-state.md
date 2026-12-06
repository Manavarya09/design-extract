Build a React UI component called `EmptyState`: "Empty state".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A block for when there is nothing to show: a small picture drawn in SVG from the theme's colours, a title, one sentence, and a primary and secondary action. Three kinds: nothing yet, no results for a search, and something went wrong; two sizes, centred or left-aligned.

## How it works

nothing to show: a small picture drawn in SVG from the theme's colours, a title, one sentence and up to two actions. Three kinds: nothing yet, no results for a search, and something went wrong.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EmptyStateAction = {
  label: string
  /** With `href` the action is a link, otherwise a button. */
  href?: string
  onClick?: () => void
}

export type EmptyStateProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** Which picture and tone: nothing yet, no search results, or a failure. */
  variant?: "empty" | "search" | "error"
  title: React.ReactNode
  description?: React.ReactNode
  primaryAction?: EmptyStateAction
  secondaryAction?: EmptyStateAction
  /** Your own picture in place of the drawn one, or `null` for none. */
  illustration?: React.ReactNode
  /** The heading element, so the title fits the page outline. */
  heading?: "h2" | "h3" | "h4"
  size?: "sm" | "md"
  align?: "center" | "start"
}
```

## Keyboard and screen readers

The picture is decorative and hidden from screen readers; the title is a real heading whose level you choose. Actions are links when given an href and buttons otherwise, with a visible focus ring. The error kind is told apart by its picture and wording, not by colour. Add role="status" or role="alert" yourself when the block appears in response to something the person did.

## Done when

- The file exports `EmptyState` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
