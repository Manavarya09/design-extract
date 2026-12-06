Build a React Native mobile app screen called `ProductDetail`: "Product detail".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A shop product page: a drawn lamp that takes the picked colour, name, price and rating, colour and size pickers, a short description, and a bottom bar with a quantity stepper and Add to bag.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn lamp.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ProductColour = {
  id: string
  name: string
  /** The theme colour that paints the swatch and the lamp's shade. */
  paint: Paint
}

export type ProductSize = {
  id: string
  label: string
  /** A second line under the label, such as a height. */
  note?: string
  /** Shown dimmed and cannot be picked. */
  soldOut?: boolean
}

export type ProductDetailProps = {
  brand?: string
  name?: string
  /** The price of one, as a number. The bar shows it times the quantity. */
  price?: number
  currency?: string
  rating?: number
  reviewCount?: number
  colours?: ProductColour[]
  sizes?: ProductSize[]
  description?: string
  /** The ids picked when the screen opens. Default to the first of each. */
  defaultColourId?: string
  defaultSizeId?: string
  defaultFavourite?: boolean
  /** Show the button as done for a moment after a press. */
  added?: boolean
  onAddToBag?: (order: { colourId: string; sizeId: string; quantity: number }) => void
  onFavouriteChange?: (favourite: boolean) => void
  onBack?: () => void
  onShare?: () => void
}
```

## Screen readers and touch

The colour and size pickers are radio groups whose options say their name and whether they are checked or sold out. The icon buttons are labelled, the favourite button says what it will do, the quantity and the added message are announced, and every control is at least 44 points.

## Done when

- The file exports `ProductDetail` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
