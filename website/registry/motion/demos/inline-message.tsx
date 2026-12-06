import * as React from "react"

import { InlineMessage, type InlineMessageProps } from "../inline-message"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage } from "./_harbor"

// What is wrong with a mobile number, or nothing.
const check = (value: string) => {
  const digits = value.replace(/\D/g, "")
  if (!digits) return "Enter a mobile number so we can text the reminder."
  if (!digits.startsWith("07")) return "A mobile number starts with 07."
  if (digits.length < 11) return `That is ${digits.length} digits. A mobile number has 11.`
  if (digits.length > 11) return "That is too many digits. A mobile number has 11."
  return ""
}

export default function Demo({ play, thumb, ...feel }: Partial<InlineMessageProps> & { play?: number; thumb?: boolean }) {
  const id = React.useId()
  const [value, setValue] = React.useState("07700 9001")
  // The field is judged once the person has tried to save, and from then on as they type.
  const [tried, setTried] = React.useState(false)
  const [saved, setSaved] = React.useState(false)
  const message = tried ? check(value) : ""
  usePlay(play, () => setTried((t) => !t))
  return (
    <Stage thumb={thumb} title="Text reminders" hint="Press Save with the number as it is, then finish the number: the message changes in place and closes when it is right." zoom={1.45}>
      <form
        noValidate
        data-motion-trigger=""
        className="rounded-card border border-border bg-card p-5 text-card-foreground"
        onSubmit={(event) => {
          event.preventDefault()
          setTried(true)
          setSaved(!check(value))
        }}
      >
        <label htmlFor={`${id}-phone`} className="text-sm font-medium">
          Mobile number
        </label>
        <input
          id={`${id}-phone`}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={value}
          aria-invalid={message ? true : undefined}
          aria-describedby={`${id}-error`}
          onChange={(event) => { setValue(event.target.value); setSaved(false) }}
          className="mt-2 block h-10 w-full rounded-button border border-input bg-background px-3 text-sm text-foreground tabular-nums aria-invalid:border-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <InlineMessage {...feel} id={`${id}-error`} message={message} />
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Ada Okafor gets a text the day before each visit, at 09:00.</p>
        <div className="mt-5 flex items-center gap-3">
          <button type="submit" className={BTN}>
            Save
          </button>
          <p role="status" className="text-sm text-muted-foreground">{saved ? "Saved." : ""}</p>
        </div>
      </form>
    </Stage>
  )
}
