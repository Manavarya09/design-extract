import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { DioramaHero, type DioramaHeroProps } from "../diorama-hero"

const POINTS = [
  ["Booking that fits the day", "Patients see only the slots your team can really take."],
  ["Reminders that get answered", "A text the day before, with one tap to confirm or move."],
  ["A waiting list that fills gaps", "When a slot opens, the next person is offered it at once."],
]

export default function Demo({ thumb, ...props }: DioramaHeroProps & { thumb?: boolean }) {
  if (thumb) return <DioramaHero {...props} minHeight={630} subjectWidth={250} />
  return (
    <ScrollBox className="h-[40rem]" label="Scroll to see the layers slide">
      <DioramaHero {...props}>
        <div className="mx-auto max-w-2xl px-6 pt-14 text-center">
          <h2 className="text-display font-pack-display tracking-display text-balance">The clinic opens itself</h2>
          <p className="mx-auto mt-4 max-w-[40ch] text-body text-muted-foreground">
            Harbor takes bookings while the front desk is closed. Scroll, or move the pointer across the scene.
          </p>
          <a
            href="#start"
            className="mt-6 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_10px_30px_-8px_var(--primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Start a trial
          </a>
        </div>
      </DioramaHero>
      <div className="mx-auto grid max-w-4xl gap-8 px-6 py-16 sm:grid-cols-3">
        {POINTS.map(([title, body]) => (
          <div key={title}>
            <h3 className="text-lg font-semibold text-balance">{title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{body}</p>
          </div>
        ))}
      </div>
    </ScrollBox>
  )
}
