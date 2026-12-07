Build a React UI component called `CommandPalette`: "Command palette".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A search box over a grouped list of commands and records that filters as you type, with shortcut hints, an empty state and a footer of key hints. Opens with Cmd+K or Ctrl+K, or renders inline as a panel.

## How it works

The search box and list are hand-written: a filterable, grouped listbox with shortcut hints, an empty state and a footer of key hints. It opens with Cmd+K or Ctrl+K. `CommandPalettePanel` is the same thing without the dialog, for use inline or as a still picture.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CommandPaletteItem = {
  id: string
  label: string
  /** A quieter line after the label: where it goes, or a detail of the record. */
  hint?: string
  /** A 16px drawing, or any small node such as initials in a circle. */
  icon?: React.ReactNode
  /** Keys shown at the right, one entry per key. A hint only: bind them yourself. */
  shortcut?: string[]
  /** Extra words the search should match. */
  keywords?: string[]
  onSelect?: () => void
}

export type CommandPaletteGroup = {
  heading: string
  items: CommandPaletteItem[]
}

export type CommandPalettePanelProps = Omit<React.ComponentProps<"div">, "onSelect"> & {
  groups: CommandPaletteGroup[]
  placeholder?: string
  /** What a screen reader calls the search box. */
  label?: string
  defaultQuery?: string
  /** Called after an item's own onSelect. */
  onSelect?: (item: CommandPaletteItem) => void
  /** Text for when nothing matches; gets the query. */
  empty?: (query: string) => React.ReactNode
  autoFocus?: boolean
  /** Extra classes for the scrolling list, to change its height. */
  listClassName?: string
}

export type CommandPaletteProps = Omit<CommandPalettePanelProps, "autoFocus"> & {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** The dialog's name for screen readers. */
  title?: string
  /** Open and close with Cmd+K on a Mac and Ctrl+K elsewhere. On by default. */
  hotkey?: boolean
  /** A button that opens the palette, if you want one. */
  trigger?: React.ReactNode
}
```

## Keyboard and screen readers

Radix Dialog holds focus and closes on Escape. The list follows the WAI-ARIA combobox pattern: focus stays in the search box, Up, Down, Home and End move the active option (announced through aria-activedescendant), Enter runs it, and the number of results is announced as it changes.

## Done when

- The file exports `CommandPalette` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
