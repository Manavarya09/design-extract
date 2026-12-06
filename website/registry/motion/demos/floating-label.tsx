import * as React from "react"

import { FloatingField, type FloatingFieldProps } from "../floating-label"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<FloatingFieldProps> & { play?: number; thumb?: boolean }) {
  const [name, setName] = React.useState("")
  const [phone, setPhone] = React.useState("07700 900112")
  const [reason, setReason] = React.useState("")
  // Play fills the name in and takes it out again: a value moves the label as focus does.
  usePlay(play, () => setName((n) => (n ? "" : "Ravi Sandhu")))
  return (
    <Stage thumb={thumb} title="Add to the waiting list" hint="Click into a field or type in it: the label moves up out of the way, and comes back if you leave the field empty.">
      <form className="grid gap-3 rounded-card border border-border bg-card p-4 text-card-foreground" onSubmit={(event) => event.preventDefault()}>
        <div data-motion-trigger="">
          <FloatingField {...feel} label="Patient's name" name="name" autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <FloatingField {...feel} label="Mobile number" name="phone" type="tel" autoComplete="off" value={phone} onChange={(event) => setPhone(event.target.value)} />
        {thumb ? null : (
          <>
            <FloatingField {...feel} label="Reason for the visit" name="reason" autoComplete="off" value={reason} onChange={(event) => setReason(event.target.value)} />
            <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
              <p className="min-w-0 text-sm text-muted-foreground">{name.trim() ? `${name.trim()} gets a text when a slot opens.` : "We text when an earlier slot opens."}</p>
              <button type="submit" className={BTN}>Add</button>
            </div>
          </>
        )}
      </form>
    </Stage>
  )
}
