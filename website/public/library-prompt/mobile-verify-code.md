Build a React Native mobile app screen called `VerifyCode`: "Verify code".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-verify-code.json
```

It writes `components/mobile/verify-code.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Six boxes for a code sent by email or text, filled from the screen's own number keys, with a Verify button, a resend line that counts down, and a message when the code is wrong.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `VerifyCode`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type VerifyCodeProps = {
  title?: string
  /** Where the code went: an email address or a phone number. */
  destination?: string
  /** How many digits the code has. */
  length?: number
  /** Time left before a new code can be sent, such as "0:24". Leave out to show the resend link. */
  countdown?: string
  /** Shown under the boxes when the code was wrong. The next digit starts a new code. */
  error?: string
  /** Show the button as waiting, and stop the keys. */
  busy?: boolean
  /** Called with the digits so far, each time one is added or removed. */
  onChange?: (code: string) => void
  /** Called with the full code when Verify is pressed. */
  onSubmit?: (code: string) => void
  onResend?: () => void
  onBack?: () => void
}
```

Defaults, when a prop is left out:

- `VerifyCode`: `title = "Enter the code"`, `destination = "mara.lindqvist@example.com"`, `length = 6`, `busy = false`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<VerifyCode countdown={…} busy={busy} error={error} onChange={…} onResend={…} onSubmit={() => { setBusy(true) setTimeout(() => { setBusy(false) setError("That code does not match. Check the email and try again.") }, 8…>
```

## Screen readers and touch

The boxes are read as one item that says how many digits are in and what they are. Each key is a button 60 points tall, the delete key is named, and the wrong-code message is an alert. Verify is marked disabled until the code is complete and busy while it is checked.

## Done when

- The file exports `VerifyCode` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
