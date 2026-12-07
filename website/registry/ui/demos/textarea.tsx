"use client"

import * as React from "react"

import { Textarea } from "../textarea"

const draft =
  "We have found the cause of the slow uploads in Europe: a storage node in Frankfurt was running out of disk. Traffic has moved to a healthy node and uploads are back to normal speed."

export default function TextareaDemo() {
  const [update, setUpdate] = React.useState(draft)
  const [steps, setSteps] = React.useState("")
  const [tried, setTried] = React.useState(false)
  const tooLong = Array.from(update).length > 280

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:gap-10">
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          setTried(true)
        }}
        className="overflow-hidden rounded-card border border-border bg-card text-card-foreground"
      >
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Post an update</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Slow uploads in Europe. Opened 09:42, monitoring.
          </p>
        </header>

        <div className="grid gap-6 px-5 py-6 sm:px-7">
          <Textarea
            name="update"
            label="Public update"
            hint="Shown on the status page and sent by text to 2,140 subscribers."
            limit={280}
            rows={3}
            maxRows={7}
            value={update}
            onChange={(event) => setUpdate(event.target.value)}
          />
          <Textarea
            name="steps"
            label="What the on-call engineer did"
            required
            placeholder="Each step on its own line, with the time."
            rows={3}
            maxRows={5}
            value={steps}
            onChange={(event) => setSteps(event.target.value)}
            error={tried && !steps.trim() ? "Add at least one step before you post." : undefined}
          />
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-7">
          <p className="text-sm text-muted-foreground">
            {tooLong ? "Shorten the update to post it." : "Subscribers get it within a minute."}
          </p>
          <button
            type="submit"
            disabled={tooLong}
            className="inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
          >
            Post update
          </button>
        </footer>
      </form>

      <aside className="grid gap-6 rounded-card border border-border px-5 py-6">
        <Textarea
          name="private"
          label="Private note"
          note="Optional"
          rows={2}
          maxRows={4}
          placeholder="Only your team sees this."
          hint="Grows from two lines to four, then scrolls."
        />
        <Textarea
          name="over"
          label="Over the limit"
          rows={2}
          limit={60}
          defaultValue="Uploads are back to normal. Thank you for bearing with us today."
        />
        <Textarea
          name="locked"
          label="Original report"
          rows={2}
          disabled
          defaultValue="Uploads to the EU bucket take minutes instead of seconds."
          hint="Written by Mira Castell. It cannot be edited."
        />
      </aside>
    </div>
  )
}
