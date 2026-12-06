import * as React from "react"

import { FlipCounter, type FlipCounterProps } from "../flip-counter"

const COPY = {
  value: ["Appointments booked through Harbor today", "Use the buttons to change the number."],
  countdown: ["We are holding your slot", "Thursday 09:40 with Dr Okafor. Confirm before the time runs out."],
  clock: ["Front desk time", "Every room in the clinic shows the same clock."],
}

const button =
  "inline-flex h-10 cursor-pointer items-center rounded-button border border-input px-4 text-sm font-medium text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function Demo(props: FlipCounterProps & { thumb?: boolean }) {
  const { thumb, ...rest } = props
  const mode = rest.mode || "value"
  const [value, setValue] = React.useState(1284)
  const [touched, setTouched] = React.useState(false)

  const change = (by: number) => {
    setTouched(true)
    setValue((v) => Math.max(0, v + by))
  }
  const [title, line] = COPY[mode]

  if (thumb) {
    return (
      <div className="grid place-items-center overflow-hidden px-10">
        <FlipCounter {...rest} value={12847} minDigits={5} size={mode === "value" ? 156 : 124} label={title} autoplay />
      </div>
    )
  }

  return (
    <div className="grid place-items-center px-6 py-16 text-center">
      <div className="w-full max-w-2xl min-w-0">
        <p className="text-sm text-muted-foreground">Harbor</p>
        <h2 className="mt-2 mb-8 text-title font-pack-display tracking-display text-balance">{title}</h2>
        <FlipCounter {...rest} value={value} announce={touched} label={title} autoplay={!touched} />
        <p className="mx-auto mt-8 max-w-[44ch] text-sm text-muted-foreground">{line}</p>
        {mode === "value" ? (
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button type="button" className={button} aria-label="Take one away" onClick={() => change(-1)}>
              − 1
            </button>
            <button type="button" className={button} aria-label="Add one" onClick={() => change(1)}>
              + 1
            </button>
            <button type="button" className={button} aria-label="Add thirty-seven" onClick={() => change(37)}>
              + 37
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
