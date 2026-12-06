import * as React from "react"

import { Notifications, type NotificationItem } from "../notifications"

const START: NotificationItem[] = [
  { id: "1", icon: "users", title: "Priya Raman invited you to Autumn launch", body: "You would join 6 people on this board.", time: "12 min ago", when: "today", unread: true, request: true },
  { id: "2", icon: "chat", title: "Jonas Weber commented on Homepage draft", body: "Looks good. One note on the header spacing.", time: "48 min ago", when: "today", unread: true },
  { id: "3", icon: "download", title: "Your export is ready", body: "Q3 report, 24 pages.", time: "2 hours ago", when: "today", unread: true },
  { id: "4", icon: "card", title: "Invoice 1042 was paid", body: "Alder and Finch paid 1,280.00.", time: "Yesterday", when: "earlier" },
  { id: "5", icon: "calendar", title: "Design review moved", body: "Now Thursday at 10:00, in the Elm room.", time: "Monday", when: "earlier" },
  { id: "6", icon: "shield", title: "New sign in to your account", body: "A laptop in Lisbon, using a passkey.", time: "Monday", when: "earlier" },
  { id: "7", icon: "alert", title: "Storage is 80% full", body: "8.1 of 10 GB used.", time: "Sunday", when: "earlier" },
]

export default function NotificationsDemo() {
  const [items, setItems] = React.useState(START)
  const change = (id: string, patch: Partial<NotificationItem>) => setItems(items.map((n) => (n.id === id ? { ...n, ...patch } : n)))
  return (
    <Notifications
      notifications={items}
      onMarkAllRead={() => setItems(items.map((n) => ({ ...n, unread: false })))}
      onOpenNotification={(id) => change(id, { unread: false })}
      onAccept={(id) => change(id, { answer: "accepted", unread: false })}
      onDecline={(id) => change(id, { answer: "declined", unread: false })}
    />
  )
}
