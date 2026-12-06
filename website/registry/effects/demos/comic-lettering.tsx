import * as React from "react"

import { ComicLettering, type ComicLetteringProps } from "../comic-lettering"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[22rem] w-[min(44rem,90%)] -translate-x-1/2 -translate-y-[55%] rounded-full bg-primary/25 blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 h-[9rem] w-[min(22rem,50%)] translate-x-[10%] translate-y-[10%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

export default function Demo({ thumb, ...props }: ComicLetteringProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <Backlight />
        <ComicLettering
          as="h2"
          className="relative max-w-[5.2em] text-[10.5rem] leading-[0.98] tracking-tight"
          {...props}
          repeat={props.repeat || 3.2}
        />
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
      <Backlight />
      <div className="relative max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor waiting list, 15:02</p>
        <ComicLettering as="h2" className="mt-5 text-[clamp(3rem,11vw,6.5rem)] leading-[1] tracking-tight" {...props} />
        <p className="mx-auto mt-7 max-w-[44ch] text-body text-muted-foreground">
          A patient cancelled at 14:58. The next person on the waiting list took the slot four minutes later. Point at the heading to see it land again.
        </p>
      </div>
    </div>
  )
}
