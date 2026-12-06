import * as React from "react"

import { PointerGlow, type PointerGlowProps } from "../pointer-glow"

const features = [
  {
    title: "Online booking",
    body: "Patients pick a time from your real calendar, day or night, without phoning the desk.",
    icon: <path d="M4 6.5h16v12.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10.5h16M8.5 3.5v4M15.5 3.5v4M9 15l2.2 2.2L15.5 13" />,
  },
  {
    title: "Reminders",
    body: "A text the day before, with one tap to confirm or move the visit.",
    icon: <path d="M6.5 16.5v-5a5.5 5.5 0 0 1 11 0v5l1.5 2h-14zM10 21h4M12 3.5V6" />,
  },
  {
    title: "Waiting list",
    body: "When someone cancels, the slot is offered to the next person in line.",
    icon: <path d="M5 7h9M5 12h14M5 17h6M17.5 5v4M15.5 7h4M15 17l2 2 3.5-3.5" />,
  },
]

export default function Demo({ thumb, ...props }: PointerGlowProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <div className="grid h-[630px] place-items-center px-10">
        <ul className="grid w-full grid-cols-3 gap-5">
          {features.map((feature) => (
            <PointerGlow key={feature.title} as="li" {...props} size={(props.size ?? 320) * 1.5} className="flex h-[25rem] flex-col rounded-card border-2 border-border bg-card p-7">
              <span className="grid size-16 place-items-center rounded-button border border-border bg-background text-foreground">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {feature.icon}
                </svg>
              </span>
              <h3 className="mt-auto text-[1.75rem] leading-tight font-pack-heading text-card-foreground">{feature.title}</h3>
              <p className="mt-3 text-lg leading-snug text-muted-foreground">{feature.body}</p>
            </PointerGlow>
          ))}
        </ul>
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-16">
      <div className="w-full max-w-4xl">
        <div className="text-center">
          <h2 className="text-title font-pack-heading text-balance">Everything the front desk repeats, done for it</h2>
          <p className="mx-auto mt-3 max-w-[44ch] text-body text-muted-foreground">Move the pointer across the cards.</p>
        </div>
        <ul className="mt-10 grid gap-4 sm:grid-cols-3">
          {features.map((feature) => (
            <PointerGlow key={feature.title} as="li" {...props} className="rounded-card border border-border bg-card p-6">
              <span className="grid size-10 place-items-center rounded-button border border-border bg-background text-foreground">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  {feature.icon}
                </svg>
              </span>
              <h3 className="mt-8 text-base font-pack-heading text-card-foreground">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feature.body}</p>
            </PointerGlow>
          ))}
        </ul>
      </div>
    </div>
  )
}
