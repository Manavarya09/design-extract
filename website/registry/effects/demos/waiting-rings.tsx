// Written for this library by the designlang author; no third-party code.

import * as React from "react"

import { WaitingRings, type WaitingRingsProps } from "../waiting-rings"

type State = "waiting" | "done"

export default function Demo({ thumb, ...props }: WaitingRingsProps & { thumb?: boolean }) {
  const [state, setState] = React.useState<State>("waiting")

  // On a card nobody can press the button, so it changes by itself.
  React.useEffect(() => {
    if (!thumb || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = window.setTimeout(() => setState(state === "waiting" ? "done" : "waiting"), state === "waiting" ? 3200 : 2600)
    return () => window.clearTimeout(timer)
  }, [thumb, state])

  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden">
        <WaitingRings {...props} state={state} size={380} />
      </div>
    )
  }

  const done = state === "done"
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="grid w-full max-w-sm min-w-0 grid-cols-[minmax(0,1fr)] justify-items-center rounded-card border border-border bg-card px-6 pt-12 pb-8 text-center">
        <WaitingRings {...props} state={state} label="Waiting for your phone at the gate reader" doneLabel="Checked in" />
        <h2 className="mt-8 font-pack-heading text-title text-balance">{done ? "You are checked in" : "Hold your phone near the reader"}</h2>
        <p className="mt-2 min-h-[3rem] max-w-[32ch] text-sm text-muted-foreground">
          {done ? "That is four swims this month. Two more and the next one is free." : "Keep it there for a moment. The gate opens when the rings stop."}
        </p>
        <button
          type="button"
          onClick={() => setState(done ? "waiting" : "done")}
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {done ? "Back to waiting" : "Show the done state"}
        </button>
      </div>
    </div>
  )
}
