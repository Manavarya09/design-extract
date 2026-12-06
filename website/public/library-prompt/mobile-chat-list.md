Build a React Native mobile app screen called `ChatList`: "Chat list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A list of conversations: a large title with a new message button, a search field that filters by name, a row of people who are active now, a pinned section, and rows with the last message, the time and an unread count.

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
export type ChatListConversation = {
  id: string
  name: string
  /** The last message, cut to one line. */
  preview: string
  time: string
  /** How many messages are unread. Leave out, or 0, for none. */
  unread?: number
  /** Keep it in the Pinned section above the rest. */
  pinned?: boolean
  /** Show the status dot on the picture. */
  active?: boolean
}

export type ChatListPerson = { id: string; name: string }

export type ChatListProps = {
  title?: string
  /** People who are around now, shown in the row under the search field. */
  people?: ChatListPerson[]
  conversations?: ChatListConversation[]
  onOpenConversation?: (id: string) => void
  onOpenPerson?: (id: string) => void
  onNewMessage?: () => void
}
```

## Screen readers and touch

Each row is one button that reads the name, the last message, the time and how many are unread. The search field is labelled, its clear button is named, and the message for no matches is announced. Section titles are headings, people in the active row are named with their status, and every control is at least 44 points.

## Done when

- The file exports `ChatList` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
