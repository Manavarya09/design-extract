Build a React UI component called `NotificationList`: "Notification list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/notification-list.json
```

It writes `components/designlang/notification-list.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Notifications grouped by day, each with an icon or initials, a title, a detail line, the time, an unread marker and optional inline actions such as Confirm and Dismiss. Comes with "Mark all read", All and Unread tabs with counts, and an empty state.

## How it works

The tabs follow the WAI-ARIA Authoring Practices Tabs pattern (arrow keys move and select, Home and End jump).

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `NotificationList`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type NotificationAction = {
  id: string
  label: string
  /** The main choice gets the filled look. */
  primary?: boolean
  /** What the row says once this is chosen, in place of the buttons. */
  done?: string
}

export type NotificationItem = {
  id: string
  /** The group it is listed under: "Today", "Yesterday", "Monday 11 May". */
  day: string
  title: string
  detail?: React.ReactNode
  /** The time as shown: "09:12". */
  time: string
  /** Machine-readable date and time for the <time> element. */
  dateTime?: string
  unread?: boolean
  /** One of the drawn icons, or your own node. */
  icon?: "slot" | "reminder" | "booking" | "form" | React.ReactNode
  /** Initials, shown in a circle instead of an icon. */
  avatar?: string
  actions?: NotificationAction[]
}

export type NotificationListProps = Omit<React.ComponentProps<"section">, "title"> & {
  title?: string
  items: NotificationItem[]
  defaultFilter?: "all" | "unread"
  /** Called when an inline action is chosen. */
  onAction?: (itemId: string, actionId: string) => void
  /** Called with the ids that were just marked as read. */
  onRead?: (itemIds: string[]) => void
  emptyTitle?: string
  emptyDescription?: string
  heading?: "h2" | "h3" | "h4"
}
```

Defaults, when a prop is left out:

- `NotificationList`: `title = "Notifications"`, `defaultFilter = "all"`, `emptyTitle = "You are all caught up"`, `emptyDescription = "New bookings, replies and waiting-list offers will show up here."`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<NotificationList items={items} />
<NotificationList title="Northgate Dental" items={quiet} defaultFilter="unread" className="shadow-xl" emptyDescription="New bookings, replies and waiting-list offers for this clinic will show up here." />
```

## Keyboard and screen readers

All and Unread are real tabs: Left and Right move and select, Home and End jump, and the list is their tab panel. Unread items say "Unread" before the title and are heavier, so the dot is not the only sign; the dot is a button named "Mark as read" plus the title. Inline action buttons include the notification's title in their name, and the result of an action or of "Mark all read" is announced through a status message.

## Done when

- The file exports `NotificationList` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
