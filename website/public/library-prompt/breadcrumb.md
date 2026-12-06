Build a React UI component called `Breadcrumb`: "Breadcrumb".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A trail of links with drawn chevron or slash separators and the current page marked. A long trail folds its middle into a button that opens a menu of the hidden pages; compose the parts or pass a list to BreadcrumbTrail.

## How it works

A trail of links in an ordered list with drawn separators and the current page marked. A long trail folds its middle into a "more" button that opens a menu of the hidden pages. Compose the parts, or hand `BreadcrumbTrail` a list and let it fold the middle for you.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BreadcrumbLinkProps = React.ComponentProps<"a"> & {
  /** Renders the child (a router link, say) with the link's look. */
  asChild?: boolean
}

export type BreadcrumbSeparatorProps = React.ComponentProps<"li"> & {
  mark?: "chevron" | "slash"
}

export type BreadcrumbCrumb = {
  label: string
  href: string
  icon?: React.ReactNode
}

export type BreadcrumbCollapsedProps = {
  /** The pages folded away, nearest the root first. */
  items: BreadcrumbCrumb[]
  /** What the button is called. */
  label?: string
  className?: string
}

export type BreadcrumbTrailProps = Omit<React.ComponentProps<"nav">, "children"> & {
  /** Root first; the last one is the current page. */
  items: BreadcrumbCrumb[]
  /** The most crumbs to show before the middle folds. At least 2. */
  max?: number
  mark?: "chevron" | "slash"
}
```

## Keyboard and screen readers

A nav landmark named Breadcrumb holding an ordered list. Separators are hidden from screen readers and the last crumb is announced as the current page. The folded middle is a real menu button: Enter, Space or the down arrow opens it, the arrows move through the links, Escape closes it and focus goes back to the button.

## Done when

- The file exports `Breadcrumb` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
