"use client"

import * as React from "react"

import { NotificationList, type NotificationItem } from "../notification-list"

const items: NotificationItem[] = [
  {
    id: "n1",
    day: "Today",
    icon: "slot",
    title: "Slot filled from the waiting list",
    detail: "Dara Mbeki took the 11:45 with Dr Haddad that Owen Brandt cancelled.",
    time: "09:12",
    dateTime: "2026-05-14T09:12",
    unread: true,
  },
  {
    id: "n2",
    day: "Today",
    icon: "reminder",
    title: "Reminder not answered",
    detail: "Luis Pereira has not replied about tomorrow at 10:15 with Dr Okafor.",
    time: "08:40",
    dateTime: "2026-05-14T08:40",
    unread: true,
    actions: [
      { id: "resend", label: "Send again", primary: true, done: "Reminder sent again" },
      { id: "dismiss", label: "Dismiss", done: "Dismissed" },
    ],
  },
  {
    id: "n3",
    day: "Today",
    avatar: "TK",
    title: "Tomas Keller asked for a first visit",
    detail: "Monday 18 May at 09:00 with Dr Okafor, Room 2. Booked online.",
    time: "08:05",
    dateTime: "2026-05-14T08:05",
    unread: true,
    actions: [
      { id: "confirm", label: "Confirm", primary: true, done: "Confirmed. Tomas has been told." },
      { id: "dismiss", label: "Dismiss", done: "Dismissed" },
    ],
  },
  {
    id: "n4",
    day: "Yesterday",
    icon: "form",
    title: "Intake form completed",
    detail: "Neha Sato filled in the hygienist form. Two answers are marked for review.",
    time: "16:32",
    dateTime: "2026-05-13T16:32",
  },
  {
    id: "n5",
    day: "Yesterday",
    icon: "booking",
    title: "New booking",
    detail: "Ines Duarte, hygienist with Dr Lindqvist, Tuesday 19 May at 11:00.",
    time: "14:10",
    dateTime: "2026-05-13T14:10",
  },
  {
    id: "n6",
    day: "Monday 11 May",
    icon: "slot",
    title: "Waiting list offer ran out",
    detail: "Nobody took Friday at 13:30. The slot is open on the booking page.",
    time: "17:20",
    dateTime: "2026-05-11T17:20",
  },
]

const quiet: NotificationItem[] = items.slice(3).map((item) => ({ ...item, unread: false }))

export default function NotificationListDemo() {
  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <NotificationList items={items} />
      <div className="grid gap-3">
        <NotificationList
          title="Northgate Dental"
          items={quiet}
          defaultFilter="unread"
          className="shadow-xl"
          emptyDescription="New bookings, replies and waiting-list offers for this clinic will show up here."
        />
        <p className="px-1 text-sm leading-relaxed text-muted-foreground">
          The same list with nothing unread, as it would sit in a panel under the bell. Choose All to see what was read.
        </p>
      </div>
    </div>
  )
}
