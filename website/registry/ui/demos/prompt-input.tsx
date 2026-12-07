"use client"

import * as React from "react"

import { PromptInput, type PromptAttachment } from "../prompt-input"

const models = [
  { value: "quick", label: "Quick", description: "Short answers in a second or two" },
  { value: "thorough", label: "Thorough", description: "Reads every record it can see before answering" },
  { value: "writer", label: "Writer", description: "Drafts patient messages in your clinic's voice" },
]

const suggestions = [
  "Who hasn't confirmed tomorrow's visits?",
  "Summarise last week's cancellations",
  "Draft a reminder for overdue check-ups",
]

const attached: PromptAttachment[] = [
  { id: "rota", name: "May rota.pdf", detail: "2 pages", kind: "file" },
  { id: "board", name: "waiting-room-board.jpg", detail: "412 KB", kind: "image" },
]

const replyClass = "rounded-card border border-border bg-card p-4 text-sm text-card-foreground"

export default function PromptInputDemo() {
  const [busy, setBusy] = React.useState(false)
  const [last, setLast] = React.useState<string | null>(null)
  const timer = React.useRef<number | undefined>(undefined)

  React.useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 lg:grid-cols-2">
      <section aria-labelledby="prompt-demo-ask" className="grid gap-4">
        <div>
          <h2 id="prompt-demo-ask" className="text-lg font-pack-heading">Ask about your clinic</h2>
          <p className="mt-1 text-sm text-muted-foreground">Empty, with suggestions. Type and press Enter, then try Stop.</p>
        </div>
        {last ? (
          <div className={replyClass}>
            <p className="text-xs text-muted-foreground">You asked</p>
            <p className="mt-1 font-medium">{last}</p>
            <p className="mt-2 text-muted-foreground">{busy ? "Writing a reply..." : "Reply stopped or finished."}</p>
          </div>
        ) : null}
        <PromptInput
          models={models}
          defaultModel="quick"
          suggestions={suggestions}
          placeholder="Ask about bookings, patients or the rota"
          busy={busy}
          onSubmit={(message) => {
            setLast(message.text || `${message.attachments.length} attachment(s)`)
            setBusy(true)
            window.clearTimeout(timer.current)
            // No assistant here: pretend to write for a few seconds.
            timer.current = window.setTimeout(() => setBusy(false), 4000)
          }}
          onStop={() => {
            window.clearTimeout(timer.current)
            setBusy(false)
          }}
          footnote="Answers come from your clinic's records only. Check anything you send to a patient."
        />
      </section>

      <section aria-labelledby="prompt-demo-draft" className="grid gap-4">
        <div>
          <h2 id="prompt-demo-draft" className="text-lg font-pack-heading">Mid-message</h2>
          <p className="mt-1 text-sm text-muted-foreground">Two attachments and several lines of text.</p>
        </div>
        <PromptInput
          models={models}
          defaultModel="writer"
          defaultAttachments={attached}
          defaultValue={"Using the rota and the photo of the board, write a short text for Tuesday's patients:\n- Dr Reyes is off, Dr Okafor will see them instead\n- times stay the same\n- reply C to confirm or R to move"}
          label="Message to the writer"
        />
      </section>
    </div>
  )
}
