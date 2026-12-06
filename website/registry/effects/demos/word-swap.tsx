import * as React from "react"

import { WordSwap, type WordSwapProps } from "../word-swap"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[24rem] w-[min(44rem,90%)] -translate-x-1/2 -translate-y-[60%] rounded-full bg-primary/20 blur-[100px]" />
      <div className="absolute top-1/2 left-1/2 h-[10rem] w-[min(20rem,50%)] translate-x-[10%] translate-y-[20%] rounded-full bg-ring/10 blur-[90px]" />
    </div>
  )
}

export default function Demo({ thumb, ...props }: WordSwapProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <Backlight />
        <h2 className="relative text-[5.75rem] leading-[1.18] font-pack-display tracking-display">
          <span className="block">Harbor sends</span>
          <WordSwap {...props} interval={1.7} />
        </h2>
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
      <Backlight />
      <div className="relative max-w-4xl">
        <p className="text-sm text-muted-foreground">Harbor messages</p>
        {/* On a narrow screen the changing word has a line to itself, so the lines never re-break. */}
        <h2 className="mt-4 text-display leading-[1.2] font-pack-display tracking-display">
          <span className="block lg:inline">Harbor sends</span> <WordSwap {...props} />{" "}
          <span className="block lg:inline">for you</span>
        </h2>
        <p className="mx-auto mt-6 max-w-[46ch] text-body text-muted-foreground">
          Each one goes out by text at the right moment, written in your clinic&rsquo;s own words.
        </p>
        <a href="#messages" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_0.5rem_2rem_-0.5rem_color-mix(in_oklab,var(--primary)_70%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Read the messages
        </a>
      </div>
    </div>
  )
}
