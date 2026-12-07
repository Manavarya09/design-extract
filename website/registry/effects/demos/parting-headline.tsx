import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { photo, photoAlt } from "../../preview/photos"
import { useFrame, useReducedMotion } from "../lib/fx"
import { PartingHeadline, type PartingHeadlineProps } from "../parting-headline"

// The photograph in the window: a pier running straight out, so the slim
// strip at the start already shows the whole length of it.
const pier = <img src={photo("pier")} alt={photoAlt("pier")} className="absolute inset-0 size-full object-cover" decoding="async" draggable={false} />

// The card on the library page: only the headline and its window, scrolled
// down and back by itself since nobody can scroll it there.
function Card(props: PartingHeadlineProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useFrame(
    box,
    (time) => {
      const el = box.current
      if (!el) return
      const max = el.scrollHeight - el.clientHeight
      const wave = 0.5 - 0.5 * Math.cos((time + 1.1) * 0.8)
      el.scrollTop = max * 0.44 * wave
    },
    !reduced
  )
  return (
    <div ref={box} className="h-[630px] w-full overflow-y-auto [scrollbar-width:none]">
      <PartingHeadline {...props} panel={pier} length={2} />
    </div>
  )
}

export default function Demo({ thumb, ...props }: PartingHeadlineProps & { thumb?: boolean }) {
  if (thumb) return <Card {...props} />
  return (
    <ScrollBox className="h-[36rem]" label="Fewer gaps, fuller days; scroll to open the window">
      <PartingHeadline {...props} panel={pier}>
        <div className="flex justify-center px-5 pb-6 sm:pb-8">
          <div className="flex max-w-xl flex-col items-start gap-3 rounded-card border border-border bg-card p-4 text-card-foreground sm:flex-row sm:items-center sm:gap-5 sm:p-5">
            <p className="text-sm sm:text-body">
              Scroll this panel. When a patient cancels, Harbor offers the slot to the next person on the waiting list.
            </p>
            <a
              href="#waiting-list"
              className="inline-flex h-10 shrink-0 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              See how
            </a>
          </div>
        </div>
      </PartingHeadline>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-body text-muted-foreground">Clinics on Harbor fill most cancelled slots the same day.</p>
      </div>
    </ScrollBox>
  )
}
