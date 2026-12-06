import * as React from "react"

import { FlickerSquares, type FlickerSquaresProps } from "../flicker-squares"

export default function Demo({ thumb, ...props }: FlickerSquaresProps & { thumb?: boolean }) {
  if (thumb) {
    return (
      <FlickerSquares
        {...props}
        squareSize={(props.squareSize ?? 4) * 2.5}
        gap={(props.gap ?? 6) * 2}
        maxOpacity={Math.min(1, (props.maxOpacity ?? 0.6) * 1.6)}
        flicker={(props.flicker ?? 0.3) * 2}
        className="h-[630px]"
      />
    )
  }
  return (
    <FlickerSquares {...props} className="grid place-items-center px-6 py-20 text-center">
      <div className="max-w-xl">
        <p className="text-sm text-muted-foreground">Harbor waiting list</p>
        <h2 className="mt-4 text-display font-pack-display tracking-display text-balance">Every cancelled slot gets filled</h2>
        <p className="mx-auto mt-4 max-w-[42ch] text-body text-muted-foreground">
          When a patient cancels, the next person on the list gets a text. Move the pointer across the squares.
        </p>
        <a
          href="#start"
          className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_10px_40px_-10px_color-mix(in_oklab,var(--primary)_80%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Turn on the waiting list
        </a>
      </div>
    </FlickerSquares>
  )
}
