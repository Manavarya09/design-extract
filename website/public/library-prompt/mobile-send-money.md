Build a React Native mobile app screen called `SendMoney`: "Send money".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-send-money.json
```

It writes `components/mobile/send-money.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Pick a person from a row of initials avatars, type an amount on the screen's own number keypad, add a note and send. The balance line warns when the amount is more than the balance, and the Send button is off at zero.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons and drawings in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `SendMoney`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SendMoneyRecipient = {
  id: string
  /** The full name. The avatar shows its initials, and the row its first word. */
  name: string
}

export type SendMoneyProps = {
  title?: string
  recipients?: SendMoneyRecipient[]
  /** Who is picked when the screen opens. Falls back to the first. */
  defaultRecipientId?: string
  /** What the person has to send, as a number. A larger amount shows a warning and cannot be sent. */
  balance?: number
  /** Written before every amount. */
  currency?: string
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** Called with the amount as a number, once it is above zero and within the balance. */
  onSend?: (payment: { recipientId: string; amount: number; note: string }) => void
  onClose?: () => void
}
```

Defaults, when a prop is left out:

- `SendMoney`: `title = "Send money"`, `recipients = DEFAULT_RECIPIENTS`, `balance = 1240.5`, `currency = "$"`, `busy = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SendMoney balance={balance} busy={busy} defaultRecipientId="tomas" onClose={…} onSend={({ amount }) => { setBusy(true) setTimeout(() => { setBusy(false) setBalance((now) => Math.round((now - amount) * 100) / 100) }, …>
```

## Screen readers and touch

The avatars are a radio group; each reads out the full name and whether it is checked. The amount is announced as it changes and the over-balance warning is an alert. The delete and decimal point keys are named, the Send button reports busy and disabled, the note field is labelled, and every key and control is at least 44 points on a side.

## Done when

- The file exports `SendMoney` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
