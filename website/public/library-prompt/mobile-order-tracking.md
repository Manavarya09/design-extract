Build a React Native mobile app screen called `OrderTracking`: "Order tracking".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A delivery in progress: a drawn map with the route and the courier, an arrival card, a four-step timeline, an order summary that opens, and the courier with call and message buttons fixed at the bottom.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the map and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OrderTrackingStep = {
  title: string
  /** A line under the title, such as who has the order. */
  detail?: string
  /** When it happened, or when it is expected. */
  time?: string
}

export type OrderTrackingLine = { name: string; quantity: number; price: string }

export type OrderTrackingProps = {
  orderNumber?: string
  /** Where the order comes from. */
  shop?: string
  /** The large words on the arrival card, such as "12 min". */
  eta?: string
  etaLabel?: string
  /** The clock time under the estimate. */
  etaTime?: string
  /** How far the courier is, shown on the map. */
  distance?: string
  /** How far along the drawn route the courier is, from 0 to 1. */
  progress?: number
  steps?: OrderTrackingStep[]
  /** The step in progress, counted from 0. Steps before it are done. */
  currentStep?: number
  courierName?: string
  courierDetail?: string
  lines?: OrderTrackingLine[]
  total?: string
  /** A short message above the courier, such as "Message sent". */
  notice?: string
  onBack?: () => void
  onRefresh?: () => void
  onCall?: () => void
  onMessage?: () => void
}
```

## Screen readers and touch

The map is one image with a label that says how far the courier is. Each timeline step reads as its title, whether it is done, in progress or not yet, and its time. The arrival time and the notice are announced when they change, the summary button reports open or closed, and the icon buttons are named and at least 44 points.

## Done when

- The file exports `OrderTracking` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
