Build a React Native mobile app screen called `WalletCards`: "Wallet cards".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-wallet-cards.json
```

It writes `components/mobile/wallet-cards.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A wallet of payment cards filed in a stack: the cards behind show their top edge and come forward when pressed, the front card is drawn at real card proportions with its chip, contactless mark and a frozen badge, then the month's spending against the limit, freeze, details and limits tiles, and the card's recent payments.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `WalletCards`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WalletPayment = { id: string; merchant: string; when: string; amount: number }

export type WalletCard = {
  id: string
  /** What the owner calls it: "Everyday", "Travel". */
  label: string
  /** "Debit", "Credit" or "Virtual". */
  kind: string
  last4: string
  holder: string
  expires: string
  /** Which theme colour the card is drawn in. */
  tone: "primary" | "secondary" | "accent" | "foreground"
  spent: number
  limit: number
  payments: WalletPayment[]
}

export type WalletCardsProps = {
  title?: string
  cards?: WalletCard[]
  /** Written before every amount. */
  currency?: string
  /** The card at the front to begin with. Defaults to the first. */
  initialCardId?: string
  /** Ids of the cards that are frozen to begin with. */
  initialFrozen?: string[]
  onCardChange?: (id: string) => void
  /** Called with the card and whether it is now frozen. */
  onFreezeChange?: (id: string, frozen: boolean) => void
  onAddCard?: () => void
  onPaymentPress?: (id: string) => void
}
```

Defaults, when a prop is left out:

- `WalletCards`: `title = "Wallet"`, `cards = CARDS`, `currency = "$"`, `initialFrozen = []`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WalletCards initialFrozen={…} />
```

## Screen readers and touch

The front card is one image whose label reads its name, type, last digits, holder, expiry and whether it is frozen. Each card behind is a button named with its name and last digits. The spending bar is a progress bar that reads the share of the limit. Freeze is a switch that reports its state and changes its words as well as its colour. Each payment reads who, when and how much. Every control is at least 44 points.

## Done when

- The file exports `WalletCards` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
