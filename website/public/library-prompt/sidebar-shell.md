Build a React UI component called `SidebarShell`: "Sidebar app shell".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A whole app frame: a sidebar with a brand, grouped links with icons and counts and a user block; a top bar with a title or breadcrumb, search and actions; and a scrolling content area. The sidebar folds to icons on a toggle and becomes an off-canvas panel under 768px.

## How it works

A whole app frame: a sidebar (brand, grouped links with icons and counts, a user block at the foot), a top bar (title or breadcrumb, search, actions) and a scrolling content area. The sidebar folds to icons on a toggle; under 768px it becomes an off-canvas panel, which is the Radix Dialog.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ShellNavItem = {
  label: string
  href: string
  icon?: React.ReactNode
  /** A number after the label: unread messages, people waiting. */
  count?: number | string
  /** `accent` fills the count, for the one that needs attention. */
  countTone?: "quiet" | "accent"
  /** The page being shown. */
  active?: boolean
}

export type ShellNavGroup = {
  /** A small heading over the group. Leave out for the first group. */
  label?: string
  items: ShellNavItem[]
}

export type ShellBrand = {
  name: string
  /** A second line: the workspace, clinic or plan. */
  detail?: string
  /** A drawn mark for the tile. Without one, the first letter of the name. */
  mark?: React.ReactNode
  href?: string
}

export type ShellUser = {
  name: string
  detail?: string
  initials?: string
}

export type ShellSearch = {
  placeholder?: string
  /** A key that moves focus to the field from anywhere on the page. */
  shortcut?: string
  onSearch?: (query: string) => void
}

export type SidebarShellProps = Omit<React.ComponentProps<"div">, "title"> & {
  brand: ShellBrand
  nav: ShellNavGroup[]
  user?: ShellUser
  /** Makes the user block a button, to open an account menu of your own. */
  onUserClick?: () => void
  /** Sits above the user block; hidden while the sidebar is folded. */
  sidebarFooter?: React.ReactNode
  /** The top bar's left side: a title or a breadcrumb. */
  title?: React.ReactNode
  /** The search field's settings, or `false` for no field. */
  search?: ShellSearch | false
  /** The top bar's right side: a button or two. */
  actions?: React.ReactNode
  /** Folded to icons. Leave out to let the shell keep the state. */
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** The id of the content area, which the skip link points at. */
  contentId?: string
}
```

## Keyboard and screen readers

A skip link jumps to the content. The links sit in a nav landmark with the open page marked as current, and folded links keep their names. The fold button says whether the sidebar is expanded. Under 768px the menu button opens the sidebar as a dialog that keeps focus inside, closes on Escape or on choosing a link, and returns focus to the button. The search field has a label and an optional shortcut key.

## Done when

- The file exports `SidebarShell` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
