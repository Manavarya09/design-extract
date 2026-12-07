import * as React from "react"

import { ComicLettering, type ComicLetteringProps } from "../comic-lettering"

export default function Demo({ thumb, ...props }: ComicLetteringProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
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
