import * as React from "react"

import { ClickBurst, type ClickBurstHandle, type ClickBurstProps } from "../click-burst"

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const glow = "shadow-[0_0_0_1px_color-mix(in_oklab,var(--primary)_60%,var(--foreground)),0_14px_44px_-10px_color-mix(in_oklab,var(--primary)_85%,transparent)]"
const heart = "M10 16.5s-6-3.6-6-8a3.4 3.4 0 0 1 6-2.1 3.4 3.4 0 0 1 6 2.1c0 4.4-6 8-6 8z"
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// The card on the library page: nobody can click there, so the heart is
// pressed for them, over and over.
function Card(props: ClickBurstProps) {
  const handle = React.useRef<ClickBurstHandle>(null)
  const button = React.useRef<HTMLSpanElement>(null)
  const [liked, setLiked] = React.useState(false)
  React.useEffect(() => {
    if (still()) {
      setLiked(true)
      return
    }
    let off = 0
    const like = () => {
      const el = button.current
      if (!el || document.hidden) return
      setLiked(true)
      handle.current?.burstAround(el)
      el.animate([{ scale: 1 }, { scale: 0.86, offset: 0.2 }, { scale: 1.1, offset: 0.55 }, { scale: 1 }], { duration: 520, easing: "ease-out" })
      off = window.setTimeout(() => setLiked(false), 1050)
    }
    const first = window.setTimeout(like, 300)
    const again = window.setInterval(like, 1500)
    return () => {
      window.clearTimeout(first)
      window.clearTimeout(off)
      window.clearInterval(again)
    }
  }, [])
  return (
    <ClickBurst
      {...props}
      ref={handle}
      count={(props.count ?? 14) + 6}
      distance={(props.distance ?? 90) * 1.7}
      size={(props.size ?? 6) * 2}
      className="grid h-[630px] place-items-center bg-[radial-gradient(50%_50%_at_50%_50%,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)]"
    >
      <span
        ref={button}
        aria-hidden="true"
        className="grid size-48 place-items-center rounded-full border-2 border-input bg-card shadow-[0_24px_80px_-16px_color-mix(in_oklab,var(--primary)_80%,transparent)]"
      >
        <svg viewBox="0 0 20 20" className="size-24" strokeWidth="1.3" strokeLinejoin="round" style={{ fill: liked ? "var(--primary)" : "none", stroke: liked ? "var(--primary)" : "var(--foreground)" }}>
          <path d={heart} />
        </svg>
      </span>
    </ClickBurst>
  )
}

export default function Demo({ thumb, ...props }: ClickBurstProps & { thumb?: boolean }) {
  const handle = React.useRef<ClickBurstHandle>(null)
  const confirm = React.useRef<HTMLButtonElement>(null)
  const touched = React.useRef(false)
  const [saved, setSaved] = React.useState(false)

  // Until someone clicks, it fires by itself now and then (the component
  // ignores this with reduced motion).
  React.useEffect(() => {
    if (thumb) return
    const fire = () => {
      if (!confirm.current || touched.current || document.hidden) return
      handle.current?.burstAround(confirm.current)
    }
    const first = window.setTimeout(fire, 900)
    const again = window.setInterval(fire, 2800)
    return () => {
      window.clearTimeout(first)
      window.clearInterval(again)
    }
  }, [thumb])

  if (thumb) return <Card {...props} />

  const stop = () => {
    touched.current = true
  }

  return (
    <ClickBurst {...props} ref={handle} className="grid place-items-center px-6 py-16 text-center">
      <div className="max-w-xl" onPointerDown={stop} onKeyDown={stop}>
        <p className="text-sm text-muted-foreground">Thursday 14 March, 10:30, with Dr Lena Fischer</p>
        <h2 className="mt-3 text-title font-pack-heading text-balance">One tap and the visit is yours</h2>
        <p className="mx-auto mt-4 max-w-[40ch] text-body text-muted-foreground">Click anywhere, or press a button.</p>
        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <button ref={confirm} type="button" className={`inline-flex h-12 items-center rounded-button bg-primary px-6 text-sm font-medium text-primary-foreground ${glow} ${ring}`}>
            Confirm booking
          </button>
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => setSaved((on) => !on)}
            className={`inline-flex h-12 items-center gap-2 rounded-button border border-input bg-card px-5 text-sm font-medium text-foreground ${ring}`}
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
              <path d={heart} />
            </svg>
            {saved ? "Clinic saved" : "Save this clinic"}
          </button>
        </div>
      </div>
    </ClickBurst>
  )
}
