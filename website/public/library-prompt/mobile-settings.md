Build a React Native mobile app screen called `Settings`: "Settings".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

An account row with initials, then groups for notifications, appearance, privacy and about. Rows open a screen and show the current value, or carry a switch, and Sign out sits in its own card at the end.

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
export type SettingsGroup = { title: string; rows: SettingsRow[] }

export type SettingsProps = {
  title?: string
  /** The person signed in, shown in the first row. */
  account?: { name: string; email: string }
  groups?: SettingsGroup[]
  /** Shown small under the last row, such as the version. */
  footnote?: string
  onAccount?: () => void
  /** Called with a link row's id when it is pressed. */
  onOpen?: (id: string) => void
  /** Called with a switch row's id and the value it should take. */
  onToggle?: (id: string, on: boolean) => void
  onSignOut?: () => void
}
```

## Screen readers and touch

The title and each group name are headings. A switch row is one control with the switch role that reports on or off and reads its label and hint together; a link row reads its label with its current value. Rows are 60 points tall. The theme has no warning colour, so Sign out is set apart by position and a filled icon, not by colour.

## Done when

- The file exports `Settings` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
