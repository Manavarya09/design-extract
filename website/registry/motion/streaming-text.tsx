"use client"

// designlang motion: Streaming text.
// Written for the library; no third-party code.
// Text that is being generated, shown as it arrives. Give it the text so far;
// each time the text grows, the new part comes in as one piece with a short
// fade, however many words it holds. Nothing is animated letter by letter,
// and text that is already there never moves or fades again (pieces older
// than the last dozen are folded into plain text). The fade is a CSS
// transition from @starting-style. Screen readers are not read every piece:
// the visible text is hidden from them, and a status region is given the
// whole text once, when `done` is true. With reduced motion each piece is
// there at once or with a fade of 150ms or less.

import * as React from "react"

import { cn } from "@/lib/utils"

export type StreamingTextProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The text so far. It should only grow; a different text starts again. */
  text: string
  /** True when the text is complete: it is then given to screen readers. */
  done?: boolean
  /** Milliseconds each new piece takes to fade in. */
  duration?: number
  /** The curve of the fade, as CSS. */
  easing?: string
}

type Pieces = { full: string; settled: string; fresh: { id: number; text: string }[]; next: number }
const KEEP = 12

export function StreamingText({ text, done = false, duration = 200, easing = "ease-out", className, style, ...props }: StreamingTextProps) {
  // Text that is there from the start is simply there.
  const [pieces, setPieces] = React.useState<Pieces>(() => ({ full: text, settled: text, fresh: [], next: 0 }))
  if (pieces.full !== text) {
    const grew = text.startsWith(pieces.full)
    let settled = grew ? pieces.settled : ""
    const fresh = grew ? [...pieces.fresh] : []
    const added = grew ? text.slice(pieces.full.length) : text
    if (added) fresh.push({ id: pieces.next, text: added })
    while (fresh.length > KEEP) settled += fresh.shift()!.text
    setPieces({ full: text, settled, fresh, next: pieces.next + 1 })
  }

  return (
    <div {...props} aria-busy={!done} className={className}>
      <p
        aria-hidden="true"
        data-motion-track=""
        style={{ "--mo-duration": `${duration}ms`, "--mo-easing": easing, ...style } as React.CSSProperties}
        className="whitespace-pre-wrap"
      >
        {pieces.settled}
        {pieces.fresh.map((piece) => (
          <span key={piece.id} className={cn("transition-[opacity] duration-(--mo-duration) ease-(--mo-easing) starting:opacity-0", "motion-reduce:duration-[min(var(--mo-duration),150ms)]")}>
            {piece.text}
          </span>
        ))}
      </p>
      <p role="status" className="sr-only">
        {done ? text : ""}
      </p>
    </div>
  )
}
