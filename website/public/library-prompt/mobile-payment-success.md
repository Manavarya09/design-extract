Build a React Native mobile app screen called `PaymentSuccess`: "Payment success".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A payment confirmation: a drawn check mark badge, the amount and who it went to, a receipt card with labelled rows, a dashed tear line and a breakdown that opens, and Share receipt and Done buttons.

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
export type PaymentSuccessRow = { label: string; value: string }

export type PaymentSuccessProps = {
  title?: string
  /** The amount as it should read, with its currency: "$84.20". */
  amount?: string
  /** Who the money went to. */
  recipient?: string
  /** The receipt's labelled rows, above the dashed line. */
  rows?: PaymentSuccessRow[]
  /** What the amount is made of. Shown when "Show breakdown" is pressed; leave empty to hide that row. */
  breakdown?: PaymentSuccessRow[]
  /** A short message above the buttons, such as "Receipt copied". */
  notice?: string
  onShare?: () => void
  onDone?: () => void
}
```

## Screen readers and touch

The badge is named as a check mark image and the title is a heading. The breakdown button reports whether it is open, the notice above the buttons is announced when it appears, and every control is at least 44 points tall.

## Done when

- The file exports `PaymentSuccess` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
