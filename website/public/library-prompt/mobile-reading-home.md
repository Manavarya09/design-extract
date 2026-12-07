Build a React Native mobile app screen called `ReadingHome`: "Reading home".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A reading app's home: the current book as a drawn cover tilted over a second one, with the share read set large, a progress bar, the time left and a Continue button; the year's goal as a row of book spines that fill as books are finished; minutes read each day this week; and a shelf of drawn covers to start next.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the drawn covers and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Book = {
  id: string
  title: string
  author: string
  /** Which colours the drawn cover takes. */
  tone: "primary" | "strong" | "plain"
  /** Which pattern is drawn on the cover. */
  motif: 0 | 1 | 2 | 3
}

export type ReadingTab = { id: string; label: string; icon: IconName }

export type ReadingHomeProps = {
  initials?: string
  current?: Book
  /** How far through the current book, 0 to 1. */
  progress?: number
  /** A line under the author: "Chapter 9 of 14". */
  place?: string
  /** Minutes left at your pace. */
  minutesLeft?: number
  onContinue?: () => void
  /** The year's goal, in books, and how many are done. */
  goal?: number
  done?: number
  /** Minutes read each day this week, Monday first. Today is the last given. */
  week?: number[]
  shelf?: Book[]
  onOpenBook?: (id: string) => void
  onProfile?: () => void
  tabs?: ReadingTab[]
  tab?: string
  onTabChange?: (id: string) => void
}
```

## Screen readers and touch

The covers are drawn and hidden from screen readers where the title is written beside them; each book on the shelf is a button that reads its title and author. The progress bar reads the chapter and the share read. The goal and the week are images whose labels give their numbers. Every control is at least 44 points.

## Done when

- The file exports `ReadingHome` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
