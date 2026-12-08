Build a React Native mobile app screen called `HotelBooking`: "Hotel booking".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-hotel-booking.json
```

It writes `components/mobile/hotel-booking.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A hotel page that books a stay: a large photograph with a panel over its foot holding the name, area and a rating block, check-in and check-out cards, a week row where the stay is drawn as a band from one date to the other with the price of each night under it, a guests stepper, rooms as selectable cards with perks and a price per night, and a foot that keeps the total and Reserve in view.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn stand-in photograph.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `HotelBooking`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HotelDay = {
  id: string
  /** Short weekday, such as "Thu". */
  weekday: string
  /** Day of the month. */
  date: number
  /** The lowest price that night, shown under the date. */
  price?: number
  /** Sold out: shown struck through and cannot be picked. */
  full?: boolean
}

export type HotelRoom = {
  id: string
  name: string
  /** Bed and size, such as "King bed · 32 m²". */
  detail: string
  perks?: string[]
  /** Price for one night. */
  price: number
  /** Up to how many guests the room sleeps. */
  sleeps: number
  /** A short line under the price, such as "2 left at this price". */
  note?: string
}

export type HotelBookingProps = {
  name?: string
  area?: string
  rating?: number
  reviewCount?: number
  /** A word for the rating, such as "Superb". */
  ratingWord?: string
  /** The address of the photograph. With none, a drawn stand-in is shown. */
  image?: string
  /** What the photograph shows, for screen readers. */
  imageLabel?: string
  /** How many photographs there are, shown as a count over the picture. */
  photoCount?: number
  /** The month the week row is in, such as "March 2027". */
  month?: string
  days?: HotelDay[]
  defaultCheckIn?: string
  defaultCheckOut?: string
  checkInTime?: string
  checkOutTime?: string
  onDatesChange?: (checkIn: string, checkOut: string | null) => void
  defaultGuests?: number
  maxGuests?: number
  onGuestsChange?: (guests: number) => void
  rooms?: HotelRoom[]
  defaultRoom?: string
  onRoomChange?: (id: string) => void
  /** Put before every price. */
  currency?: string
  /** Taxes and fees for the whole stay, added to the total. */
  fees?: number
  /** Show the reservation as made. */
  reserved?: boolean
  onReserve?: (booking: { checkIn: string; checkOut: string; guests: number; room: string; total: number }) => void
  defaultSaved?: boolean
  onSavedChange?: (saved: boolean) => void
  onBack?: () => void
  onShare?: () => void
  onPhotos?: () => void
  onReviews?: () => void
}
```

Defaults, when a prop is left out:

- `HotelBooking`: `name = "Casa Alba"`, `area = "Old harbour, Cassis"`, `rating = 4.8`, `reviewCount = 612`, `ratingWord = "Superb"`, `imageLabel = "The hotel above the harbour"`, `photoCount = 24`, `month = "March 2027"`, `days = DAYS`, `defaultCheckIn = "thu-12"`, `defaultCheckOut = "sun-15"`, `checkInTime = "from 15:00"`, `checkOutTime = "by 11:00"`, `defaultGuests = 2`, `maxGuests = 4`, `rooms = ROOMS`, `defaultRoom = "terrace"`, `currency = "€"`, `fees = 46`, `reserved = false`, `defaultSaved = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HotelBooking image={…} imageLabel={…} reserved={reserved} onReserve={…} onDatesChange={…} onGuestsChange={…} onRoomChange={…} />
```

## Screen readers and touch

The hotel name and section titles are headings. Each date is a button that reads its weekday, price, and whether it is check in, check out or inside the stay; sold-out nights are disabled and marked in words as well as struck through. The guest buttons say what they do and report when they are disabled. Rooms are a radio group that reports the chosen one, and a room too small for the party is disabled. The photograph is described, the back, share and save buttons are labelled, and every control is at least 44 points.

## Done when

- The file exports `HotelBooking` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
