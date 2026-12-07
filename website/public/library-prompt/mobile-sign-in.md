Build a React Native mobile app screen called `SignIn`: "Sign in".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Email and password with show and hide, checks on both fields, a waiting state, a place for the server's message, and an optional Face ID button.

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
export type SignInProps = {
  /** The app's name, read out with the mark. */
  appName?: string
  title?: string
  lede?: string
  /** Called with what was typed once both fields pass the checks below. */
  onSubmit?: (values: { email: string; password: string }) => void
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** A message from the server, such as a wrong password. */
  error?: string
  /** Offer Face ID under the form. Leave out to hide the button. */
  onFaceId?: () => void
  onForgot?: () => void
  onCreateAccount?: () => void
}
```

## Screen readers and touch

Both fields are labelled for screen readers. A field's problem is announced when it appears, and the server's message is an alert. The show password button says what it will do, and every control is at least 44 points tall.

## Done when

- The file exports `SignIn` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
