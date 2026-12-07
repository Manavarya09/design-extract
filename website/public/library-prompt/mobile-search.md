Build a React Native mobile app screen called `Search`: "Search".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A search field with a clear button, category chips, recent searches that can be removed, and a list of books that narrows as you type. When nothing matches it says so and offers to clear the search.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SearchItem = {
  id: string
  title: string
  author: string
  /** Matched against the chips, and searched along with the title and author. */
  category: string
  /** A short extra fact, such as "312 pages". */
  detail?: string
  /** Out of five, shown beside a star. */
  rating?: string
  /** Which theme colour the drawn cover uses. */
  cover?: "primary" | "secondary" | "accent"
}

export type SearchProps = {
  title?: string
  placeholder?: string
  /** Everything that can be found. The screen filters it as the person types. */
  items?: SearchItem[]
  /** The chips after "All". Left out, they are the categories found in items. */
  categories?: string[]
  /** Earlier searches, newest first. Shown while the field is empty. */
  recent?: string[]
  /** The heading over the list while the field is empty. */
  browseHeading?: string
  onRemoveRecent?: (term: string) => void
  onClearRecent?: () => void
  /** Called when a search is sent from the keyboard, with the trimmed text. */
  onSearch?: (term: string) => void
  onOpenItem?: (id: string) => void
}
```

## Screen readers and touch

The field is labelled, and the clear and remove buttons say what they act on. Chips report which one is selected. The result count and the nothing found message are announced when they change, and every control is at least 44 points.

## Done when

- The file exports `Search` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
