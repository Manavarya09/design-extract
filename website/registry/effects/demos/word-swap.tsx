import * as React from "react"

import { WordSwap, type WordSwapProps } from "../word-swap"

export default function Demo({ thumb, ...props }: WordSwapProps & { thumb?: boolean }) {
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <h2 className="relative text-[5.75rem] leading-[1.18] font-pack-display tracking-display">
          <span className="block">Harbor sends</span>
          <WordSwap {...props} interval={1.7} />
        </h2>
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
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
        <a href="#messages" className="mt-7 inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          Read the messages
        </a>
      </div>
    </div>
  )
}
