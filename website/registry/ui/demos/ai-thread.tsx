"use client"

import * as React from "react"

import { AiThread, type ThreadMessage } from "../ai-thread"

const earlier: ThreadMessage[] = [
  {
    id: "q1",
    role: "user",
    time: "09:12",
    content: "How many no-shows did we have in April, and is there a pattern?",
  },
  {
    id: "a1",
    role: "assistant",
    time: "09:12",
    reasoning: {
      seconds: 6,
      steps: [
        "Read 412 visits booked for April",
        "Found 23 marked as no-show, 4 of them by the same two patients",
        "Grouped the no-shows by weekday and by how far ahead they were booked",
      ],
    },
    content:
      "23 of 412 visits were no-shows in April, about 5.6%. That's up from 4.1% in March.\n\n- Tuesdays had 9 of the 23, mostly before 10:00\n- 15 were booked more than three weeks ahead\n- Patients who got the 48-hour reminder missed half as often as those who only got the 2-hour one\n\nMoving Tuesday-morning patients to the 48-hour reminder is the change most likely to help.",
  },
  {
    id: "q2",
    role: "user",
    time: "09:14",
    content: "Draft the text for next Tuesday's morning patients.",
  },
]

const reply =
  "Here's a draft that fits in one text:\n\nHi {patient}, this is Northgate Dental. You're booked in with {clinician} on Tuesday at {time}. Reply C to confirm, or R and we'll find you a new time. Thank you!\n\nIt's 158 characters with a typical name filled in. I'd send it at 09:00 on Sunday so it lands before the week gets busy. Want a shorter version for patients who've confirmed before?"

const replyWords = reply.split(/(?<=\s)/)
const reasoning = [
  "Looked up 11 visits on Tuesday before 12:00",
  "Read the clinic's current reminder text for its tone",
  "Kept it under 160 characters so it goes as one text",
]

function prefersCalm() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
}

export default function AiThreadDemo() {
  // The first picture is the reply halfway written.
  const [shown, setShown] = React.useState(Math.round(replyWords.length * 0.45))
  const [thinking, setThinking] = React.useState<number | null>(null)
  const [run, setRun] = React.useState(0)
  const done = shown >= replyWords.length && thinking === null

  // Thinks for a moment, then writes one word at a time.
  React.useEffect(() => {
    if (prefersCalm()) {
      setThinking(null)
      setShown(replyWords.length)
      return
    }
    let timer: number | undefined
    if (thinking !== null) {
      timer = window.setInterval(() => {
        setThinking((seconds) => {
          if (seconds === null) return null
          if (seconds >= 3) {
            window.clearInterval(timer)
            return null
          }
          return seconds + 1
        })
      }, 700)
    } else if (shown < replyWords.length) {
      timer = window.setInterval(() => {
        setShown((count) => {
          if (count + 1 >= replyWords.length) window.clearInterval(timer)
          return Math.min(count + 1, replyWords.length)
        })
      }, 45)
    }
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, thinking === null])

  const messages: ThreadMessage[] = [
    ...earlier,
    {
      id: `a2-${run}`,
      role: "assistant",
      time: "09:14",
      reasoning: { seconds: thinking ?? 4, active: thinking !== null, steps: reasoning },
      content: thinking !== null ? "" : replyWords.slice(0, shown).join(""),
      streaming: thinking === null && shown < replyWords.length,
    },
  ]

  return (
    <div className="mx-auto w-full max-w-3xl overflow-hidden rounded-card border border-border bg-background">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border px-5 py-4 sm:px-7">
        <div>
          <h2 className="text-base font-pack-heading">April no-shows</h2>
          <p className="text-sm text-muted-foreground">Northgate Dental assistant</p>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="off">
          {done ? "Reply finished" : thinking !== null ? "Thinking" : "Writing"}
        </p>
      </header>
      <div className="px-5 py-7 sm:px-7">
        <AiThread
          label="Conversation about April no-shows"
          assistantName="Harbor"
          messages={messages}
          onRegenerate={(message) => {
            if (!message.id.startsWith("a2")) return
            setShown(0)
            setThinking(1)
            setRun((n) => n + 1)
          }}
        />
      </div>
    </div>
  )
}
