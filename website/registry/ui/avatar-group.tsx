"use client"

// designlang UI: avatar and avatar group.
// Written for the library; no third-party code.
// `Avatar` shows a picture and falls back to initials when there is none or
// it fails to load; five sizes, round or square, three tones and a status
// mark. `AvatarGroup` overlaps a few and counts the rest as "+3".

import * as React from "react"

import { cn } from "@/lib/utils"

const sizes = {
  xs: { box: "size-6 text-[0.625rem]", dot: "size-2", gap: "-space-x-1", square: "rounded-[5px]" },
  sm: { box: "size-8 text-xs", dot: "size-2.5", gap: "-space-x-1", square: "rounded-[7px]" },
  md: { box: "size-10 text-sm", dot: "size-3", gap: "-space-x-1.5", square: "rounded-[9px]" },
  lg: { box: "size-12 text-base", dot: "size-3.5", gap: "-space-x-2", square: "rounded-[11px]" },
  xl: { box: "size-16 text-xl", dot: "size-4", gap: "-space-x-3", square: "rounded-[14px]" },
}

const tones = {
  neutral: "border border-input bg-card text-card-foreground",
  inverted: "bg-foreground text-background",
  accent: "bg-primary text-primary-foreground",
}

// The fitted themes carry no green or red, so each status has its own shape.
const statuses = {
  online: { label: "available", mark: "bg-primary" },
  busy: { label: "busy", mark: "bg-foreground" },
  away: { label: "away", mark: "border-2 border-foreground bg-background" },
  offline: { label: "offline", mark: "border border-input bg-background" },
}

export type AvatarSize = keyof typeof sizes
export type AvatarShape = "round" | "square"
export type AvatarStatus = keyof typeof statuses

type GroupSettings = { size?: AvatarSize; shape?: AvatarShape }
const GroupContext = React.createContext<GroupSettings>({})

/** "Dr Chidi Okafor" gives CO: the first and last word, titles left out. */
export function initialsOf(name: string) {
  const words = name
    .replace(/\b(?:dr|mr|mrs|ms|prof)\.?\s+/gi, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return ""
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ""
  return (first + last).toUpperCase()
}

export type AvatarProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The person's name: read by screen readers and the source of the initials. */
  name: string
  /** A picture. Without one, or if it fails to load, the initials show. */
  src?: string
  /** Initials to use in place of the ones worked out from the name. */
  initials?: string
  size?: AvatarSize
  shape?: AvatarShape
  tone?: keyof typeof tones
  status?: AvatarStatus
}

export function Avatar({
  name,
  src,
  initials,
  size,
  shape,
  tone = "neutral",
  status,
  className,
  ...props
}: AvatarProps) {
  const group = React.useContext(GroupContext)
  const s = sizes[size ?? group.size ?? "md"]
  const round = (shape ?? group.shape ?? "round") === "round"
  const [failed, setFailed] = React.useState(false)
  React.useEffect(() => setFailed(false), [src])
  const corner = round ? "rounded-full" : s.square

  return (
    <span
      data-slot="avatar"
      role="img"
      aria-label={status ? `${name}, ${statuses[status].label}` : name}
      className={cn("relative inline-flex shrink-0 select-none", s.box, corner, className)}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "grid size-full place-items-center overflow-hidden leading-none font-medium tracking-tight",
          corner,
          tones[tone]
        )}
      >
        {src && !failed ? (
          <img
            src={src}
            alt=""
            onError={() => setFailed(true)}
            className="size-full object-cover"
          />
        ) : (
          initials ?? initialsOf(name)
        )}
      </span>
      {status ? (
        <span
          aria-hidden="true"
          data-status={status}
          className={cn(
            "absolute grid place-items-center rounded-full [box-shadow:0_0_0_2px_var(--avatar-surface,var(--background))]",
            round ? "right-0 bottom-0" : "-right-0.5 -bottom-0.5",
            s.dot,
            statuses[status].mark
          )}
        >
          {status === "busy" ? (
            <span className="h-0.5 w-1/2 rounded-full bg-background" />
          ) : null}
        </span>
      ) : null}
    </span>
  )
}

export type AvatarGroupProps = React.ComponentProps<"div"> & {
  /** What the stack is: "Clinicians on this visit". Read before the count. */
  label: string
  /** The most avatars to show; the rest are counted. */
  max?: number
  /** How many people there are in all, when not every one is passed in. */
  total?: number
  size?: AvatarSize
  shape?: AvatarShape
  /** The colour the stack sits on, so the gaps between avatars match it. */
  surface?: "background" | "card"
}

export function AvatarGroup({
  label,
  max = 4,
  total,
  size = "md",
  shape = "round",
  surface = "background",
  className,
  children,
  ...props
}: AvatarGroupProps) {
  const all = React.Children.toArray(children)
  const count = Math.max(total ?? all.length, all.length)
  const shown = all.slice(0, Math.max(1, max))
  const rest = count - shown.length
  const s = sizes[size]
  const settings = React.useMemo(() => ({ size, shape }), [size, shape])

  return (
    <GroupContext.Provider value={settings}>
      <div
        data-slot="avatar-group"
        role="group"
        aria-label={`${label}: ${count} ${count === 1 ? "person" : "people"}`}
        className={cn(
          "inline-flex items-center [&>[data-slot]]:[box-shadow:0_0_0_2px_var(--avatar-surface)]",
          surface === "card"
            ? "[--avatar-surface:var(--card)]"
            : "[--avatar-surface:var(--background)]",
          s.gap,
          className
        )}
        {...props}
      >
        {shown}
        {rest > 0 ? (
          <span
            data-slot="avatar-overflow"
            role="img"
            aria-label={`and ${rest} more`}
            className={cn(
              "relative inline-grid shrink-0 place-items-center bg-foreground leading-none font-medium tracking-tight tabular-nums text-background",
              s.box,
              shape === "round" ? "rounded-full" : s.square
            )}
          >
            <span aria-hidden="true">+{rest}</span>
          </span>
        ) : null}
      </div>
    </GroupContext.Provider>
  )
}
