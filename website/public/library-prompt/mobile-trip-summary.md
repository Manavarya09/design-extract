Build a React Native mobile app screen called `TripSummary`: "Trip summary".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-trip-summary.json
```

It writes `components/mobile/trip-summary.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A ride receipt: a drawn route map with start and end markers, the date, distance and duration, the fare lines with a total, the driver with a five-star rating, and a tip chooser with three amounts and Other.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons and the drawing parts in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `TripSummary`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TripSummaryFare = { label: string; amount: number }

export type TripSummaryProps = {
  title?: string
  /** When the ride happened, as it should read. */
  date?: string
  pickup?: { place: string; time: string }
  dropoff?: { place: string; time: string }
  distance?: string
  duration?: string
  /** The lines that add up to the fare. A discount is a negative amount. */
  fare?: TripSummaryFare[]
  /** Written before every amount. */
  currency?: string
  /** Where the fare was charged. */
  paidWith?: string
  driver?: { name: string; initials: string; car: string; plate: string }
  /** The stars filled to begin with, 0 to 5. */
  initialRating?: number
  /** The three tips offered as chips. */
  tips?: number[]
  onBack?: () => void
  onHelp?: () => void
  onRate?: (stars: number) => void
  /** Called with the rating and the tip when the bottom button is pressed. */
  onDone?: (result: { rating: number; tip: number }) => void
}
```

Defaults, when a prop is left out:

- `TripSummary`: `title = "Your trip"`, `date = "Saturday 5 December, 6:42 pm"`, `pickup = { place: "14 Alder Street", time: "6:42 pm" }`, `dropoff = { place: "Quay Road Station", time: "7:00 pm" }`, `distance = "7.4 km"`, `duration = "18 min"`, `fare = FARE`, `currency = "$"`, `paidWith = "Card ending 4821"`, `driver = { name: "Dario Vance", initials: "DV", car: "Grey Solen E4", plate: "KLB 2041" }`, `initialRating = 0`, `tips = [1, 2, 4]`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TripSummary initialRating={rating} onRate={setRating} />
```

## Screen readers and touch

The map has a name that gives both ends of the route. The stars and the tip chips are radio groups that report the checked one, each at least 44 points, and the rating word and the total are announced when they change. The custom tip field is labelled.

## Done when

- The file exports `TripSummary` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
