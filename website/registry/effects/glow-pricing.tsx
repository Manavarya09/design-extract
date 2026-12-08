"use client"

// designlang effects: Glow pricing.
// Written for the library; no third-party code.
// Three plans with a monthly or yearly switch. Switching rolls each price
// digit by digit, like an odometer, and shows what a year saves. The
// featured plan stands a little raised, with a slow light travelling along
// its one-pixel border. Each plan's features are ticked with check marks
// that draw themselves when the section comes into view, and a button opens
// a compact comparison table in place, its height easing open. With reduced
// motion the prices change at once, the light is a plain border and every
// check is already drawn.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, onThemeChange, useInView, useReducedMotion } from "./lib/fx"

export type Plan = {
  name: string
  blurb: string
  /** Price a seat each month, billed monthly. */
  monthly: number
  features: string[]
  cta: string
}

export type CompareRow = { label: string; values: [string | boolean, string | boolean, string | boolean] }

export type GlowPricingProps = {
  plans?: Plan[]
  compare?: CompareRow[]
  /** The plan that is raised and lit: 1, 2 or 3. */
  featured?: number
  /** Percent off when billed yearly. */
  discount?: number
  /** Laps of the border light: 1 is one lap every six seconds. */
  lightSpeed?: number
  /** Colour of the border light, the check marks and the saving. Any CSS colour. */
  accent?: string
  /** Open with yearly billing chosen. */
  startYearly?: boolean
  className?: string
}

export const TIDELINE_PLANS: Plan[] = [
  {
    name: "Hobby",
    blurb: "For a side project or your first service in production.",
    monthly: 19,
    features: ["5 GB of logs a day", "7-day retention", "Traces and metrics", "Slack and email alerts"],
    cta: "Start with Hobby",
  },
  {
    name: "Team",
    blurb: "For product teams who share on-call and ship every day.",
    monthly: 49,
    features: ["50 GB of logs a day", "30-day retention", "On-call schedules and escalations", "Deploy tracking from CI", "Incident timelines"],
    cta: "Start a 14-day trial",
  },
  {
    name: "Scale",
    blurb: "For platforms with hundreds of services and strict audits.",
    monthly: 129,
    features: ["Unlimited log volume", "400-day retention", "SSO, SCIM and audit log", "Private ingest endpoints", "A named support engineer"],
    cta: "Talk to an engineer",
  },
]

export const TIDELINE_COMPARE: CompareRow[] = [
  { label: "Logs a day", values: ["5 GB", "50 GB", "Unlimited"] },
  { label: "Retention", values: ["7 days", "30 days", "400 days"] },
  { label: "Trace sampling", values: ["Head", "Tail-based", "Tail-based"] },
  { label: "Alert routes", values: ["10", "Unlimited", "Unlimited"] },
  { label: "On-call schedules", values: [false, true, true] },
  { label: "Deploy tracking", values: [false, true, true] },
  { label: "SSO and SCIM", values: [false, false, true] },
  { label: "Audit log", values: [false, false, true] },
  { label: "Support", values: ["Community", "Next working day", "Within an hour"] },
]

const KEYFRAMES =
  "@media (prefers-reduced-motion: no-preference){" +
  "@keyframes fx-gp-run{to{stroke-dashoffset:-1}}" +
  "@keyframes fx-gp-check{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}" +
  "}"

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

// ---------------------------------------------------------------------------
// One price, its digits on rolling strips.

function Odometer({ value, slots, reduced }: { value: number; slots: number; reduced: boolean }) {
  const digits = String(Math.max(0, Math.round(value))).padStart(slots, " ").split("")
  return (
    <span aria-hidden="true" className="inline-flex tabular-nums">
      {digits.map((d, i) => {
        const blank = d === " "
        const n = blank ? 0 : Number(d)
        const delay = (slots - 1 - i) * 70
        return (
          <span
            key={i}
            className="relative inline-block h-[1.08em] overflow-hidden"
            style={{
              width: blank ? 0 : "1ch",
              opacity: blank ? 0 : 1,
              transition: reduced ? "none" : `width 500ms ${EASE}, opacity 300ms ease`,
            }}
          >
            <span
              className="absolute top-0 left-0 flex flex-col"
              style={{
                transform: `translateY(${-n * 1.08}em)`,
                transition: reduced ? "none" : `transform 900ms ${EASE} ${delay}ms`,
              }}
            >
              {Array.from({ length: 10 }, (_, k) => (
                <span key={k} className="block h-[1.08em] leading-[1.08em]">
                  {k}
                </span>
              ))}
            </span>
          </span>
        )
      })}
    </span>
  )
}

// ---------------------------------------------------------------------------
// A light travelling along the card's border: dashes on an SVG outline with
// the card's own size and corner radius, so it keeps one speed at any shape.

function BorderLight({ target, speed, color }: { target: React.RefObject<HTMLElement | null>; speed: number; color: string }) {
  const [box, setBox] = React.useState<{ w: number; h: number; r: number } | null>(null)
  React.useEffect(() => {
    const el = target.current
    if (!el) return
    const measure = () => {
      const w = el.offsetWidth
      const h = el.offsetHeight
      const raw = getComputedStyle(el).borderTopLeftRadius
      const r = clamp(raw.includes("%") ? (parseFloat(raw) / 100) * w : parseFloat(raw) || 0, 0, Math.min(w, h) / 2)
      setBox((old) => (old && old.w === w && old.h === h && old.r === r ? old : { w, h, r }))
    }
    measure()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    resize?.observe(el)
    const undoTheme = onThemeChange(measure)
    return () => {
      resize?.disconnect()
      undoTheme()
    }
  }, [target])
  if (!box) return null
  const run = 0.3
  const shape = {
    x: 0.5,
    y: 0.5,
    width: Math.max(0, box.w - 1),
    height: Math.max(0, box.h - 1),
    rx: Math.max(0, box.r - 0.5),
    pathLength: 1,
    fill: "none",
  }
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute overflow-visible motion-reduce:hidden"
      width={box.w}
      height={box.h}
      style={{ left: -1, top: -1 }}
    >
      <g style={{ animation: `fx-gp-run ${(6 / Math.max(speed, 0.05)).toFixed(2)}s linear infinite` }} strokeWidth={1.25}>
        {Array.from({ length: 10 }, (_, i) => {
          const part = (run * (i + 1)) / 10
          return <rect key={i} {...shape} style={{ stroke: color }} opacity={0.2} strokeDasharray={`0 ${run - part} ${part} ${1 - run}`} />
        })}
        <rect {...shape} style={{ stroke: color }} strokeWidth={1.75} strokeDasharray={`0 ${run - 0.02} 0.02 ${1 - run}`} />
      </g>
    </svg>
  )
}

// A plan's features, ticked as the list comes into view.
function Features({ items, delay, reduced, color }: { items: string[]; delay: number; reduced: boolean; color: string }) {
  const ref = React.useRef<HTMLUListElement>(null)
  const seen = useInView(ref, { once: true, amount: 0.4 })
  return (
    <ul ref={ref} className="relative mt-7 grid gap-3 border-t border-border pt-7 text-sm">
      {items.map((feature, f) => (
        <li key={feature} className="flex items-start gap-3">
          <Check go={seen} delay={delay + f * 90} reduced={reduced} color={color} />
          {feature}
        </li>
      ))}
    </ul>
  )
}

// A check mark that draws itself once `go` is true.
function Check({ go, delay, reduced, color }: { go: boolean; delay: number; reduced: boolean; color: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className="mt-0.5 size-4 shrink-0" fill="none" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="7.25" style={{ stroke: "var(--border)" }} strokeWidth={1} />
      <path
        d="M4.8 8.3l2.2 2.1 4.3-4.6"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={reduced || go ? 0 : 1}
        style={{
          stroke: color,
          animation: go && !reduced ? `fx-gp-check 520ms ${EASE} ${delay}ms both` : "none",
        }}
      />
    </svg>
  )
}

function Cell({ value }: { value: string | boolean }) {
  if (value === true)
    return (
      <>
        <svg viewBox="0 0 16 16" aria-hidden="true" className="mx-auto size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.4l3 2.8 6-6.4" />
        </svg>
        <span className="sr-only">Included</span>
      </>
    )
  if (value === false)
    return (
      <>
        <span aria-hidden="true" className="mx-auto block h-px w-3 bg-border" />
        <span className="sr-only">Not included</span>
      </>
    )
  return <>{value}</>
}

// ---------------------------------------------------------------------------

export function GlowPricing({
  plans = TIDELINE_PLANS,
  compare = TIDELINE_COMPARE,
  featured = 2,
  discount = 20,
  lightSpeed = 1,
  accent = "var(--primary)",
  startYearly = false,
  className,
}: GlowPricingProps) {
  const root = React.useRef<HTMLElement>(null)
  const lit = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const name = React.useId()
  const tableId = React.useId()
  const [yearly, setYearly] = React.useState(startYearly)
  const [open, setOpen] = React.useState(false)
  React.useEffect(() => setYearly(startYearly), [startYearly])

  const off = clamp(discount, 0, 90) / 100
  const pick = clamp(Math.round(featured), 1, 3) - 1
  const yearlyPrice = (m: number) => Math.round(m * (1 - off))
  const shown = plans.slice(0, 3)

  const option = (value: boolean, label: string) => (
    <label
      className={cn(
        "relative z-10 flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring transition-colors motion-reduce:transition-none",
        yearly === value ? "text-foreground" : "text-muted-foreground hover:text-foreground"
      )}
    >
      <input type="radio" name={name} className="sr-only" checked={yearly === value} onChange={() => setYearly(value)} />
      {label}
    </label>
  )

  return (
    <section ref={root} className={cn("relative bg-background text-foreground", className)}>
      <style>{KEYFRAMES}</style>
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-24">
        <div className="flex flex-col items-start gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Pricing</p>
            <h2 className="mt-3 max-w-[16ch] text-title font-pack-display tracking-display text-balance">Pay for the signal, not the noise.</h2>
            <p className="mt-4 max-w-[52ch] text-sm leading-relaxed text-muted-foreground sm:text-base">
              Every plan includes traces, metrics and deploy markers, and starts with a 14-day trial. No per-host fees, ever.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <fieldset className="relative grid grid-cols-2 rounded-full border border-border bg-muted p-1">
              <legend className="sr-only">Billing period</legend>
              <span
                aria-hidden="true"
                className="absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full border border-border bg-background"
                style={{
                  transform: yearly ? "translateX(100%)" : "none",
                  transition: reduced ? "none" : `transform 420ms ${EASE}`,
                }}
              />
              {option(false, "Monthly")}
              {option(true, "Yearly")}
            </fieldset>
            {off > 0 ? (
              <span
                className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1.5 text-xs font-medium"
                style={{
                  opacity: yearly ? 1 : 0.55,
                  transition: reduced ? "none" : "opacity 300ms ease",
                }}
              >
                <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: accent }} />
                Save {Math.round(off * 100)}% yearly
              </span>
            ) : null}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">
          {yearly ? `Prices shown billed yearly${off > 0 ? `, ${Math.round(off * 100)}% less` : ""}.` : "Prices shown billed monthly."}
        </p>

        <div className="mt-12 grid gap-4 sm:mt-16 lg:grid-cols-3 lg:items-start lg:gap-5">
          {shown.map((plan, i) => {
            const isFeatured = i === pick
            const price = yearly ? yearlyPrice(plan.monthly) : plan.monthly
            const slots = String(plan.monthly).length
            const saving = (plan.monthly - yearlyPrice(plan.monthly)) * 12
            return (
              <div
                key={plan.name}
                ref={isFeatured ? lit : undefined}
                className={cn(
                  "relative flex flex-col overflow-visible rounded-card border border-border p-6 sm:p-8 transition-[translate,background-color] duration-500 motion-reduce:transition-none",
                  isFeatured ? "bg-card lg:-translate-y-3" : "bg-background"
                )}
              >
                {isFeatured ? (
                  <>
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[inherit]"
                      style={{ background: `radial-gradient(120% 60% at 50% 0%, color-mix(in oklab, ${accent} 12%, transparent), transparent 70%)` }}
                    />
                    {reduced ? null : <BorderLight key={pick} target={lit} speed={lightSpeed} color={accent} />}
                  </>
                ) : null}
                <div className="relative flex items-center justify-between gap-3">
                  <h3 className="text-base font-pack-heading">{plan.name}</h3>
                  {isFeatured ? (
                    <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground">Most teams pick this</span>
                  ) : null}
                </div>
                <p className="relative mt-2 min-h-[2.5rem] text-sm text-muted-foreground">{plan.blurb}</p>
                <p className="relative mt-6 flex items-end gap-2">
                  <span className="sr-only">
                    ${price} a seat each month{yearly ? ", billed yearly" : ""}
                  </span>
                  <span aria-hidden="true" className="flex items-start text-[3.25rem] leading-none font-pack-display tracking-display">
                    <span className="mt-[0.12em] mr-1 text-[0.45em] text-muted-foreground">$</span>
                    <Odometer value={price} slots={slots} reduced={reduced} />
                  </span>
                  <span aria-hidden="true" className="pb-1.5 text-sm text-muted-foreground">
                    a seat / month
                  </span>
                </p>
                <p className="relative mt-2 h-5 text-xs text-muted-foreground">
                  {yearly && saving > 0 ? `Billed yearly, saves $${saving} a seat each year` : "Billed monthly, cancel any time"}
                </p>
                <button
                  type="button"
                  className={cn(
                    "relative mt-6 inline-flex h-11 w-full items-center justify-center rounded-button px-5 text-sm font-medium transition-colors motion-reduce:transition-none",
                    focusRing,
                    isFeatured ? "bg-primary text-primary-foreground hover:opacity-90" : "border border-border bg-background hover:bg-muted"
                  )}
                >
                  {plan.cta}
                </button>
                <Features items={plan.features} delay={200 + i * 120} reduced={reduced} color={accent} />
              </div>
            )
          })}
        </div>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={tableId}
            onClick={() => setOpen((o) => !o)}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-button border border-border bg-background px-4 text-sm font-medium hover:bg-muted transition-colors motion-reduce:transition-none",
              focusRing
            )}
          >
            {open ? "Hide the comparison" : "Compare all features"}
            <svg
              viewBox="0 0 12 12"
              aria-hidden="true"
              className="size-3"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transform: open ? "rotate(180deg)" : "none", transition: reduced ? "none" : `transform 400ms ${EASE}` }}
            >
              <path d="M2.5 4.5 6 8l3.5-3.5" />
            </svg>
          </button>
        </div>

        <div
          id={tableId}
          inert={!open}
          className="grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none"
          style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
        >
          <div className="relative min-h-0 overflow-hidden">
            <div className="relative mt-8 overflow-x-auto rounded-card border border-border bg-card">
              <table className="w-full min-w-[30rem] text-left text-sm">
                <caption className="sr-only">Every Tideline plan, feature by feature</caption>
                <thead>
                  <tr className="border-b border-border">
                    <th scope="col" className="px-4 py-3 font-medium text-muted-foreground sm:px-6">
                      Feature
                    </th>
                    {shown.map((plan, i) => (
                      <th key={plan.name} scope="col" className={cn("px-3 py-3 text-center font-medium sm:px-6", i === pick && "bg-muted")}>
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compare.map((row) => (
                    <tr key={row.label} className="border-b border-border last:border-b-0">
                      <th scope="row" className="px-4 py-2.5 font-normal text-muted-foreground sm:px-6">
                        {row.label}
                      </th>
                      {row.values.map((v, i) => (
                        <td key={i} className={cn("px-3 py-2.5 text-center sm:px-6", i === pick && "bg-muted")}>
                          <Cell value={v} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
