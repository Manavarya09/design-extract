import * as React from "react"

import { RadialMenu, type RadialMenuProps } from "../radial-menu"

const icon = (children: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
)

const ACTIONS = [
  { label: "New booking", icon: icon(<><rect x="4" y="5" width="16" height="15" rx="2.500" /><path d="M8 3v4M16 3v4M4 10h16M12 13v4M10 15h4" /></>) },
  { label: "Message", icon: icon(<path d="M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />) },
  { label: "Call", icon: icon(<path d="M6 3h3l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3Z" />) },
  { label: "Note", icon: icon(<><path d="M6 3h9l4 4v14H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" /><path d="M9 11h7M9 15h5" /></>) },
  { label: "Block time", icon: icon(<><circle cx="12" cy="12" r="8.500" /><path d="m6 18 12-12" /></>) },
]

// Where the button sits on its stage: in the middle for a full circle, and
// against the side the arc faces away from when it is a half or a quarter.
const SEAT = {
  up: "place-items-end justify-items-center",
  down: "place-items-start justify-items-center",
  left: "place-items-center justify-items-end",
  right: "place-items-center justify-items-start",
  "up-left": "place-items-end",
  "up-right": "place-items-end justify-items-start",
  "down-left": "place-items-start justify-items-end",
  "down-right": "place-items-start",
}

export default function Demo(props: RadialMenuProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  const [chosen, setChosen] = React.useState("")
  const seat = (rest.arc ?? 360) >= 360 ? "place-items-center" : SEAT[rest.direction || "up"]

  if (thumb) {
    return (
      <div className={`relative grid overflow-hidden p-10 ${seat}`}>
        <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-[34rem] -translate-1/2 rounded-full bg-radial from-primary/30 to-transparent to-70%" />
        <RadialMenu {...rest} items={ACTIONS} radius={196} itemSize={92} label="Quick actions" autoplay />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-12 text-center">
      <div className="w-full max-w-xl min-w-0">
        <h2 className="text-title font-pack-display tracking-display text-balance">Quick actions at the desk</h2>
        <p className="mx-auto mt-3 max-w-[46ch] text-sm text-muted-foreground">
          Press the round button, then pick an action. Arrow keys move round the ring and Escape closes it.
        </p>
        <div className={`relative mt-6 grid h-[19rem] rounded-card p-3 ${seat}`}>
          <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 size-72 -translate-1/2 rounded-full bg-radial from-primary/20 to-transparent to-70%" />
          <RadialMenu {...rest} items={ACTIONS} label="Quick actions" openOnMount onSelect={(index) => setChosen(ACTIONS[index].label)} />
        </div>
        <p className="mt-4 text-sm text-muted-foreground" aria-live="polite">
          {chosen ? `Last chosen: ${chosen}.` : "Nothing chosen yet."}
        </p>
      </div>
    </div>
  )
}
