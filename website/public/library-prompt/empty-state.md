Build a React UI component called `EmptyState`: "Empty state".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/empty-state.json
```

It writes `components/designlang/empty-state.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A block for when there is nothing to show: a small picture drawn in SVG from the theme's colours, a title, one sentence, and a primary and secondary action. Three kinds: nothing yet, no results for a search, and something went wrong; two sizes, centred or left-aligned.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `EmptyState`, `EmptyStateIllustration`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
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

Defaults, when a prop is left out:

- `EmptyState`: `variant = "empty"`, `size = "md"`, `align = "center"`
- `EmptyStateIllustration`: `variant = "empty"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<EmptyState size="sm" heading="h4" title="Nobody is waiting yet" description="Patients who ask for an earlier slot join this list. The next cancellation is offered to them in order." primaryAction={…} secondaryAction=…>
<EmptyState variant="search" size="sm" heading="h4" title="No patients match “Okafr”" description="Check the spelling, or search by phone number or date of birth instead." primaryAction={…} secondaryAction={…} />
<EmptyState variant="error" size="sm" heading="h4" title="The schedule did not load" description="Harbor could not reach the calendar. Your bookings are safe. Try again in a moment." primaryAction={…} secondaryAction=…>
```

## Keyboard and screen readers

The picture is decorative and hidden from screen readers; the title is a real heading whose level you choose. Actions are links when given an href and buttons otherwise, with a visible focus ring. The error kind is told apart by its picture and wording, not by colour. Add role="status" or role="alert" yourself when the block appears in response to something the person did.

## Done when

- The file exports `EmptyState`, `EmptyStateIllustration` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
