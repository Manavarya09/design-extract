Build a React Native mobile app screen called `Inbox`: "Inbox".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A mail inbox with a large title, an All, Unread and Flagged switch that filters the list, and rows showing the sender's initials, subject, one line of the message, the time, an unread dot and a flag button. A Compose button stays at the bottom right.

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
export type InboxMessage = {
  id: string
  sender: string
  subject: string
  /** The first words of the message. One line is shown. */
  preview: string
  /** Already worded for the list: "9:41", "Yesterday", "Mon". */
  time: string
  unread?: boolean
  flagged?: boolean
}

export type InboxProps = {
  title?: string
  /** The account the mail belongs to, shown small above the title. */
  account?: string
  messages?: InboxMessage[]
  onOpenMessage?: (id: string) => void
  /** Called with the message and the flag it should now have. */
  onFlagMessage?: (id: string, flagged: boolean) => void
  onCompose?: () => void
  onSearch?: () => void
}
```

## Screen readers and touch

The switch is a tab list that reports the selected tab. Each row reads out unread, sender, subject, preview and time as one button, and its flag button names the message and says whether the flag is on. Every control is at least 44 points.

## Done when

- The file exports `Inbox` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
