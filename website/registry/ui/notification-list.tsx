"use client"

// designlang UI: notification list.
// Written for the library; no third-party code. Notifications grouped by
// day, each with an icon or initials, a title, a detail line, the time, an
// unread marker and optional inline actions; with "Mark all read", All and
// Unread tabs, and an empty state. The tabs follow the WAI-ARIA Authoring
// Practices Tabs pattern (arrow keys move and select, Home and End jump).

import * as React from "react"

import { cn } from "@/lib/utils"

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

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const stroke = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const

const icons: Record<string, React.ReactNode> = {
  // Moved up the queue.
  slot: (
    <svg {...stroke}>
      <path d="M2.5 4h6M2.5 8h4M2.5 12h3M11.5 12.500V4.500m-2.5 2.5 2.5-2.500L14 7" />
    </svg>
  ),
  reminder: (
    <svg {...stroke}>
      <path d="M4 11V7.500a4 4 0 0 1 8 0V11l1.25 1.750H2.750zM6.75 14.500h2.5" />
    </svg>
  ),
  booking: (
    <svg {...stroke}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
      <path d="M5.5 2v3M10.5 2v3M8 7.250v3.500M6.25 9h3.5" />
    </svg>
  ),
  form: (
    <svg {...stroke}>
      <rect x="3.5" y="3" width="9" height="11" rx="1.5" />
      <path d="M6 3V1.750h4V3M6 8.750l1.5 1.5 2.5-3" />
    </svg>
  ),
}

export function NotificationList({
  title = "Notifications",
  items,
  defaultFilter = "all",
  onAction,
  onRead,
  emptyTitle = "You are all caught up",
  emptyDescription = "New bookings, replies and waiting-list offers will show up here.",
  heading: Heading = "h3",
  className,
  ...props
}: NotificationListProps) {
  const uid = React.useId()
  const [filter, setFilter] = React.useState(defaultFilter)
  const [read, setRead] = React.useState<Set<string>>(
    () => new Set(items.filter((item) => !item.unread).map((item) => item.id))
  )
  const [resolved, setResolved] = React.useState<Record<string, string>>({})
  const [announcement, setAnnouncement] = React.useState("")
  const tabs = React.useRef<Record<string, HTMLButtonElement | null>>({})

  const unread = items.filter((item) => !read.has(item.id))
  const shown = filter === "unread" ? unread : items

  // Keep the order the items came in, grouped under each day's heading.
  const groups: { day: string; items: NotificationItem[] }[] = []
  for (const item of shown) {
    const group = groups.find((g) => g.day === item.day)
    if (group) group.items.push(item)
    else groups.push({ day: item.day, items: [item] })
  }

  const markRead = (ids: string[]) => {
    if (!ids.length) return
    setRead((before) => new Set([...before, ...ids]))
    onRead?.(ids)
  }

  const choose = (item: NotificationItem, action: NotificationAction) => {
    setResolved((before) => ({ ...before, [item.id]: action.done ?? action.label }))
    markRead([item.id])
    setAnnouncement(`${item.title}: ${action.done ?? action.label}`)
    onAction?.(item.id, action.id)
  }

  const options = [
    { value: "all", label: "All", count: items.length },
    { value: "unread", label: "Unread", count: unread.length },
  ] as const

  const onTabKey = (event: React.KeyboardEvent) => {
    const index = options.findIndex((o) => o.value === filter)
    const next =
      event.key === "ArrowRight" ? (index + 1) % options.length
      : event.key === "ArrowLeft" ? (index - 1 + options.length) % options.length
      : event.key === "Home" ? 0
      : event.key === "End" ? options.length - 1
      : -1
    if (next < 0) return
    event.preventDefault()
    setFilter(options[next].value)
    tabs.current[options[next].value]?.focus()
  }

  return (
    <section
      data-slot="notification-list"
      aria-labelledby={`${uid}-title`}
      className={cn(
        "flex flex-col overflow-hidden rounded-card border border-border bg-card text-card-foreground",
        className
      )}
      {...props}
    >
      <header className="flex items-center justify-between gap-3 px-5 pt-4">
        <Heading id={`${uid}-title`} className="text-base font-pack-heading tracking-tight">
          {title}
        </Heading>
        <button
          type="button"
          data-slot="notification-mark-all"
          disabled={unread.length === 0}
          onClick={() => {
            markRead(unread.map((item) => item.id))
            setAnnouncement("All notifications marked as read")
          }}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-button border border-input px-2.5 text-[0.8125rem] font-medium hover:border-foreground disabled:pointer-events-none disabled:opacity-50",
            focus
          )}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m1.75 8.75 3 3 5.5-6.500M8.25 11.250l.5.5 5.5-6.5" />
          </svg>
          Mark all read
        </button>
      </header>

      <div
        role="tablist"
        aria-label={`Filter ${title.toLowerCase()}`}
        onKeyDown={onTabKey}
        className="mt-2 flex gap-5 border-b border-border px-5"
      >
        {options.map((option) => {
          const active = filter === option.value
          return (
            <button
              key={option.value}
              ref={(node) => {
                tabs.current[option.value] = node
              }}
              type="button"
              role="tab"
              id={`${uid}-tab-${option.value}`}
              aria-selected={active}
              aria-controls={`${uid}-panel`}
              tabIndex={active ? 0 : -1}
              onClick={() => setFilter(option.value)}
              className={cn(
                "-mb-px inline-flex h-10 items-center gap-2 border-b-2 text-sm transition-colors duration-150 motion-reduce:transition-none",
                active
                  ? "border-foreground font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
                focus
              )}
            >
              {option.label}
              <span
                className={cn(
                  "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[0.6875rem] font-medium tabular-nums",
                  option.value === "unread" && option.count > 0
                    ? "bg-primary text-primary-foreground"
                    : "border border-border text-foreground"
                )}
              >
                {option.count}
              </span>
            </button>
          )
        })}
      </div>

      <div
        role="tabpanel"
        id={`${uid}-panel`}
        aria-labelledby={`${uid}-tab-${filter}`}
        className="flex-1"
      >
        {groups.length === 0 ? (
          <div data-slot="notification-empty" className="flex flex-col items-center px-6 py-12 text-center">
            <CaughtUp />
            <p className="mt-5 text-base font-pack-heading tracking-tight">{emptyTitle}</p>
            <p className="mt-1.5 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
              {emptyDescription}
            </p>
            {filter === "unread" && items.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  setFilter("all")
                  tabs.current.all?.focus()
                }}
                className={cn(
                  "mt-5 inline-flex h-9 items-center rounded-button border border-input px-4 text-sm font-medium hover:border-foreground",
                  focus
                )}
              >
                Show all {items.length}
              </button>
            ) : null}
          </div>
        ) : (
          groups.map((group) => (
            <div key={group.day} data-slot="notification-group" className="border-border [&+&]:border-t">
              <h4 className="border-b border-border bg-background px-5 py-2 text-xs font-medium text-muted-foreground">
                {group.day}
              </h4>
              <ul>
                {group.items.map((item) => {
                  const isUnread = !read.has(item.id)
                  const outcome = resolved[item.id]
                  return (
                    <li
                      key={item.id}
                      data-slot="notification"
                      data-unread={isUnread || undefined}
                      className="flex gap-3 border-b border-border px-5 py-4 last:border-b-0"
                    >
                      {item.avatar ? (
                        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-xs font-medium text-background">
                          {item.avatar}
                        </span>
                      ) : (
                        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-button border border-border bg-background text-foreground [&_svg]:size-4">
                          {typeof item.icon === "string" || !item.icon
                            ? icons[(item.icon as string) ?? "reminder"]
                            : item.icon}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <p className={cn("text-sm leading-snug", isUnread ? "font-semibold" : "font-medium")}>
                            {isUnread ? <span className="sr-only">Unread. </span> : null}
                            {item.title}
                          </p>
                          <span className="flex shrink-0 items-center gap-1">
                            <time
                              dateTime={item.dateTime}
                              className="text-xs tabular-nums text-muted-foreground"
                            >
                              {item.time}
                            </time>
                            {isUnread ? (
                              <button
                                type="button"
                                data-slot="notification-unread"
                                onClick={() => markRead([item.id])}
                                aria-label={`Mark as read: ${item.title}`}
                                title="Mark as read"
                                className={cn("group/dot -my-1 -mr-2 grid size-6 place-items-center rounded-full hover:bg-background", focus)}
                              >
                                <span className="size-2 rounded-full bg-primary group-hover/dot:outline-2 group-hover/dot:outline-offset-2 group-hover/dot:outline-input" />
                              </button>
                            ) : null}
                          </span>
                        </div>
                        {item.detail ? (
                          <p className="mt-1 text-sm leading-relaxed text-muted-foreground text-pretty">
                            {item.detail}
                          </p>
                        ) : null}
                        {outcome ? (
                          <p className="mt-3 flex items-center gap-1.5 text-[0.8125rem] font-medium">
                            <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                              <path d="m2.5 6.5 2.5 2.5 4.5-5.5" />
                            </svg>
                            {outcome}
                          </p>
                        ) : item.actions?.length ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {item.actions.map((action) => (
                              <button
                                key={action.id}
                                type="button"
                                onClick={() => choose(item, action)}
                                className={cn(
                                  "inline-flex h-8 items-center rounded-button px-3 text-[0.8125rem] font-medium",
                                  action.primary
                                    ? "bg-primary text-primary-foreground hover:bg-primary/90"
                                    : "border border-input text-foreground hover:border-foreground",
                                  focus
                                )}
                              >
                                {action.label}
                                <span className="sr-only">: {item.title}</span>
                              </button>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))
        )}
      </div>
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </section>
  )
}

// A tray with nothing left in it and a tick above.
function CaughtUp() {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 104" fill="none" className="block h-auto w-36">
      <path d="M34 54 48 22h64l14 32v30a8 8 0 0 1-8 8H42a8 8 0 0 1-8-8z" className="fill-background stroke-input" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M34 54h28a6 6 0 0 1 6 6 6 6 0 0 0 6 6h12a6 6 0 0 0 6-6 6 6 0 0 1 6-6h28" className="stroke-input" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M58 32h44M54 42h52" className="stroke-border" strokeWidth="3" strokeLinecap="round" strokeDasharray="0.1 7" />
      <circle cx="120" cy="24" r="15" className="fill-primary stroke-card" strokeWidth="3" />
      <path d="m113.5 24.5 4.5 4.5 8-9.5" className="stroke-primary-foreground" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 78h8M134 78h8M22 90h4M136 90h6" className="stroke-border" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
