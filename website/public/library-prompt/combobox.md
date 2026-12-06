Build a React UI component called `Combobox`: "Combobox".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A text input that filters a list as you type and lets you pick one option. Options can carry a description and a leading mark, the matching letters are emphasised, and there is an empty state for no matches.

## How it works

A text input that filters a list of options as you type. It follows the WAI-ARIA Authoring Practices "combobox with listbox popup" pattern (list autocomplete, manual selection): focus stays in the input and the active option is pointed to with aria-activedescendant. The list is also exported as plain markup (ComboboxList, ComboboxOption) so it can be drawn open.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ComboboxItem = {
  value: string
  label: string
  /** A second, quieter line under the label. */
  description?: string
  /** Shown before the label: initials, an icon, a flag. */
  leading?: React.ReactNode
  /** Extra words that should match but are not shown. */
  keywords?: string
  disabled?: boolean
}

export type ComboboxListProps = React.ComponentProps<"div"> & {
  /** What to show when there are no options. */
  empty?: React.ReactNode
}

export type ComboboxOptionProps = Omit<React.ComponentProps<"div">, "children"> & {
  item: ComboboxItem
  /** The row the arrow keys are on. */
  active?: boolean
  selected?: boolean
  /** Typed text; the part of the label that matches is emphasised. */
  query?: string
}

export type ComboboxProps = {
  items: ComboboxItem[]
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
  placeholder?: string
  /** Shown when nothing matches; a function gets the typed text. */
  empty?: React.ReactNode | ((query: string) => React.ReactNode)
  /** Replaces the built-in match on label, description and keywords. */
  filter?: (item: ComboboxItem, query: string) => boolean
  /** Before the input, e.g. a search icon. */
  leading?: React.ReactNode
  id?: string
  name?: string
  disabled?: boolean
  "aria-label"?: string
  "aria-labelledby"?: string
  "aria-describedby"?: string
  "aria-invalid"?: boolean
  className?: string
  listClassName?: string
}
```

## Keyboard and screen readers

Follows the WAI-ARIA combobox pattern with a listbox popup: focus stays in the input while Up and Down move the active option (aria-activedescendant), Enter chooses it, Escape closes the list and then clears the input, and Home and End jump to the first and last option. The number of matches is announced.

## Done when

- The file exports `Combobox` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
