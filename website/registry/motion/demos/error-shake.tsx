import * as React from "react"

import { ShakeField, type ShakeFieldProps } from "../error-shake"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage, VISITS } from "./_harbor"

const SHORT = "07700 900"
const digits = (value: string) => value.replace(/\D/g, "").length

export default function Demo({ play, thumb, ...feel }: Partial<ShakeFieldProps> & { play?: number; thumb?: boolean }) {
  const [value, setValue] = React.useState(SHORT)
  const [error, setError] = React.useState("")
  const [attempt, setAttempt] = React.useState(0)
  const [saved, setSaved] = React.useState("")
  const visit = VISITS[1]

  const save = (number: string) => {
    const count = digits(number)
    if (count === 11) {
      setError("")
      setSaved(number.trim())
      return
    }
    setSaved("")
    setError(count ? `A mobile number has 11 digits. This one has ${count}.` : "Enter a mobile number.")
    setAttempt((n) => n + 1)
  }
  // Play saves the short number; the next Play clears the complaint.
  usePlay(play, () => {
    if (error) return setError("")
    setValue(SHORT)
    save(SHORT)
  })

  return (
    <Stage thumb={thumb} title="Text reminders" hint="Save the number as it is. Then finish it and save again." zoom={1.4}>
      <form
        data-motion-trigger=""
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          save(value)
        }}
        className="rounded-card border border-border bg-card p-5 text-card-foreground"
      >
        <p className="text-sm text-muted-foreground">{visit.name} gets a text the day before each visit.</p>
        <ShakeField
          {...feel}
          className="mt-4"
          label="Mobile number"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setError("")
          }}
          error={error}
          attempt={attempt}
        />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="submit" className={BTN}>
            Save
          </button>
          <p role="status" className="text-sm text-muted-foreground">
            {saved ? `Saved. Texts go to ${saved}.` : ""}
          </p>
        </div>
      </form>
    </Stage>
  )
}
