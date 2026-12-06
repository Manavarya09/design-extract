import * as React from "react"

import { IconGlobe, type IconGlobeProps } from "../icon-globe"

// Icons drawn here, on a 24 by 24 grid.
const drawings: React.ReactNode[] = [
  <path key="calendar" d="M7 3v3m10-3v3M4.5 9.5h15M6 5h12a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-12A1.5 1.5 0 0 1 6 5Z" />,
  <path key="bell" d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14l1.5-2Zm3.5 4a2.2 2.2 0 0 0 4 0" />,
  <path key="message" d="M5 5.5h14A1.5 1.5 0 0 1 20.5 7v8.5a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5Z" />,
  <path key="clock" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Zm0 4V12l3 2" />,
  <path key="person" d="M12 4a3.7 3.7 0 1 1 0 7.4A3.7 3.7 0 0 1 12 4Zm-7 16a7 7 0 0 1 14 0" />,
  <path key="phone" d="M8.5 3.5h7A1.5 1.5 0 0 1 17 5v14a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19V5a1.5 1.5 0 0 1 1.5-1.5Zm2.5 14h2" />,
  <path key="mail" d="M4.5 6h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM4 7.5l8 6 8-6" />,
  <path key="tick" d="M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17Zm-3.5 8.7 2.5 2.4 4.7-5" />,
  <path key="pin" d="M12 21s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21Zm0-13a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z" />,
  <path key="pulse" d="M3 12.5h4l2-5 3.5 10 2.5-7 1.5 2H21" />,
  <path key="card" d="M4.5 6h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm-1 4h17m-13 4.5h3" />,
  <path key="lock" d="M7 10.5h10a1.5 1.5 0 0 1 1.5 1.5v6.5A1.5 1.5 0 0 1 17 20H7a1.5 1.5 0 0 1-1.5-1.5V12A1.5 1.5 0 0 1 7 10.5Zm1.5 0V8a3.5 3.5 0 0 1 7 0v2.5" />,
  <path key="star" d="m12 4 2.4 5 5.4.700-4 3.8 1 5.5-4.8-2.7L7.2 19l1-5.5-4-3.8 5.4-.700L12 4Z" />,
  <path key="search" d="M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Zm4.7 11.2L20 20" />,
  <path key="heart" d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.5 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />,
  <path key="page" d="M7 3.5h7l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-9.5A1.5 1.5 0 0 1 5.5 19V5A1.5 1.5 0 0 1 7 3.5Zm6.5 0v4.5H18M8.5 12.5h7m-7 3.5h5" />,
  <path key="chart" d="M4 20h16M7 20v-6m5 6V6m5 14v-9" />,
  <path key="link" d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  <path key="cloud" d="M7.5 18.5a4 4 0 0 1-.500-8 5.5 5.5 0 0 1 10.6 1.3 3.4 3.4 0 0 1-.600 6.7h-9.5Z" />,
  <path key="video" d="M5 7h9a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 14 17H5a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 5 7Zm10.5 3.5 5-2.5v8l-5-2.5" />,
  <path key="home" d="M4 11.5 12 4l8 7.5M6.5 10v9.5h11V10M10 19.5v-5h4v5" />,
  <path key="shield" d="M12 3.5 5 6v5.5c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6l-7-2.5Zm-3 8.5 2.2 2.2 4-4.2" />,
]

const tones = [
  "border border-border bg-card text-card-foreground shadow-[0_6px_24px_-10px_color-mix(in_oklab,var(--primary)_80%,transparent)]",
  "bg-primary text-primary-foreground shadow-[0_0_26px_-4px_color-mix(in_oklab,var(--primary)_85%,transparent)]",
  "border border-border bg-card text-card-foreground shadow-[0_6px_24px_-10px_color-mix(in_oklab,var(--primary)_80%,transparent)]",
  "bg-ring text-background shadow-[0_0_26px_-4px_color-mix(in_oklab,var(--ring)_80%,transparent)]",
  "border border-border bg-card text-card-foreground shadow-[0_6px_24px_-10px_color-mix(in_oklab,var(--primary)_80%,transparent)]",
]

const icons = drawings.map((drawing, i) => (
  <span key={i} className={`grid size-full place-items-center rounded-[30%] ${tones[i % tones.length]}`}>
    <svg viewBox="0 0 24 24" className="size-[54%]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {drawing}
    </svg>
  </span>
))

const label = "A globe of the tools Harbor connects to: calendars, reminders, messages, payments and records."

export default function Demo({ thumb, ...props }: IconGlobeProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center">
        <IconGlobe {...props} icons={icons} label={label} size={(props.size ?? 380) * 1.55} iconSize={(props.iconSize ?? 44) * 1.6} showControl={false} />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14 text-center">
      <div className="grid w-full max-w-xl justify-items-center">
        <IconGlobe {...props} icons={icons} label={label} />
        <h2 className="mt-8 text-title font-pack-display tracking-display text-balance">Twenty-two connections, one booking</h2>
        <p className="mt-3 max-w-[44ch] text-body text-muted-foreground">
          Harbor keeps the clinic's other tools in step. Drag the globe to spin it.
        </p>
      </div>
    </div>
  )
}
