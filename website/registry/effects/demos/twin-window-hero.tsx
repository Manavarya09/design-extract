import * as React from "react"

import { ScrollBox } from "../../preview/fx-host"
import { useFrame, useReducedMotion } from "../lib/fx"
import { TwinWindowHero, type TwinWindowHeroProps } from "../twin-window-hero"

// The card on the library page: only the hero, scrolled down and back by
// itself since nobody can scroll it there.
function Card(props: TwinWindowHeroProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useFrame(
    box,
    (time) => {
      const el = box.current
      if (!el) return
      const max = el.scrollHeight - el.clientHeight
      const wave = 0.5 - 0.5 * Math.cos((time + 0.9) * 0.7)
      el.scrollTop = max * Math.min(1, wave * 1.12)
    },
    !reduced
  )
  return (
    <div ref={box} className="h-[630px] w-full overflow-y-auto [scrollbar-width:none]">
      <TwinWindowHero {...props} length={2} />
    </div>
  )
}

export default function Demo({ thumb, ...props }: TwinWindowHeroProps & { thumb?: boolean }) {
  if (thumb) return <Card {...props} />
  return (
    <ScrollBox className="h-[36rem]" label="Harbor, online booking for clinics; scroll to open the picture">
      <TwinWindowHero
        {...props}
        intro={
          <>
            <p className="absolute left-5 top-5 text-sm font-medium sm:left-8 sm:top-7">Harbor</p>
            <p className="absolute bottom-5 left-5 max-w-[16ch] text-sm text-muted-foreground sm:bottom-8 sm:left-8 sm:text-body">
              Scroll this panel to open the picture.
            </p>
            <p className="absolute bottom-5 right-5 hidden max-w-[15ch] text-right font-pack-heading text-title leading-tight sm:bottom-8 sm:right-8 sm:block">
              Online booking for clinics.
            </p>
          </>
        }
      >
        <div className="flex flex-col gap-4 px-5 pb-6 sm:flex-row sm:items-end sm:justify-between sm:px-8 sm:pb-8">
          <div>
            <h2 className="font-pack-heading text-title text-balance">A full diary, without the phone calls</h2>
            <p className="mt-2 max-w-[42ch] text-sm text-muted-foreground sm:text-body">
              Patients book online, get a reminder by text, and the waiting list fills any slot that comes free.
            </p>
          </div>
          <a
            href="#trial"
            className="inline-flex h-11 shrink-0 items-center self-start rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:self-auto"
          >
            Start a trial
          </a>
        </div>
      </TwinWindowHero>
      <div className="mx-auto max-w-3xl px-6 py-16">
        <p className="text-body text-muted-foreground">Most clinics are taking bookings within a day of signing up.</p>
      </div>
    </ScrollBox>
  )
}
