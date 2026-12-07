import * as React from "react"

import { SpringInCss, type SpringInCssProps } from "../spring-in-css"
import { springAt, springEasing, springRest, useSpring } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage } from "./_harbor"

// The markers' journey ends this far along the rail, so an overshoot has room to show.
const END = 0.84
const TRAVEL = `calc((100cqw - 100% - 10px) * ${END})`
const RAIL = "relative mt-2 h-10 overflow-hidden rounded-full border border-border bg-muted [container-type:inline-size]"
const MARKER = "absolute top-[5px] left-[5px] size-7 rounded-full"

export default function Demo({ play, thumb, ...feel }: Partial<SpringInCssProps> & { play?: number; thumb?: boolean }) {
  const [moved, setMoved] = React.useState(false)
  usePlay(play, () => setMoved((m) => !m))
  const spring = { stiffness: feel.stiffness ?? 439, damping: feel.damping ?? 35.6 }
  const baked = springEasing(spring)

  // The real spring, for comparison: the kit's, which keeps its speed.
  const real = React.useRef<HTMLSpanElement>(null)
  const handle = useSpring([0], spring, ([p]) => {
    if (real.current) real.current.style.translate = `calc(${TRAVEL} * ${p.toFixed(4)}) 0px`
  }, { name: "move" })
  const before = React.useRef(moved)
  React.useEffect(() => {
    if (before.current === moved) return
    before.current = moved
    handle.to([moved ? 1 : 0])
  }, [moved, handle])

  const rest = springRest(spring) * 1000
  const every = Math.max(20, Math.ceil(rest / 40 / 10) * 10)
  const dots = Array.from({ length: Math.floor(rest / every) + 1 }, (_, i) => springAt(spring, 0, 1, 0, (i * every) / 1000)[0])
  const marks = (
    <>
      <span className="absolute inset-y-2 w-px bg-muted-foreground/60" style={{ left: `calc(19px + ${END} * (100% - 38px))` }} />
      {dots.map((p, i) => (
        <span key={i} className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${(p * END).toFixed(4)} * (100% - 38px))` }} />
      ))}
    </>
  )
  return (
    <Stage thumb={thumb} title="One spring, two ways" hint="Press the button twice, quickly. The CSS marker stalls as it turns.">
      <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
        <span>In CSS: linear(), {baked.duration}ms</span>
        <span>Loses its speed when interrupted</span>
      </div>
      <div aria-hidden="true" className={RAIL}>
        {marks}
        <SpringInCss {...feel} at={moved ? 1 : 0} distance={TRAVEL} className={`${MARKER} bg-primary`} />
      </div>
      <div className="mt-5 flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
        <span>
          In script: spring, {spring.stiffness} and {spring.damping}
        </span>
        <span>Keeps its speed</span>
      </div>
      <div aria-hidden="true" className={RAIL}>
        {marks}
        <span ref={real} className={`${MARKER} border-2 border-primary bg-background`} />
      </div>
      {thumb ? null : (
        <div className="mt-6 flex items-center justify-between gap-4">
          <p className="min-w-0 text-sm text-muted-foreground">Use the CSS one where nothing can interrupt it: a toast arriving, a panel opening.</p>
          <button type="button" data-motion-trigger="" aria-pressed={moved} className={`${BTN} shrink-0`} onClick={() => setMoved((m) => !m)}>
            Move
          </button>
        </div>
      )}
    </Stage>
  )
}
