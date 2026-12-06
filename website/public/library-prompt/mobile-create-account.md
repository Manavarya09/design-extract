Build a React Native mobile app screen called `CreateAccount`: "Create account".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Name, email and password fields with a four-bar strength meter and a checklist that ticks as you type, a terms checkbox, and a Create account button that stays off until everything passes.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CreateAccountValues = { name: string; email: string; password: string }

export type CreateAccountProps = {
  /** The app's name, used in the lede and the sign in line. */
  appName?: string
  title?: string
  lede?: string
  /** What the fields hold at first. */
  initialValues?: Partial<CreateAccountValues>
  /** Called once every field passes and the terms box is ticked. */
  onSubmit?: (values: CreateAccountValues) => void
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** A message from the server, such as an email that is already in use. */
  error?: string
  onBack?: () => void
  onTerms?: () => void
  onPrivacy?: () => void
  onSignIn?: () => void
}
```

## Screen readers and touch

Each field is labelled for screen readers. The meter is a progress bar that reads its word, such as Fair, and each checklist line says Done or Still needed, announced as it changes. The terms box is a 44 point checkbox with its checked state, the button is marked disabled or busy, and the server's message is an alert.

## Done when

- The file exports `CreateAccount` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
