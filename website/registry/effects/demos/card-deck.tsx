import * as React from "react"

import { CardDeck, type CardDeckProps } from "../card-deck"

const VOICES = [
  {
    initials: "MO",
    name: "Dr. Miriam Okafor",
    role: "Owner, Tidewater Dental",
    quote: "Missed appointments fell by a third in the first two months. The text reminder the day before did most of that.",
    figure: "34% fewer no-shows",
  },
  {
    initials: "JL",
    name: "Jonas Lindqvist",
    role: "Practice manager, Northgate Physio",
    quote: "When someone cancels, the waiting list fills the slot before I have put the phone down.",
    figure: "9 in 10 cancelled slots refilled",
  },
  {
    initials: "PR",
    name: "Priya Raman",
    role: "Front desk, Elm Street Family Clinic",
    quote: "I used to spend the first hour of every day returning voicemails. Now most people book themselves the night before.",
    figure: "62% of bookings made online",
  },
  {
    initials: "TB",
    name: "Tomas Bell",
    role: "Optometrist, Bell and Hart Eyecare",
    quote: "Setting up took an afternoon. We copied our opening hours in, added the three of us, and it was taking bookings by four.",
    figure: "Live in one afternoon",
  },
  {
    initials: "AS",
    name: "Aiko Sato",
    role: "Clinic lead, Riverside Paediatrics",
    quote: "Parents reschedule from the reminder itself, so the calendar is right without anyone calling us.",
    figure: "1 tap to reschedule",
  },
]

export default function Demo({ thumb, ...props }: CardDeckProps & { thumb?: boolean }) {
  const cards = VOICES.map((voice, i) => (
    <figure key={voice.initials} className={thumb ? "flex min-h-[21rem] flex-col p-10 text-left" : "flex min-h-64 flex-col p-6 text-left sm:p-7"}>
      <p className={thumb ? "flex items-center gap-3 text-lg font-medium text-foreground" : "flex items-center gap-2 text-sm font-medium text-foreground"}>
        <span aria-hidden="true" className="size-2 rounded-full bg-ring shadow-[0_0_10px_1px_var(--ring)]" />
        {voice.figure}
      </p>
      <blockquote className={thumb ? "mt-5 text-[1.7rem] leading-snug font-medium text-pretty" : "mt-3 text-body text-pretty"}>{voice.quote}</blockquote>
      <figcaption className="mt-auto flex items-center gap-3 pt-6">
        <svg aria-hidden="true" viewBox="0 0 40 40" className={thumb ? "size-14 shrink-0" : "size-10 shrink-0"}>
          <defs>
            <linearGradient id={`fx-deck-face-${i}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--primary)" />
              <stop offset="1" stopColor="color-mix(in oklab, var(--primary) 55%, var(--ring))" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="20" r="20" fill={`url(#fx-deck-face-${i})`} />
          <text x="20" y="21" textAnchor="middle" dominantBaseline="middle" fontSize="14" fontWeight="600" fill="var(--primary-foreground)">
            {voice.initials}
          </text>
        </svg>
        <span className="min-w-0">
          <span className={thumb ? "block text-lg font-medium" : "block text-sm font-medium"}>{voice.name}</span>
          <span className={thumb ? "block text-lg text-muted-foreground" : "block text-sm text-muted-foreground"}>{voice.role}</span>
        </span>
      </figcaption>
    </figure>
  ))
  if (thumb) {
    return (
      <div className="grid place-items-center">
        <CardDeck label="What clinics say" {...props} cards={cards} autoplay controls={false} offset={22} fan={4} maxWidth={560} className="px-8 py-4" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center py-16">
      <div className="w-full min-w-0">
        <div className="mx-auto max-w-xl px-6 text-center">
          <h2 className="text-title font-pack-heading text-balance">What clinics say after a season with Harbor</h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-body text-muted-foreground">
            Drag the top card to either side, tap a card behind it, or use the buttons or the arrow keys.
          </p>
        </div>
        <CardDeck label="What clinics say" {...props} cards={cards} className="mt-12 px-6 py-2" />
      </div>
    </div>
  )
}
