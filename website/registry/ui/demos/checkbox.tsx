"use client"

import * as React from "react"

import { Checkbox, CheckboxGroup } from "../checkbox"

const columns = [
  { value: "name", label: "Name", detail: "First and last, as one column" },
  { value: "email", label: "Email" },
  { value: "company", label: "Company" },
  { value: "stage", label: "Deal stage", detail: "Lead, qualified, proposal, won or lost" },
  { value: "owner", label: "Owner" },
  { value: "last", label: "Last contacted", detail: "In your time zone, Lisbon" },
]

const days = ["Mon", "Tue", "Wed", "Thu", "Fri"]

export default function CheckboxDemo() {
  const [picked, setPicked] = React.useState<string[]>(["name", "email", "stage"])
  const [digest, setDigest] = React.useState<string[]>([])
  const all = picked.length === columns.length
  const some = picked.length > 0 && !all

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,21rem)] lg:gap-10">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Export contacts</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            1,284 contacts in Pipeline, filtered to the Iberia team
          </p>
        </header>

        <div className="grid gap-6 px-5 py-6 sm:px-7">
          <div className="grid gap-3">
            <Checkbox
              checked={all ? true : some ? "indeterminate" : false}
              onCheckedChange={(next) =>
                setPicked(next === true ? columns.map((c) => c.value) : [])
              }
              label="All columns"
              description={`${picked.length} of ${columns.length} chosen`}
            />
            <CheckboxGroup
              legend="Columns"
              hideLegend
              value={picked}
              onValueChange={setPicked}
              name="columns"
              className="ml-[1.875rem] border-l border-border pl-4"
            >
              {columns.map((c) => (
                <Checkbox key={c.value} value={c.value} label={c.label} description={c.detail} />
              ))}
            </CheckboxGroup>
          </div>

          <div className="grid gap-3 border-t border-border pt-6">
            <Checkbox defaultChecked label="Include archived contacts" description="312 more rows." />
            <Checkbox
              disabled
              label="Include notes"
              description="Ask a workspace owner to allow exporting notes."
            />
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-7">
          <p className="text-sm text-muted-foreground tabular-nums">
            CSV, {picked.length} {picked.length === 1 ? "column" : "columns"}
          </p>
          <button
            type="button"
            disabled={picked.length === 0}
            className="inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50"
          >
            Export
          </button>
        </footer>
      </section>

      <aside className="grid gap-7 rounded-card border border-border px-5 py-6">
        <CheckboxGroup
          legend="Weekly digest"
          hint="The days a summary of your deals is sent."
          error={digest.length === 0 ? "Pick at least one day, or turn the digest off." : undefined}
          value={digest}
          onValueChange={setDigest}
          name="digest"
        >
          <div className="flex flex-wrap gap-x-4 gap-y-3">
            {days.map((d) => (
              <Checkbox key={d} value={d} label={d} />
            ))}
          </div>
        </CheckboxGroup>

        <div className="grid gap-3 border-t border-border pt-6">
          <p className="text-sm font-medium">Every state</p>
          <div className="flex flex-wrap items-center gap-5">
            <Checkbox aria-label="Unchecked" />
            <Checkbox aria-label="Checked" defaultChecked />
            <Checkbox aria-label="Partly checked" defaultChecked="indeterminate" />
            <Checkbox aria-label="Disabled" disabled />
            <Checkbox aria-label="Disabled and checked" disabled defaultChecked />
            <Checkbox aria-label="Invalid" aria-invalid />
          </div>
        </div>
      </aside>
    </div>
  )
}
