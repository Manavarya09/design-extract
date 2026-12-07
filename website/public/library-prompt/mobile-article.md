Build a React Native mobile app screen called `Article`: "Article".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A reading screen: a header with back, a text size control, bookmark and share, then the category, title, author row, a lead photograph (a drawn picture when none is given) and body paragraphs with one pull quote. The text size control moves the body between three sizes.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn picture.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ArticleProps = {
  category?: string
  title?: string
  author?: string
  /** Shown in the round mark beside the author. Made from the name when left out. */
  initials?: string
  date?: string
  readTime?: string
  /** The address of the lead photograph. With none, the drawn picture is shown. */
  image?: string
  /** What the photograph shows, for screen readers. The caption is used when left out. */
  imageLabel?: string
  /** Any other content for the lead picture's box, when there is no photograph. */
  picture?: React.ReactNode
  caption?: string
  paragraphs?: string[]
  /** A line from the piece, set large. Leave out for none. */
  quote?: string
  /** How many paragraphs come before the quote. */
  quoteAfter?: number
  /** The body size when the screen opens: 0 small, 1 medium, 2 large. */
  defaultTextStep?: 0 | 1 | 2
  defaultBookmarked?: boolean
  onBookmarkChange?: (bookmarked: boolean) => void
  onBack?: () => void
  onShare?: () => void
}
```

## Screen readers and touch

The title is a heading and the photograph has its own description for screen readers, or the caption when none is given. The text size buttons are labelled, are disabled at the smallest and largest step, and the new size is announced. The bookmark button says what it will do, and every control is at least 44 points.

## Done when

- The file exports `Article` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
