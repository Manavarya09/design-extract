Build a React Native mobile app screen called `Checkout`: "Checkout".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A one-screen checkout: the delivery address with a change link, delivery speeds and saved cards to pick from, an order summary that follows the chosen speed, and a pay button with the total that stays at the bottom and shows a waiting state.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons and drawings in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CheckoutAddress = {
  name: string
  /** The street, then the town and postcode: one string per line. */
  lines: string[]
}

export type CheckoutSpeed = {
  id: string
  label: string
  /** When it arrives, in words. */
  detail: string
  /** The charge as a number. 0 shows as "Free". */
  price: number
}

export type CheckoutMethod = {
  id: string
  /** The card's name, such as "Northbank Debit". */
  label: string
  lastFour: string
  /** The expiry date as printed on the card: "08/29". */
  expires: string
  /** Which of the two card drawings to use. */
  look?: "bright" | "dark"
}

export type CheckoutProps = {
  title?: string
  address?: CheckoutAddress
  speeds?: CheckoutSpeed[]
  methods?: CheckoutMethod[]
  /** The speed and card picked when the screen opens. Each falls back to the first. */
  defaultSpeedId?: string
  defaultMethodId?: string
  /** How many things are in the order, for the summary line. */
  itemCount?: number
  /** The price of the items before delivery. */
  subtotal?: number
  /** Written before every amount. */
  currency?: string
  /** Show the pay button as waiting, and stop a second press. */
  busy?: boolean
  /** Called with the choices and the amount to charge. */
  onPay?: (order: { speedId: string; methodId: string; amount: number }) => void
  onChangeAddress?: () => void
  /** Show an "Add a card" row under the cards. Leave out to hide it. */
  onAddCard?: () => void
  onBack?: () => void
}
```

## Screen readers and touch

Delivery speeds and cards are radio groups, and each row reports whether it is checked. A card row reads out its name, last four digits and expiry date. The total is announced when the speed changes it, the pay button reports busy and disabled while it waits, section titles are headings, and every control is at least 44 points tall.

## Done when

- The file exports `Checkout` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
