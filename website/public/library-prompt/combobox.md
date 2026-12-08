Build a React UI component called `Combobox`: "Combobox".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/combobox.json
```

It writes `components/designlang/combobox.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A text input that filters a list as you type and lets you pick one option. Options can carry a description and a leading mark, the matching letters are emphasised, and there is an empty state for no matches.

## How it works

It follows the WAI-ARIA Authoring Practices "combobox with listbox popup" pattern (list autocomplete, manual selection): focus stays in the input and the active option is pointed to with aria-activedescendant. The list is also exported as plain markup (ComboboxList, ComboboxOption) so it can be drawn open.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `ComboboxList`, `ComboboxOption`, `Combobox`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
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

Defaults, when a prop is left out:

- `ComboboxOption`: `active = false`, `selected = false`
- `Combobox`: `defaultValue = null`, `placeholder = "Search"`, `empty = "No matches."`, `filter = defaultFilter`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ComboboxList className="mt-1.5">
<ComboboxList className="mt-1.5" empty={…} />
<ComboboxOption item={…} query="ama" selected />
<ComboboxOption item={…} query="ama" active />
<ComboboxOption item={…} query="ama" />
<Combobox id="demo-patient" aria-describedby="demo-patient-hint" items={patients} value={value} onValueChange={setValue} leading={Search} placeholder="Start typing a name" filter={…} empty={…} />
```

## Keyboard and screen readers

Follows the WAI-ARIA combobox pattern with a listbox popup: focus stays in the input while Up and Down move the active option (aria-activedescendant), Enter chooses it, Escape closes the list and then clears the input, and Home and End jump to the first and last option. The number of matches is announced.

## Done when

- The file exports `ComboboxList`, `ComboboxOption`, `Combobox` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
