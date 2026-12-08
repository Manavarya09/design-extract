Build a React Native mobile app screen called `RideMap`: "Ride map".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-ride-map.json
```

It writes `components/mobile/ride-map.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A ride on its way: a drawn city map fills the top with streets, a river, a park, the route, the car seen from above and the pickup pin, under a pickup address bar; a card below sets the minutes left very large, shows the trip from accepted to drop-off as a line, the driver's initials, rating, car and plate, and call, message and share buttons.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the drawn map and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `RideMap`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RideDriver = {
  name: string
  rating: number
  /** Colour, make and model: "Grey Toyota Prius". */
  car: string
  plate: string
  /** How many trips they have driven, shown beside the rating. */
  trips?: number
}

export type RideStop = {
  label: string
  /** The time, planned or done: "9:42 pm". */
  time: string
}

export type RideMapProps = {
  driver?: RideDriver
  /** Minutes until the car reaches you. */
  minutes?: number
  /** Where you are picked up, shown at the top of the map. */
  pickup?: string
  /** How far the car is, in words: "1.2 km away". */
  distance?: string
  /** How far along its way to you the car is, 0 to 1. */
  progress?: number
  /** Accepted, pickup and drop-off, in that order. */
  stops?: [RideStop, RideStop, RideStop]
  /** True once the trip is shared with someone. */
  shared?: boolean
  onBack?: () => void
  onSafety?: () => void
  onCall?: () => void
  onMessage?: () => void
  onShare?: () => void
}
```

Defaults, when a prop is left out:

- `RideMap`: `driver = DRIVER`, `minutes = 4`, `pickup = "48 Harlow Street"`, `distance = "1.2 km away"`, `progress = 0.32`, `stops = STOPS`, `shared = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<RideMap progress={progress} minutes={minutes} distance={…} shared={shared} onShare={…} />
```

## Screen readers and touch

The map is one image whose label says where the car is and where you meet it. The minutes left are the screen's heading. The trip line is a progress bar that says in words how far along it is. Call and message name the driver, and share says whether the trip is already shared. Every control is at least 44 points.

## Done when

- The file exports `RideMap` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
