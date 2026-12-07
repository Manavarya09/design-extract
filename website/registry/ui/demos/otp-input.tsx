"use client"

import * as React from "react"

import { OtpInput } from "../otp-input"

const CODE = "204816"

export default function OtpInputDemo() {
  const [code, setCode] = React.useState("2048")
  const [result, setResult] = React.useState<"idle" | "wrong" | "right">("idle")
  const [tries, setTries] = React.useState(3)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Check your phone</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            We sent a 6-digit code to the number ending 0142. It works for 10 minutes.
          </p>
        </header>

        <div className="grid gap-3 px-5 py-6 sm:px-7">
          <OtpInput
            name="code"
            label="Verification code"
            groupSize={3}
            value={code}
            onValueChange={(next) => {
              setCode(next)
              if (result === "wrong") setResult("idle")
            }}
            onComplete={(full) => {
              if (full === CODE) setResult("right")
              else {
                setResult("wrong")
                setTries((t) => Math.max(0, t - 1))
              }
            }}
            error={
              result === "wrong"
                ? `That code does not match. ${tries} ${tries === 1 ? "try" : "tries"} left.`
                : undefined
            }
            hint="Pasting the whole code fills every box. The demo code is 204 816."
          />
          <p aria-live="polite" className="min-h-5 text-sm font-medium">
            {result === "right" ? "Verified. Signing you in to Larkspur." : ""}
          </p>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={() => {
              setCode("")
              setResult("idle")
              setTries(3)
            }}
            className="text-sm font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Send a new code
          </button>
          <p className="text-sm text-muted-foreground">Or use an authenticator app</p>
        </footer>
      </section>

      <aside className="grid gap-7 rounded-card border border-border px-5 py-6">
        <OtpInput
          name="recovery"
          label="Recovery code"
          mode="alphanumeric"
          length={8}
          groupSize={4}
          defaultValue="K7QD"
          hint="Letters and digits, from the sheet you saved when you set up two-step sign-in."
        />
        <OtpInput name="pin" label="Door PIN" length={4} defaultValue="" hint="Four digits for the studio's front door." />
        <OtpInput
          name="old"
          label="Previous code"
          defaultValue="381904"
          disabled
          hint="Expired at 14:02."
        />
      </aside>
    </div>
  )
}
