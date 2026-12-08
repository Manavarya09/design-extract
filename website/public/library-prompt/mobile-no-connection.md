Build a React Native mobile app screen called `NoConnection`: "No connection".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-no-connection.json
```

It writes `components/mobile/no-connection.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An offline screen: a drawn wifi sign with a line through it, what happened and what still works, a Try again button with a waiting state, and two things saved on the phone that can still be opened.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons and the drawing parts in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `NoConnection`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type NoConnectionItem = {
  id: string
  title: string
  /** A second line, such as when it was saved. */
  detail: string
  icon?: IconName
}

export type NoConnectionProps = {
  heading?: string
  /** What happened and what still works. */
  body?: string
  retryLabel?: string
  /** The button's words while a check is running. */
  busyLabel?: string
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  onRetry?: () => void
  /** A short line under the button, such as the result of the last check. */
  status?: string
  savedHeading?: string
  /** Things kept on the phone that open without a connection. */
  saved?: NoConnectionItem[]
  onOpen?: (id: string) => void
}
```

Defaults, when a prop is left out:

- `NoConnection`: `heading = "You are offline"`, `retryLabel = "Try again"`, `busyLabel = "Checking the connection"`, `busy = false`, `savedHeading = "Saved on this phone"`, `saved = SAVED`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<NoConnection busy={busy} status={status} onRetry={() => { setBusy(true) setStatus(undefined) setTimeout(() => { setBusy(false) setTries(tries + 1) setStatus(tries === 0 ? "Still offline. Checked just now." : `Still o…>
```

## Screen readers and touch

The picture has a name, the headings are headings, and the result of a check is announced when it appears. The button reports that it is busy and cannot be pressed twice, and each saved row is one button with a hint that it opens offline.

## Done when

- The file exports `NoConnection` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
