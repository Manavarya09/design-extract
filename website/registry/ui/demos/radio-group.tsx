"use client"

import * as React from "react"

import { RadioGroup, RadioGroupItem } from "../radio-group"

const regions = [
  { value: "fra", name: "Frankfurt", detail: "eu-central. Closest to most of your team.", ping: "18 ms" },
  { value: "dub", name: "Dublin", detail: "eu-west. Same rules for personal data.", ping: "31 ms" },
  { value: "iad", name: "Virginia", detail: "us-east. Best for visitors in the Americas.", ping: "96 ms" },
  { value: "gru", name: "São Paulo", detail: "sa-east. Opens to new projects in March.", ping: "190 ms", soon: true },
]

const visibility = [
  { value: "team", label: "Everyone at Halden Studio", detail: "All 42 members can open it and leave comments." },
  { value: "invite", label: "Only people you invite", detail: "It stays out of search until you add someone." },
  { value: "link", label: "Anyone with the link", detail: "Turned off for this workspace by an owner.", off: true },
]

export default function RadioGroupDemo() {
  const [region, setRegion] = React.useState("fra")
  const [backup, setBackup] = React.useState<string | undefined>(undefined)
  const chosen = regions.find((r) => r.value === region)

  return (
    <div className="grid gap-6">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">New project</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Field notes, in the Halden Studio workspace
          </p>
        </header>

        <div className="grid gap-8 px-5 py-6 sm:px-7">
          <RadioGroup
            variant="card"
            name="region"
            label="Where the data is kept"
            hint="It cannot be moved later. The time is a round trip from your office in Leipzig."
            value={region}
            onValueChange={setRegion}
          >
            {regions.map((r) => (
              <RadioGroupItem
                key={r.value}
                value={r.value}
                label={r.name}
                description={r.detail}
                aside={r.ping}
                disabled={r.soon}
              />
            ))}
          </RadioGroup>

          <div className="grid gap-8 border-t border-border pt-6 md:grid-cols-2">
            <RadioGroup name="visibility" label="Who can see it" defaultValue="team">
              {visibility.map((v) => (
                <RadioGroupItem
                  key={v.value}
                  value={v.value}
                  label={v.label}
                  description={v.detail}
                  disabled={v.off}
                />
              ))}
            </RadioGroup>

            <RadioGroup
              name="backup"
              label="If a nightly backup fails"
              error={backup ? undefined : "Choose who hears about it."}
              value={backup}
              onValueChange={setBackup}
            >
              <RadioGroupItem value="me" label="Tell me" />
              <RadioGroupItem value="owners" label="Tell every owner" />
              <RadioGroupItem value="retry" label="Retry once, then tell me" />
            </RadioGroup>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-7">
          <p className="text-sm text-muted-foreground">
            Stored in <span className="font-medium text-foreground">{chosen?.name}</span>
          </p>
          <button
            type="button"
            className="inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Create project
          </button>
        </footer>
      </section>
    </div>
  )
}
