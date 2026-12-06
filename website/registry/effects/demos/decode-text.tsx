import * as React from "react"

import { DecodeText, type DecodeTextProps } from "../decode-text"

// Soft light behind the scene: decoration only.
function Backlight() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute top-1/2 left-1/2 h-[22rem] w-[min(42rem,90%)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/20 blur-[100px]" />
    </div>
  )
}

export default function Demo({ thumb, ...props }: DecodeTextProps & { thumb?: boolean }) {
  // On a card the line runs again every few seconds.
  const [run, setRun] = React.useState(0)
  React.useEffect(() => {
    if (!thumb) return
    const id = window.setInterval(() => setRun((n) => n + 1), 4200)
    return () => window.clearInterval(id)
  }, [thumb])
  if (thumb)
    return (
      <div className="relative grid place-items-center px-10 text-center">
        <Backlight />
        <DecodeText
          as="h2"
          className="relative text-[5.75rem] leading-[1.02] font-pack-display tracking-display text-balance [text-shadow:0_0_2.5rem_color-mix(in_oklab,var(--ring)_45%,transparent)]"
          {...props}
          key={run}
          color="var(--ring)"
          text="Booked. Confirmed. Done."
        />
      </div>
    )
  return (
    <div className="relative grid place-items-center px-6 py-16 text-center">
      <Backlight />
      <div className="relative max-w-3xl">
        <p className="text-sm text-muted-foreground">Harbor, release 4.2</p>
        <DecodeText
          as="h2"
          className="mt-4 text-display font-pack-display tracking-display text-balance"
          {...props}
        />
        <p className="mx-auto mt-5 max-w-[44ch] text-body text-muted-foreground">
          Reminders go out by text the day before. Patients confirm with one tap.
        </p>
      </div>
    </div>
  )
}
