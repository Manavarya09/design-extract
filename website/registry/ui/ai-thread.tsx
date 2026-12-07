"use client"

// designlang UI: AI thread.
// Written for the library; no third-party code. A conversation between a
// person and an assistant: user messages in bubbles, assistant replies as
// plain text with a mark, a reply that is still being written (a caret, and
// aria-busy until it ends), a foldable "Thought for 6s" step that lists what
// the assistant did, and actions under each reply: copy, regenerate, good
// and bad. Screen readers hear one message when a reply starts and the whole
// reply once it is finished, never every word as it arrives.

import * as React from "react"

import { cn } from "@/lib/utils"

export type ThreadReasoning = {
  /** The steps, in order: "Read 412 visits from April". */
  steps: string[]
  /** How long the thinking took, in seconds. */
  seconds: number
  /** Still thinking: the label says so and the seconds keep counting. */
  active?: boolean
}

export type ThreadMessage = {
  id: string
  role: "user" | "assistant"
  /** Plain text. A blank line starts a new paragraph; lines that start "- " become a list. */
  content: string
  /** Shown beside the name: "09:41". */
  time?: string
  /** The reply is still arriving. */
  streaming?: boolean
  reasoning?: ThreadReasoning
  /** Set it to control the thumbs; leave it out to let the thread keep it. */
  feedback?: "good" | "bad" | null
}

export type AiThreadProps = Omit<React.ComponentProps<"section">, "children"> & {
  messages: ThreadMessage[]
  assistantName?: string
  userName?: string
  /** A small mark for the assistant. Defaults to a drawn spark. */
  assistantMark?: React.ReactNode
  onCopy?: (message: ThreadMessage) => void
  /** Offered on the latest reply only. */
  onRegenerate?: (message: ThreadMessage) => void
  onFeedback?: (message: ThreadMessage, value: "good" | "bad" | null) => void
  /** The name of the whole conversation for screen readers. */
  label?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const iconButton =
  "grid size-8 place-items-center rounded-button text-muted-foreground hover:bg-muted hover:text-foreground aria-pressed:text-foreground disabled:pointer-events-none disabled:opacity-50"

const stroke = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

const spark = (
  <svg {...stroke} className="size-4">
    <path d="M8 1.75c.4 3.1 1.6 4.85 5.25 5.25-3.65.4-4.85 2.15-5.25 5.25C7.6 9.15 6.4 7.4 2.75 7 6.4 6.6 7.6 4.85 8 1.75Z" />
    <path d="M12.75 11.25v3M11.25 12.75h3" />
  </svg>
)

// Paragraphs and "- " lists, nothing more: the text stays the text.
function Prose({ text, caret }: { text: string; caret?: boolean }) {
  const blocks = text.split(/\n{2,}/)
  const mark = caret ? (
    <span
      aria-hidden="true"
      data-slot="ai-thread-caret"
      className="ml-0.5 inline-block h-[1.1em] w-[0.45em] translate-y-[0.15em] rounded-[1px] bg-foreground motion-safe:animate-pulse"
    />
  ) : null
  return (
    <div className="grid gap-3 [overflow-wrap:anywhere]">
      {blocks.map((block, index) => {
        const last = index === blocks.length - 1
        const lines = block.split("\n")
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index} className="grid list-disc gap-1 pl-5 marker:text-muted-foreground">
              {lines.map((line, i) => (
                <li key={i}>
                  {line.slice(2)}
                  {last && i === lines.length - 1 ? mark : null}
                </li>
              ))}
            </ul>
          )
        }
        return (
          <p key={index} className="whitespace-pre-line">
            {block}
            {last ? mark : null}
          </p>
        )
      })}
    </div>
  )
}

function Reasoning({ reasoning, id }: { reasoning: ThreadReasoning; id: string }) {
  const [open, setOpen] = React.useState(false)
  const label = reasoning.active
    ? `Thinking for ${reasoning.seconds}s`
    : `Thought for ${reasoning.seconds}s`
  return (
    <div data-slot="ai-thread-reasoning" className="text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-steps`}
        onClick={() => setOpen(!open)}
        className={cn("-ml-2 inline-flex h-8 items-center gap-1.5 rounded-button px-2 text-muted-foreground hover:text-foreground", focus)}
      >
        {reasoning.active ? (
          <span aria-hidden="true" className="size-1.5 rounded-full bg-foreground motion-safe:animate-pulse" />
        ) : (
          <svg {...stroke} className="size-3.5">
            <path d="M8 2.25a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5ZM8 5v3l2 1.25" />
          </svg>
        )}
        <span className="tabular-nums">{label}</span>
        <svg {...stroke} className={cn("size-3.5 transition-transform duration-150 motion-reduce:transition-none", open && "rotate-90")}>
          <path d="M6 3.75 10.25 8 6 12.25" />
        </svg>
      </button>
      <ol
        id={`${id}-steps`}
        hidden={!open}
        className="mb-1 mt-1 grid gap-1.5 border-l-2 border-border pl-4 text-muted-foreground"
      >
        {reasoning.steps.map((step, index) => (
          <li key={index}>{step}</li>
        ))}
      </ol>
    </div>
  )
}

export function AiThread({
  messages,
  assistantName = "Assistant",
  userName = "You",
  assistantMark = spark,
  onCopy,
  onRegenerate,
  onFeedback,
  label = "Conversation",
  className,
  ...props
}: AiThreadProps) {
  const id = React.useId()
  const [copied, setCopied] = React.useState<string | null>(null)
  const [votes, setVotes] = React.useState<Record<string, "good" | "bad" | null>>({})
  const [status, setStatus] = React.useState("")
  const writing = React.useRef<Set<string>>(new Set())
  const copiedTimer = React.useRef<number | undefined>(undefined)

  React.useEffect(() => () => window.clearTimeout(copiedTimer.current), [])

  // Only the latest reply can be written again.
  const latest = [...messages].reverse().find((message) => message.role === "assistant")?.id

  // Speak when a reply starts, and the whole reply when it is done.
  React.useEffect(() => {
    for (const message of messages) {
      if (message.role !== "assistant") continue
      const busy = Boolean(message.streaming || message.reasoning?.active)
      if (busy && !writing.current.has(message.id)) {
        writing.current.add(message.id)
        setStatus(`${assistantName} is writing a reply.`)
      } else if (!busy && writing.current.has(message.id)) {
        writing.current.delete(message.id)
        setStatus(`${assistantName} replied: ${message.content}`)
      }
    }
  }, [messages, assistantName])

  async function copy(message: ThreadMessage) {
    try {
      await navigator.clipboard?.writeText(message.content)
    } catch {
      // The page may not be allowed the clipboard; the callback still runs.
    }
    onCopy?.(message)
    setCopied(message.id)
    setStatus("Copied to the clipboard.")
    window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => setCopied(null), 2000)
  }

  function vote(message: ThreadMessage, value: "good" | "bad") {
    const now = message.feedback !== undefined ? message.feedback : votes[message.id] ?? null
    const next = now === value ? null : value
    setVotes((before) => ({ ...before, [message.id]: next }))
    setStatus(next === "good" ? "Marked as a good reply." : next === "bad" ? "Marked as a bad reply." : "Feedback removed.")
    onFeedback?.(message, next)
  }

  return (
    <section
      data-slot="ai-thread"
      aria-label={label}
      className={cn("text-foreground", className)}
      {...props}
    >
      <ol className="grid gap-8">
        {messages.map((message) => {
          const mid = `${id}-${message.id}`
          if (message.role === "user") {
            return (
              <li key={message.id} data-slot="ai-thread-user" className="group/msg grid justify-items-end gap-1">
                <h3 className="sr-only">
                  {userName}
                  {message.time ? `, ${message.time}` : ""}
                </h3>
                <div className="max-w-[min(36rem,85%)] rounded-2xl rounded-br-md bg-secondary px-4 py-2.5 text-base leading-relaxed text-secondary-foreground">
                  <Prose text={message.content} />
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {message.time ? <span aria-hidden="true">{message.time}</span> : null}
                  <button type="button" onClick={() => copy(message)} className={cn(iconButton, focus, "size-7")}>
                    <span className="sr-only">{copied === message.id ? "Copied" : "Copy message"}</span>
                    {copied === message.id ? (
                      <svg {...stroke} className="size-3.5"><path d="M3.5 8.5l3 3 6-7" /></svg>
                    ) : (
                      <svg {...stroke} className="size-3.5"><rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5" /><path d="M10.75 5.25v-1.5a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" /></svg>
                    )}
                  </button>
                </div>
              </li>
            )
          }

          const busy = Boolean(message.streaming || message.reasoning?.active)
          const feedback = message.feedback !== undefined ? message.feedback : votes[message.id] ?? null
          return (
            <li
              key={message.id}
              data-slot="ai-thread-assistant"
              aria-busy={busy || undefined}
              className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3"
            >
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-full border border-border bg-card text-card-foreground">
                {assistantMark}
              </span>
              <div className="grid min-w-0 gap-2">
                <h3 className="flex h-8 items-center gap-2 text-sm">
                  <span className="font-medium">{assistantName}</span>
                  {message.time ? <span className="text-muted-foreground">{message.time}</span> : null}
                </h3>
                {message.reasoning ? <Reasoning reasoning={message.reasoning} id={mid} /> : null}
                {message.content || !message.reasoning?.active ? (
                  <div className="text-base leading-relaxed">
                    <Prose text={message.content} caret={message.streaming} />
                  </div>
                ) : null}
                {busy ? null : (
                  <div data-slot="ai-thread-actions" className="-ml-2 flex items-center gap-0.5">
                    <button type="button" onClick={() => copy(message)} className={cn(iconButton, focus)}>
                      <span className="sr-only">{copied === message.id ? "Copied" : "Copy reply"}</span>
                      {copied === message.id ? (
                        <svg {...stroke} className="size-4"><path d="M3.5 8.5l3 3 6-7" /></svg>
                      ) : (
                        <svg {...stroke} className="size-4"><rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5" /><path d="M10.75 5.25v-1.5a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5h1.5" /></svg>
                      )}
                    </button>
                    {onRegenerate && message.id === latest ? (
                      <button type="button" onClick={() => onRegenerate(message)} className={cn(iconButton, focus)}>
                        <span className="sr-only">Regenerate reply</span>
                        <svg {...stroke} className="size-4"><path d="M13.25 8a5.25 5.25 0 1 1-1.54-3.71M13.25 2.5v3h-3" /></svg>
                      </button>
                    ) : null}
                    <button type="button" aria-pressed={feedback === "good"} onClick={() => vote(message, "good")} className={cn(iconButton, focus)}>
                      <span className="sr-only">Good reply</span>
                      <svg {...stroke} fill={feedback === "good" ? "currentColor" : "none"} className="size-4"><path d="M5 7.25v6.25H2.75V7.25H5Zm0 0 2.6-4.9a1.25 1.25 0 0 1 2.3.85l-.6 2.55h3.2a1.25 1.25 0 0 1 1.2 1.55l-1.25 5a1.25 1.25 0 0 1-1.2.95H5" /></svg>
                    </button>
                    <button type="button" aria-pressed={feedback === "bad"} onClick={() => vote(message, "bad")} className={cn(iconButton, focus)}>
                      <span className="sr-only">Bad reply</span>
                      <svg {...stroke} fill={feedback === "bad" ? "currentColor" : "none"} className="size-4"><path d="M11 8.75V2.5h2.25v6.25H11Zm0 0-2.6 4.9a1.25 1.25 0 0 1-2.3-.85l.6-2.55H3.5a1.25 1.25 0 0 1-1.2-1.55l1.25-5a1.25 1.25 0 0 1 1.2-.95H11" /></svg>
                    </button>
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      <p role="status" className="sr-only">
        {status}
      </p>
    </section>
  )
}
