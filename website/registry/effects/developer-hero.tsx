"use client"

// designlang effects: Developer hero.
// Written for the library; no third-party code.
// A hero for a developer tool: the headline and lede on one side, and on the
// other a code window with a tab for each language, the install command with
// a copy button, and a short snippet that types itself in theme colours with
// a caret. When it finishes, a small "event received" card slides in below
// the window. Changing tab types the new snippet. Screen readers get the
// whole snippet at once. With reduced motion the snippet and the card are
// simply there.

import * as React from "react"

import { cn } from "@/lib/utils"

import { seeded, useInView, useReducedMotion } from "./lib/fx"

type Lang = "node" | "python" | "go"

const LANGS: { id: Lang; label: string; install: string; file: string; code: string }[] = [
  {
    id: "node",
    label: "Node",
    install: "npm install @tideline/sdk",
    file: "server.ts",
    code: [
      // The quotes are escaped so the import checker does not read this line as one of ours.
      "import { Tideline } from \x22@tideline/sdk\x22",
      "",
      'const tl = new Tideline({ service: "checkout-api" })',
      "",
      'app.post("/orders", tl.trace(async (req, res) => {',
      "  const order = await createOrder(req.body)",
      '  tl.event("checkout.completed", { orderId: order.id })',
      "}))",
    ].join("\n"),
  },
  {
    id: "python",
    label: "Python",
    install: "pip install tideline",
    file: "app.py",
    code: [
      "from tideline import Tideline",
      'tl = Tideline(service="checkout-api")',
      "",
      '@app.post("/orders")',
      "@tl.trace",
      "def create(order: Order):",
      "    saved = orders.create(order)",
      '    tl.event("checkout.completed", order_id=saved.id)',
    ].join("\n"),
  },
  {
    id: "go",
    label: "Go",
    install: "go get github.com/tideline/tideline-go",
    file: "main.go",
    code: [
      'import "github.com/tideline/tideline-go"',
      "",
      'tl := tideline.New(tideline.Service("checkout-api"))',
      "",
      'http.Handle("/orders", tl.Trace(func(w http.ResponseWriter, r *http.Request) {',
      "\torder := createOrder(r)",
      '\ttl.Event(r.Context(), "checkout.completed", order.ID)',
      "}))",
    ].join("\n"),
  },
]

const KEYWORDS: Record<Lang, string[]> = {
  node: ["import", "from", "const", "new", "async", "await", "return"],
  python: ["from", "import", "def", "return"],
  go: ["import", "func", "return", "package"],
}

type Kind = "kw" | "str" | "fn" | "type" | "dec" | "punct" | "plain" | "space"
type Token = { kind: Kind; text: string; at: number }

// A small highlighter: enough for these snippets, nothing more.
function tokenize(code: string, lang: Lang): Token[][] {
  const words = KEYWORDS[lang]
  let at = 0
  return code.split("\n").map((line) => {
    const out: Token[] = []
    const re = /("[^"]*"|@[\w.]+|[A-Za-z_]\w*|\s+|.)/g
    let match: RegExpExecArray | null
    while ((match = re.exec(line))) {
      const text = match[0]
      const next = line[match.index + text.length]
      let kind: Kind = "plain"
      if (text.startsWith('"')) kind = "str"
      else if (text.startsWith("@")) kind = "dec"
      else if (/^\s+$/.test(text)) kind = "space"
      else if (words.includes(text)) kind = "kw"
      else if (/^[A-Za-z_]/.test(text) && next === "(") kind = "fn"
      else if (/^[A-Z]/.test(text)) kind = "type"
      else if (!/^\w/.test(text)) kind = "punct"
      out.push({ kind, text, at })
      at += text.length
    }
    at += 1
    return out
  })
}

function Colored({ token, text, accent }: { token: Token; text: string; accent: string }) {
  switch (token.kind) {
    case "kw":
      return <span style={{ color: `color-mix(in oklab, ${accent} 72%, var(--foreground))` }}>{text}</span>
    case "str":
      return <span className="text-ring">{text}</span>
    case "dec":
      return <span className="text-ring">{text}</span>
    case "fn":
      return <span className="font-medium text-foreground">{text}</span>
    case "type":
      return <span className="font-medium text-foreground">{text}</span>
    case "punct":
      return <span className="text-muted-foreground">{text}</span>
    default:
      return <span className="text-foreground/85">{text}</span>
  }
}

export type DeveloperHeroProps = {
  /** Characters typed a second. */
  speed?: number
  /** The language tab open at the start. */
  tab?: Lang
  /** Show the "event received" card once the snippet is typed. */
  toast?: boolean
  /** Frosted glass over a soft light, or a plain solid panel. */
  windowStyle?: "glass" | "solid"
  /** The colour of the caret, keywords, the active tab and the live dot. Any CSS colour. */
  accent?: string
  className?: string
}

export function DeveloperHero({
  speed = 45,
  tab = "node",
  toast = true,
  windowStyle = "glass",
  accent = "var(--primary)",
  className,
}: DeveloperHeroProps) {
  const reduced = useReducedMotion()
  const win = React.useRef<HTMLDivElement>(null)
  const caret = React.useRef<HTMLSpanElement>(null)
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([])
  const copiedTimer = React.useRef(0)
  const commandRef = React.useRef<HTMLElement>(null)
  const inView = useInView(win, { amount: 0.3 })
  const id = React.useId()

  const [active, setActive] = React.useState<Lang>(tab)
  const [count, setCount] = React.useState(0)
  const [arrived, setArrived] = React.useState(false)
  const [copied, setCopied] = React.useState<"" | "copied" | "selected">("")

  const lang = LANGS.find((l) => l.id === active) || LANGS[0]
  const lines = React.useMemo(() => tokenize(lang.code, lang.id), [lang])
  // Where each line starts and ends in the whole snippet.
  const edges = React.useMemo(() => {
    let at = 0
    return lang.code.split("\n").map((line) => {
      const edge: [number, number] = [at, at + line.length]
      at += line.length + 1
      return edge
    })
  }, [lang])
  const total = lang.code.length
  const shown = reduced ? total : Math.min(count, total)
  const done = shown >= total

  const choose = React.useCallback((next: Lang) => {
    setActive(next)
    setCount(0)
    setArrived(false)
  }, [])

  React.useEffect(() => {
    choose(tab)
  }, [tab, choose])

  // Typing: one timer at a time, uneven like a person, slower at line ends.
  React.useEffect(() => {
    if (reduced || !inView || count >= total) return
    const per = 1000 / Math.max(speed, 1)
    const random = seeded(count * 31 + total)
    const char = lang.code[count]
    const wait = char === "\n" ? per * 5 : per * (0.55 + random() * 0.9)
    const step = speed > 70 ? 2 : 1
    const timer = window.setTimeout(() => setCount((n) => Math.min(total, n + step)), count === 0 ? 450 : wait)
    return () => window.clearTimeout(timer)
  }, [reduced, inView, count, total, speed, lang])

  // The event card, a moment after the last key.
  React.useEffect(() => {
    if (reduced || !toast || !done || arrived) return
    const timer = window.setTimeout(() => setArrived(true), 550)
    return () => window.clearTimeout(timer)
  }, [reduced, toast, done, arrived])

  // The caret blinks once the typing has stopped.
  React.useEffect(() => {
    const el = caret.current
    if (!el || reduced || !done || typeof el.animate !== "function") return
    const blink = el.animate(
      [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.55 }, { opacity: 0, offset: 0.92 }, { opacity: 1 }],
      { duration: 1100, iterations: Infinity }
    )
    return () => blink.cancel()
  }, [reduced, done, active])

  React.useEffect(() => () => window.clearTimeout(copiedTimer.current), [])

  const copy = async () => {
    window.clearTimeout(copiedTimer.current)
    try {
      await navigator.clipboard.writeText(lang.install)
      setCopied("copied")
    } catch {
      // No clipboard here (a frame without permission): select the text instead.
      const node = commandRef.current
      const selection = window.getSelection()
      if (node && selection) {
        const range = document.createRange()
        range.selectNodeContents(node)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setCopied("selected")
    }
    copiedTimer.current = window.setTimeout(() => setCopied(""), 1800)
  }

  const onTabKey = (event: React.KeyboardEvent<HTMLButtonElement>, i: number) => {
    let next = -1
    if (event.key === "ArrowRight") next = (i + 1) % LANGS.length
    else if (event.key === "ArrowLeft") next = (i - 1 + LANGS.length) % LANGS.length
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = LANGS.length - 1
    if (next < 0) return
    event.preventDefault()
    choose(LANGS[next].id)
    tabs.current[next]?.focus()
  }

  // The pointer lights the window from where it is. Cheap: two variables.
  const onWindowPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return
    const el = event.currentTarget
    const box = el.getBoundingClientRect()
    el.style.setProperty("--fx-mx", `${(event.clientX - box.left).toFixed(0)}px`)
    el.style.setProperty("--fx-my", `${(event.clientY - box.top).toFixed(0)}px`)
  }

  const glass = windowStyle !== "solid"
  const showToast = toast && (reduced ? true : arrived)

  return (
    <section className={cn("relative overflow-hidden bg-background px-6 py-16 text-foreground sm:px-10 sm:py-24", className)}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-16">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: accent }} />
            Tideline SDK 4.2 · now with deploy tracking
          </p>
          <h1 className="mt-6 max-w-[14ch] text-[clamp(2.5rem,5.6vw,4.5rem)] leading-[0.98] font-pack-display tracking-[-0.045em] text-balance">
            Every log, trace and deploy. One import.
          </h1>
          <p className="mt-6 max-w-[48ch] text-body text-muted-foreground">
            The SDK instruments your service in under a minute. Requests, errors and deploys stream in with their context attached, so the first alert already says what changed.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <a
              href="#quickstart"
              className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Read the quickstart
            </a>
            <a
              href="#sdk-source"
              className="rounded-sm text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Browse the SDK source
            </a>
          </div>
          <p className="mt-10 text-xs text-muted-foreground">Open source under MIT · 38 kB gzipped · OpenTelemetry compatible</p>
        </div>

        <div className="relative min-w-0">
          {glass ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-10 -z-0 opacity-70 blur-3xl"
              style={{ background: `radial-gradient(60% 55% at 60% 40%, color-mix(in oklab, ${accent} 30%, transparent), transparent 70%), radial-gradient(40% 40% at 20% 85%, color-mix(in oklab, var(--ring) 22%, transparent), transparent 70%)` }}
            />
          ) : null}

          <div
            ref={win}
            onPointerMove={onWindowPointer}
            className={cn(
              "relative overflow-hidden rounded-card border border-border",
              glass ? "bg-card/60 backdrop-blur-xl" : "bg-card"
            )}
            style={{ ["--fx-mx" as string]: "70%", ["--fx-my" as string]: "0px" } as React.CSSProperties}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: "radial-gradient(420px circle at var(--fx-mx) var(--fx-my), color-mix(in oklab, var(--foreground) 6%, transparent), transparent 70%)" }}
            />
            <div className="relative flex items-center gap-3 border-b border-border px-4">
              <span aria-hidden="true" className="flex gap-1.5 py-3.5">
                <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                <span className="size-2.5 rounded-full bg-muted-foreground/30" />
                <span className="size-2.5 rounded-full bg-muted-foreground/30" />
              </span>
              <div role="tablist" aria-label="Language" className="flex min-w-0 items-stretch self-stretch">
                {LANGS.map((l, i) => {
                  const on = l.id === active
                  return (
                    <button
                      key={l.id}
                      ref={(node) => {
                        tabs.current[i] = node
                      }}
                      type="button"
                      role="tab"
                      id={`${id}-tab-${l.id}`}
                      aria-selected={on}
                      aria-controls={`${id}-panel`}
                      tabIndex={on ? 0 : -1}
                      onClick={() => on || choose(l.id)}
                      onKeyDown={(event) => onTabKey(event, i)}
                      className={cn(
                        "relative px-3 text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        on ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {l.label}
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3 -bottom-px h-px transition-opacity duration-300 motion-reduce:transition-none"
                        style={{ background: accent, opacity: on ? 1 : 0 }}
                      />
                    </button>
                  )
                })}
              </div>
              <span className="ml-auto hidden font-mono text-xs text-muted-foreground sm:inline">{lang.file}</span>
            </div>

            <div className="relative flex items-center gap-3 border-b border-border bg-muted/40 px-4 py-2.5 font-mono text-[13px]">
              <span aria-hidden="true" className="text-muted-foreground">$</span>
              <code ref={commandRef} className="min-w-0 flex-1 truncate text-foreground">{lang.install}</code>
              <button
                type="button"
                onClick={copy}
                aria-label={copied === "copied" ? "Copied" : `Copy the install command: ${lang.install}`}
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-button border border-border bg-background px-2.5 font-sans text-xs text-foreground hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {copied === "copied" ? (
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg>
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h.5" /></svg>
                )}
                {copied === "copied" ? "Copied" : copied === "selected" ? "Selected" : "Copy"}
              </button>
              <span role="status" className="sr-only">
                {copied === "copied" ? "Install command copied" : copied === "selected" ? "Install command selected; press Command or Control C to copy" : ""}
              </span>
            </div>

            <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${active}`} className="relative">
              <pre className="sr-only">{lang.code}</pre>
              <div aria-hidden="true" className="overflow-x-auto px-4 py-5 font-mono text-[12.5px] leading-6 sm:text-[13px] [tab-size:4]">
                <div className="grid w-max min-w-full">
                  {/* The finished snippet, unseen, holds the size so nothing moves. */}
                  <pre className="invisible col-start-1 row-start-1">
                    {lines.map((line, i) => (
                      <div key={i} className="flex">
                        <span className="w-8 shrink-0 select-none">{i + 1}</span>
                        <span>{line.map((t) => t.text).join("") || " "}</span>
                      </div>
                    ))}
                  </pre>
                  <pre className="col-start-1 row-start-1">
                    {lines.map((line, i) => {
                      const caretHere = shown >= edges[i][0] && shown <= edges[i][1]
                      return (
                        <div key={i} className="flex">
                          <span className={cn("w-8 shrink-0 select-none", shown >= edges[i][0] ? "text-muted-foreground/60" : "text-transparent")}>{i + 1}</span>
                          <span>
                            {line.map((token, k) => {
                              const visible = Math.max(0, Math.min(token.text.length, shown - token.at))
                              if (!visible) return null
                              return <Colored key={k} token={token} text={token.text.slice(0, visible)} accent={accent} />
                            })}
                            {caretHere ? (
                              <span
                                ref={caret}
                                className="ml-px inline-block h-[1.15em] w-[2px] translate-y-[0.2em] rounded-full"
                                style={{ background: accent }}
                              />
                            ) : null}
                          </span>
                        </div>
                      )
                    })}
                  </pre>
                </div>
              </div>
            </div>
          </div>

          <div
            aria-hidden={!showToast}
            className={cn(
              "relative mt-4 ml-auto flex w-full max-w-sm items-center gap-3 rounded-card border border-border bg-card px-4 py-3 text-sm transition-[opacity,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              showToast ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            )}
          >
            <span aria-hidden="true" className="relative grid size-2.5 shrink-0 place-items-center">
              <span className="absolute inset-0 rounded-full opacity-40 motion-safe:animate-ping" style={{ background: accent }} />
              <span className="size-2 rounded-full" style={{ background: accent }} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Event received</span>
              <span className="block truncate font-mono text-xs text-muted-foreground">checkout.completed · checkout-api · 38 ms</span>
            </span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">just now</span>
          </div>
        </div>
      </div>
    </section>
  )
}
