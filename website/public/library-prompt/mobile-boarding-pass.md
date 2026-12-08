Build a React Native mobile app screen called `BoardingPass`: "Boarding pass".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-boarding-pass.json
```

It writes `components/mobile/boarding-pass.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A boarding pass at the front of a stack of trips: the airport codes set large either side of a dashed route with a plane, a perforated tear line with cut-out notches, the seat picked out beside the passenger, date, gate, boarding time and group, a drawn bar code with the booking reference, and the next two trips peeking out behind, which can be pressed to bring them forward.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the route, the plane, the bar code and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `BoardingPass`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BoardingPassAirport = {
  /** The three-letter code, such as "LIS". */
  code: string
  city: string
  /** Local time there. */
  time: string
}

export type BoardingPassTrip = {
  id: string
  airline: string
  flight: string
  cabin: string
  origin: BoardingPassAirport
  destination: BoardingPassAirport
  /** The words under the plane, such as "3h 40m". */
  duration: string
  /** Short, for the cards stacked behind: "Fri 18 Dec". */
  date: string
  passenger: string
  gate: string
  seat: string
  boardingTime: string
  boardingGroup: string
  /** The booking reference. The drawn bar code is made from it, the same way every time. */
  reference: string
}

export type BoardingPassProps = {
  title?: string
  /** The open trip is drawn as the pass; up to two more are stacked behind it. */
  trips?: BoardingPassTrip[]
  trip?: string
  onTripChange?: (id: string) => void
  /** A line about what happens next, such as "Boarding starts in 1h 20m". */
  status?: string
  /** The steps before the flight, in order. Those before `step` are drawn as done. */
  steps?: string[]
  step?: number
  /** Show the open pass as already in the wallet. */
  inWallet?: boolean
  onAddToWallet?: () => void
  onBack?: () => void
  onShare?: () => void
}
```

Defaults, when a prop is left out:

- `BoardingPass`: `title = "Boarding pass"`, `trips = TRIPS`, `status = "Boarding starts in 1h 20m"`, `steps = ["Check in", "Bag drop", "Security", "Gate"]`, `step = 2`, `inWallet = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BoardingPass trip={trip} onTripChange={setTrip} inWallet={…} onAddToWallet={…} onBack={…} />
```

## Screen readers and touch

The route is an image named with the flight time, and the bar code is an image named with the booking reference. Each trip behind the pass is a button named with its date and cities. The tear line is hidden from screen readers. The wallet button reports when the pass is already added. Every control is at least 44 points.

## Done when

- The file exports `BoardingPass` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
