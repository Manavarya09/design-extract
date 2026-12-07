Build a React website section called `Navbar`: "Navigation bar with mobile menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Brand, a product menu that opens a panel of links, sign-in and one button. Below 768px everything moves into a menu.

## How it works

Written for the pack; no third-party code. The product menu is a disclosure (a button that shows a panel of links), not an ARIA menu, so Tab moves through it like any other links.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type NavbarLink = { label: string; href: string }

export type NavbarProduct = NavbarLink & {
  description: string
  /** One of the drawn glyphs, or your own icon. */
  icon?: "calendar" | "bell" | "list" | "form" | React.ReactNode
}

export type NavbarProps = {
  brand?: string
  homeHref?: string
  /** Shown in the product menu. Pass an empty array to leave the menu out. */
  products?: NavbarProduct[]
  productLabel?: string
  /** A short note beside the product links, such as what shipped last. */
  feature?: { label: string; title: string; description: string; href: string }
  links?: NavbarLink[]
  signIn?: NavbarLink
  cta?: NavbarLink
  /** Keeps the bar at the top of the window while the page scrolls. */
  sticky?: boolean
  className?: string
}
```

## Keyboard and screen readers

The product button and the menu button each state whether they are open. Escape closes the open one and returns focus to its button; the product panel also closes when focus leaves it.

## Done when

- The file exports `Navbar` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
