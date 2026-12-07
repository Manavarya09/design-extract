import * as React from "react"

import { ExpandingList, type ExpandingListProps } from "../expanding-list"

// Drawn here: thin lines in the text colour, with the two accents for what matters.
const line = "color-mix(in oklab, var(--foreground) 55%, transparent)"
const soft = "color-mix(in oklab, var(--foreground) 14%, transparent)"
const icon = (children: React.ReactNode) => (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)
const art = (children: React.ReactNode) => (
  <svg viewBox="0 0 220 130" fill="none" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
)

const PARTS = [
  {
    label: "Booking",
    title: "Patients book themselves, day or night",
    text: "A booking page with your real availability. People pick a time, get a confirmation, and it is in the calendar before you open.",
    href: "#booking",
    linkLabel: "See online booking",
    icon: icon(
      <>
        <rect x="3" y="4" width="14" height="13" rx="2.5" />
        <path d="M3 8h14M7 2.5v3M13 2.5v3" />
      </>
    ),
    art: art(
      <>
        <rect x="6" y="8" width="150" height="116" rx="12" fill={soft} stroke={line} strokeWidth="1.5" />
        <path d="M6 36h150" stroke={line} strokeWidth="1.5" />
        <rect x="18" y="18" width="46" height="8" rx="4" fill={line} />
        {[0, 1, 2].map((row) =>
          [0, 1, 2, 3, 4].map((col) => {
            const picked = row === 1 && col === 3
            const taken = (row * 5 + col) % 4 === 0
            return (
              <rect
                key={`${row}-${col}`}
                x={18 + col * 27}
                y={46 + row * 25}
                width="20"
                height="18"
                rx="5"
                fill={picked ? "var(--ring)" : taken ? "var(--primary)" : soft}
                opacity={taken && !picked ? 0.75 : 1}
              />
            )
          })
        )}
        <rect x="128" y="62" width="86" height="40" rx="10" fill="var(--primary)" />
        <path d="M142 82l7 7 13-14" stroke="var(--primary-foreground)" strokeWidth="3" />
        <rect x="172" y="76" width="30" height="5" rx="2.5" fill="var(--primary-foreground)" opacity=".9" />
        <rect x="172" y="86" width="20" height="5" rx="2.5" fill="var(--primary-foreground)" opacity=".55" />
      </>
    ),
  },
  {
    label: "Reminders",
    title: "A text the day before, a tap to confirm",
    text: "Reminders go out by text and email. Patients confirm or move the appointment from the message, and the calendar updates itself.",
    href: "#reminders",
    linkLabel: "See reminders",
    icon: icon(
      <>
        <path d="M5 13.5V9a5 5 0 0 1 10 0v4.5l1.5 2h-13z" />
        <path d="M8.5 18h3" />
      </>
    ),
    art: art(
      <>
        <rect x="8" y="4" width="76" height="122" rx="14" fill={soft} stroke={line} strokeWidth="1.5" />
        <rect x="34" y="11" width="24" height="5" rx="2.5" fill={line} />
        <rect x="18" y="30" width="56" height="30" rx="9" fill="var(--primary)" />
        <rect x="26" y="39" width="38" height="4" rx="2" fill="var(--primary-foreground)" opacity=".9" />
        <rect x="26" y="48" width="24" height="4" rx="2" fill="var(--primary-foreground)" opacity=".55" />
        <rect x="34" y="70" width="40" height="22" rx="9" fill="var(--ring)" />
        <path d="M46 81l5 5 10-10" stroke="var(--background)" strokeWidth="2.5" />
        <path d="M98 44h60M98 66h92M98 88h74" stroke={line} strokeWidth="6" />
        <circle cx="196" cy="34" r="14" fill="var(--ring)" />
        <path d="M196 27v8l5 3" stroke="var(--background)" strokeWidth="2.5" />
      </>
    ),
  },
  {
    label: "Waiting list",
    title: "A cancelled slot fills itself",
    text: "When someone cancels, the next person on the list is offered the time. First to accept gets it; you do not make a single call.",
    href: "#waiting-list",
    linkLabel: "See the waiting list",
    icon: icon(
      <>
        <path d="M4 5.5h12M4 10h12M4 14.5h7" />
        <path d="M14 14.5h3M15.5 13v3" />
      </>
    ),
    art: art(
      <>
        {[0, 1, 2, 3].map((row) => (
          <g key={row} opacity={1 - row * 0.2}>
            <rect x="6" y={8 + row * 30} width="118" height="24" rx="8" fill={soft} stroke={line} strokeWidth="1.5" />
            <circle cx="22" cy={20 + row * 30} r="6" fill={row === 0 ? "var(--ring)" : "var(--primary)"} />
            <rect x="36" y={17 + row * 30} width={[52, 40, 60, 34][row]} height="6" rx="3" fill={line} />
          </g>
        ))}
        <path d="M132 20h26" stroke="var(--ring)" strokeWidth="2.5" strokeDasharray="1 7" />
        <path d="M156 14l7 6-7 6" stroke="var(--ring)" strokeWidth="2.5" />
        <rect x="170" y="4" width="44" height="34" rx="9" fill="var(--ring)" />
        <path d="M183 21l6 6 12-12" stroke="var(--background)" strokeWidth="3" />
        <rect x="170" y="48" width="44" height="34" rx="9" fill="var(--primary)" opacity=".8" />
        <rect x="170" y="92" width="44" height="34" rx="9" fill="var(--primary)" opacity=".45" />
      </>
    ),
  },
  {
    label: "Reports",
    title: "See where the week went",
    text: "No-shows, late cancellations and empty hours by day and by practitioner, so you know which change is worth making.",
    href: "#reports",
    linkLabel: "See reports",
    icon: icon(
      <>
        <path d="M3.5 3.5v13h13" />
        <path d="M7 13v-3M10.5 13V7M14 13v-4.5" />
      </>
    ),
    art: art(
      <>
        <path d="M10 6v112h204" stroke={line} strokeWidth="1.5" />
        <path d="M10 88h204M10 58h204M10 28h204" stroke={soft} strokeWidth="1.5" />
        {[46, 70, 38, 84, 58, 96].map((h, i) => (
          <rect key={i} x={24 + i * 32} y={118 - h} width="18" height={h} rx="5" fill={i === 5 ? "var(--ring)" : "var(--primary)"} opacity={i === 5 ? 1 : 0.5 + i * 0.08} />
        ))}
        <path d="M33 66l32-22 32 30 32-44 32 24 32-36" stroke="var(--foreground)" strokeWidth="2" />
        <circle cx="193" cy="18" r="5" fill="var(--ring)" stroke="var(--background)" strokeWidth="2" />
      </>
    ),
  },
]

export default function Demo({ thumb, ...props }: ExpandingListProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid place-items-center">
        <div className="w-[600px] [zoom:1.3]">
          <ExpandingList {...props} items={PARTS} autoplay openOn="click" height={440} collapsedSize={72} />
        </div>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-4xl min-w-0">
        <h2 className="text-title font-pack-heading text-balance">Four parts, one calendar</h2>
        <p className="mt-3 max-w-[52ch] text-body text-muted-foreground">
          Choose a strip to open it. With the keyboard, the arrow keys move between them and Enter opens one.
        </p>
        <ExpandingList {...props} items={PARTS} className="mt-8" />
      </div>
    </div>
  )
}
