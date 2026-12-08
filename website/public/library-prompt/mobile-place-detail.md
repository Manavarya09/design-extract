Build a React Native mobile app screen called `PlaceDetail`: "Place detail".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-place-detail.json
```

It writes `components/mobile/place-detail.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A page for a cafe: a drawn map tile with a pin, the name, rating and open-now line, a row of Directions, Call, Save and Share, a strip of photographs that scrolls sideways, the address, opening hours that expand, and two reviews.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn map.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `PlaceDetail`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PlaceHours = { day: string; hours: string }

export type PlaceReview = {
  name: string
  /** Shown in the round mark. Made from the name when left out. */
  initials?: string
  /** Whole stars, 1 to 5. */
  rating: number
  date: string
  text: string
}

export type PlacePhoto = {
  /** The address of the photograph. */
  image: string
  /** What it shows, for screen readers. */
  label: string
}

export type PlaceDetailProps = {
  name?: string
  /** Photographs of the place, shown as a strip that scrolls sideways. Left out, there is no strip. */
  photos?: PlacePhoto[]
  onOpenPhoto?: (index: number) => void
  /** What kind of place it is, and how far away. */
  kind?: string
  address?: string
  rating?: number
  reviewCount?: number
  open?: boolean
  /** What comes after "Open now" or "Closed", such as when that changes. */
  openLine?: string
  hours?: PlaceHours[]
  /** The day in `hours` to mark as today. */
  today?: string
  reviews?: PlaceReview[]
  defaultSaved?: boolean
  defaultHoursOpen?: boolean
  onSavedChange?: (saved: boolean) => void
  onDirections?: () => void
  onCall?: () => void
  onShare?: () => void
  onBack?: () => void
  onSeeAllReviews?: () => void
}
```

Defaults, when a prop is left out:

- `PlaceDetail`: `name = "Fernhill Coffee"`, `kind = "Cafe · 6 min walk"`, `address = "14 Quarry Lane, Eastbank"`, `rating = 4.6`, `reviewCount = 328`, `open = true`, `openLine = "Closes at 8 pm"`, `hours = HOURS`, `today = "Thursday"`, `reviews = REVIEWS`, `photos = []`, `defaultSaved = false`, `defaultHoursOpen = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PlaceDetail photos={PHOTOS} />
```

## Screen readers and touch

The name and the Reviews title are headings. The opening hours row reports whether it is expanded, the Save button says what it will do, and each review's stars are read as a count out of five. Each photograph is a button that reads out its place in the strip and what it shows. The map is decoration and is hidden from screen readers. Every control is at least 44 points.

## Done when

- The file exports `PlaceDetail` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
