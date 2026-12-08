Build a React Native mobile app screen called `TripItinerary`: "Trip itinerary".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-trip-itinerary.json
```

It writes `components/mobile/trip-itinerary.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A trip planned day by day: a photograph across the top with a card laid over it holding the trip name, dates, counts of days and plans and the travellers as initials, day tabs that scroll sideways, a timeline of the day's plans each with its time, an icon on the line, title, place, a detail and a booking chip, and a drawn street map with the day's stops numbered along a dotted route.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the drawn route map and the icons in ./lib/icons. The header shows a photograph when it is given one, and a drawing when not.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `TripItinerary`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TripItem = {
  id: string
  /** "09:40". */
  time: string
  icon: IconName
  title: string
  place: string
  /** A short line under the place: "Terminal 1, 2h 35m". */
  detail?: string
  /** "Confirmed", "Ref TP4K9Q", "Pay at the door". */
  status?: string
  /** Confirmed items get a filled chip. */
  confirmed?: boolean
  /** Where it sits on the route map, from 0 to 1 across and down. */
  at?: [number, number]
}

export type TripDay = {
  id: string
  /** "Day 1". */
  label: string
  /** "Thu 17". */
  short: string
  /** "Thursday 17 December". */
  date: string
  /** A few words for the day: "Arrival and Alfama". */
  theme?: string
  /** "6.4 km, mostly on foot". */
  distance?: string
  items: TripItem[]
}

export type TripItineraryProps = {
  name?: string
  /** "Portugal, 4 days". */
  kicker?: string
  dates?: string
  /** Initials of the people going. */
  travellers?: string[]
  /** The address of the header photograph. */
  image?: string
  imageLabel?: string
  days?: TripDay[]
  day?: string
  onDayChange?: (id: string) => void
  onBack?: () => void
  onShare?: () => void
  onOpenItem?: (id: string) => void
  onOpenMap?: () => void
}
```

Defaults, when a prop is left out:

- `TripItinerary`: `name = "Lisbon long weekend"`, `kicker = "Portugal, 4 days"`, `dates = "Thu 17 to Sun 20 December"`, `travellers = ["NK", "JR"]`, `days = DAYS`, `day = "d1"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TripItinerary name="Lisbon long weekend" kicker="Portugal, 4 days" dates="Thu 17 to Sun 20 December" travellers={…} image={…} imageLabel={…} days={DAYS} day={day} onDayChange={setDay} />
```

## Screen readers and touch

The photograph has a description, and with none the screen draws a stand-in. The days are a tab list with the open day marked as selected. Each plan is a button that reads its time, title, place and booking state. The map is a button that reads how many stops it has and the distance. Every control is at least 44 points.

## Done when

- The file exports `TripItinerary` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
