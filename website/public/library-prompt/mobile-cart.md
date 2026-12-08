Build a React Native mobile app screen called `Cart`: "Cart".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-cart.json
```

It writes `components/mobile/cart.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A shopping bag: items with drawn product art, a quantity stepper and a remove button, a promo code field, a summary of subtotal, delivery and total, and a check out button that stays at the bottom. Shows an empty state when the last item is removed.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons and drawings in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `Cart`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CartArt = "mug" | "lamp" | "plant" | "candle"

export type CartItem = {
  id: string
  name: string
  /** The chosen size, colour or finish, on one line. */
  option: string
  /** The price of one, as a number: 28.5. */
  price: number
  quantity: number
  /** Which drawing stands in for the product photo. */
  art: CartArt
}

export type CartProps = {
  title?: string
  /** What is in the bag. The screen does not keep this itself: change it in the callbacks. */
  items?: CartItem[]
  /** Written before every amount. */
  currency?: string
  /** The delivery charge. 0 shows as "Free". */
  delivery?: number
  /** The one code the field accepts, and the share of the subtotal it takes off. */
  promo?: { code: string; percentOff: number }
  /** A line under the promo field, such as a code to try. */
  promoHint?: string
  /** The most of one item a person can order. */
  maxQuantity?: number
  onQuantityChange?: (id: string, quantity: number) => void
  onRemove?: (id: string) => void
  /** Called with the amount to pay. */
  onCheckout?: (amount: number) => void
  onBack?: () => void
  /** The button on the empty state. */
  onBrowse?: () => void
}
```

Defaults, when a prop is left out:

- `Cart`: `title = "Your bag"`, `items = DEFAULT_ITEMS`, `currency = "$"`, `delivery = 6`, `promo = { code: "FIELD10", percentOff: 10 }`, `maxQuantity = 9`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Cart items={items} promoHint="Try FIELD10 for 10% off." onBack={…} onQuantityChange={…} onRemove={…} onBrowse={…} />
```

## Screen readers and touch

The stepper and remove buttons name the item they change, and the stepper buttons report when they are disabled. The quantity, the total and the promo code's result are announced when they change. The check out button reads out the amount, and every control is at least 44 points on a side.

## Done when

- The file exports `Cart` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
