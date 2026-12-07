import * as React from "react"

import { MagnifyingDock, type MagnifyingDockProps } from "../magnifying-dock"

// The icons are drawn here: outlines in the text colour, one part filled with the accent.
const draw = (children: React.ReactNode) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)
const accent = { fill: "var(--ring)", stroke: "none" }

const ICONS = {
  Calendar: draw(
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
      <rect x="12.5" y="12.5" width="5" height="5" rx="1.2" {...accent} />
    </>
  ),
  Patients: draw(
    <>
      <circle cx="9" cy="8.5" r="3.2" {...accent} />
      <path d="M3 19.5c.6-3.4 2.9-5.2 6-5.2s5.4 1.8 6 5.2" />
      <path d="M16 5.6a3.2 3.2 0 0 1 0 5.8M18 14.8c1.7.7 2.7 2.3 3 4.7" />
    </>
  ),
  Messages: draw(
    <>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" />
      <circle cx="8.5" cy="10" r="1.1" {...accent} />
      <circle cx="12" cy="10" r="1.1" {...accent} />
      <circle cx="15.5" cy="10" r="1.1" {...accent} />
    </>
  ),
  Reports: draw(
    <>
      <path d="M4 4v16h16" />
      <rect x="7.5" y="12" width="3" height="5" rx=".8" />
      <rect x="12" y="7" width="3" height="10" rx=".8" {...accent} />
      <rect x="16.5" y="10" width="3" height="7" rx=".8" />
    </>
  ),
  Reminders: draw(
    <>
      <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15z" />
      <path d="M10 21h4" />
      <circle cx="17.5" cy="6" r="2.6" {...accent} />
    </>
  ),
  Settings: draw(
    <>
      <path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1" />
      <circle cx="15" cy="7" r="2" {...accent} />
      <circle cx="9" cy="12" r="2" />
      <circle cx="17" cy="17" r="2" />
    </>
  ),
}

const OPEN = ["Calendar", "Messages"]

export default function Demo({ thumb, ...props }: MagnifyingDockProps & { thumb?: boolean }) {
  const [chosen, setChosen] = React.useState("")
  const items = Object.entries(ICONS).map(([label, icon]) => ({
    label,
    icon,
    active: OPEN.includes(label),
    onSelect: () => setChosen(label),
  }))
  if (thumb) {
    return (
      <div className="grid place-items-center px-8 pt-24">
        <MagnifyingDock label="Harbor shortcuts" {...props} items={items} autoplay labels={false} size={84} maxSize={190} reach={300} gap={14} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="w-full max-w-2xl">
        <h2 className="text-title font-pack-heading text-balance">Everything the front desk opens in a day</h2>
        <p className="mx-auto mt-3 max-w-[44ch] text-body text-muted-foreground">
          Move the pointer along the tray, or press Tab and use the arrow keys.
        </p>
        <div className="mt-24">
          <MagnifyingDock label="Harbor shortcuts" {...props} items={items} />
        </div>
        <p className="mt-6 text-sm text-muted-foreground" aria-live="polite">
          {chosen ? `Last opened: ${chosen}.` : "Nothing opened yet. Calendar and Messages are already running."}
        </p>
      </div>
    </div>
  )
}
