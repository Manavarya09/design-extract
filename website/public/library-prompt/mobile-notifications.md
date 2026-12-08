Build a React Native mobile app screen called `Notifications`: "Notifications".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-notifications.json
```

It writes `components/mobile/notifications.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Notifications under Today and Earlier headings, each with an icon tile, a title, a line of detail, the time and an unread dot. Mark all as read clears the dots, and an invitation row has Accept and Decline buttons.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `Notifications`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type NotificationItem = {
  id: string
  icon: IconName
  title: string
  body?: string
  /** Already worded for the list: "12 min ago", "Yesterday". */
  time: string
  /** Which heading it sits under. */
  when: "today" | "earlier"
  unread?: boolean
  /** An invitation: shows Accept and Decline until it has an answer. */
  request?: boolean
  answer?: "accepted" | "declined"
}

export type NotificationsProps = {
  title?: string
  todayHeading?: string
  earlierHeading?: string
  notifications?: NotificationItem[]
  onMarkAllRead?: () => void
  onOpenNotification?: (id: string) => void
  onAccept?: (id: string) => void
  onDecline?: (id: string) => void
  onSettings?: () => void
}
```

Defaults, when a prop is left out:

- `Notifications`: `title = "Notifications"`, `todayHeading = "Today"`, `earlierHeading = "Earlier"`, `notifications = NOTIFICATIONS`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Notifications notifications={items} onMarkAllRead={…} onOpenNotification={…} onAccept={…} onDecline={…} />
```

## Screen readers and touch

The title and both group names are headings. Unread is shown by a dot that is read out as Unread and by a bolder title, not by colour alone. The unread count and the answer to an invitation are announced when they change, Accept and Decline name the invitation, and every control is at least 44 points.

## Done when

- The file exports `Notifications` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
