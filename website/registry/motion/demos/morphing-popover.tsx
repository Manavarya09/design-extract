import * as React from "react"

import { cn } from "@/lib/utils"

import { MorphingPopover, type MorphingPopoverProps } from "../morphing-popover"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const Plus = (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
    <path d="M8 3v10M3 8h10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)

export default function Demo({ play, thumb, ...feel }: Partial<MorphingPopoverProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState("")
  const [note, setNote] = React.useState("")
  usePlay(play, () => setOpen((o) => !o))
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="A note on a visit" hint="Press Add a note: the button itself grows into the form. Press Escape while it is still growing.">
      <div className={cn(thumb ? "pb-36" : "pb-40")}>
        <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
          <div className="flex items-center gap-3">
            <Initials>{visit.initials}</Initials>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{visit.name}</p>
              <p className="truncate text-sm text-muted-foreground">{`${visit.time}, ${visit.what}, ${visit.room}`}</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{note || visit.note}</p>
          <div data-motion-trigger="" className="mt-4">
            <MorphingPopover {...feel} open={open} onOpenChange={setOpen} label="Add a note" icon={Plus} panelClassName="w-[min(20rem,calc(100vw-5.25rem))]">
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  if (draft.trim()) setNote(draft.trim())
                  setDraft("")
                  setOpen(false)
                }}
              >
                <textarea
                  aria-label={`Note for ${visit.name}`}
                  rows={3}
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  placeholder="Seen by the whole team"
                  className="block w-full resize-none rounded-button border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                />
                <div className="mt-3 flex justify-end gap-2">
                  <button type="button" className={cn(BTN_QUIET, "h-9")} onClick={() => setOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className={cn(BTN, "h-9")}>
                    Save note
                  </button>
                </div>
              </form>
            </MorphingPopover>
          </div>
        </div>
      </div>
    </Stage>
  )
}
