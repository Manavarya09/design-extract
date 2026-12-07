"use client"

import * as React from "react"

import {
  Select,
  SelectGroup,
  SelectItem,
  SelectLabelView,
  SelectOptionView,
  SelectPanel,
  SelectSeparator,
  SelectSeparatorView,
} from "../select"

const clinicians = [
  {
    group: "Dentists",
    people: [
      { value: "okafor", name: "Dr Ngozi Okafor", detail: "Next free Tue 12 May, 09:30" },
      { value: "reyes", name: "Dr Tomas Reyes", detail: "Next free Thu 14 May, 14:00" },
      { value: "haldane", name: "Dr Iris Haldane", detail: "On leave until 1 June", away: true },
    ],
  },
  {
    group: "Hygienists",
    people: [
      { value: "bello", name: "Sam Bello", detail: "Next free today, 16:15" },
      { value: "wren", name: "Priya Wren", detail: "Next free Wed 13 May, 11:00" },
    ],
  },
]

const lengths = [
  { value: "15", label: "15 minutes", detail: "Check-up or a quick review" },
  { value: "30", label: "30 minutes", detail: "Most visits" },
  { value: "45", label: "45 minutes", detail: "New patients, fillings" },
  { value: "60", label: "1 hour", detail: "Crowns and longer treatment" },
]

const labelClass = "text-sm font-medium"

export default function SelectDemo() {
  const [clinician, setClinician] = React.useState("okafor")
  const [length, setLength] = React.useState("30")
  const person = clinicians.flatMap((g) => g.people).find((p) => p.value === clinician)
  const visit = lengths.find((l) => l.value === length)

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10">
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Book a visit</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Amara Lindqvist at Northgate Dental
          </p>
        </header>

        <div className="grid gap-5 px-5 py-6 sm:grid-cols-2 sm:px-7">
          <div className="grid content-start gap-1.5 sm:col-span-2">
            <label htmlFor="demo-clinician" className={labelClass}>
              Clinician
            </label>
            <Select
              id="demo-clinician"
              value={clinician}
              onValueChange={setClinician}
              placeholder="Choose a clinician"
            >
              {clinicians.map((group, index) => (
                <React.Fragment key={group.group}>
                  {index > 0 ? <SelectSeparator /> : null}
                  <SelectGroup label={group.group}>
                    {group.people.map((p) => (
                      <SelectItem key={p.value} value={p.value} description={p.detail} disabled={p.away}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </React.Fragment>
              ))}
            </Select>
          </div>

          <div className="grid content-start gap-1.5">
            <label htmlFor="demo-length" className={labelClass}>
              Visit length
            </label>
            <Select id="demo-length" value={length} onValueChange={setLength}>
              {lengths.map((l) => (
                <SelectItem key={l.value} value={l.value} description={l.detail}>
                  {l.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="grid content-start gap-1.5">
            <label htmlFor="demo-room" className={labelClass}>
              Room
            </label>
            <Select id="demo-room" placeholder="Any free room">
              <SelectItem value="1">Room 1</SelectItem>
              <SelectItem value="2">Room 2</SelectItem>
              <SelectItem value="3" description="Step-free access">Room 3</SelectItem>
            </Select>
          </div>

          <div className="grid content-start gap-1.5">
            <label htmlFor="demo-reminder" className={labelClass}>
              Reminder
            </label>
            <Select id="demo-reminder" size="sm" defaultValue="2d">
              <SelectItem value="none">No reminder</SelectItem>
              <SelectItem value="1d">The day before</SelectItem>
              <SelectItem value="2d">Two days before</SelectItem>
            </Select>
          </div>

          <div className="grid content-start gap-1.5">
            <label htmlFor="demo-clinic" className={labelClass}>
              Clinic
            </label>
            <Select id="demo-clinic" size="sm" defaultValue="northgate" disabled>
              <SelectItem value="northgate">Northgate Dental</SelectItem>
            </Select>
          </div>
        </div>

        <dl className="grid grid-cols-2 border-t border-border text-sm">
          <div className="px-5 py-4 sm:px-7">
            <dt className="text-muted-foreground">With</dt>
            <dd className="mt-0.5 font-medium">{person?.name}</dd>
            <dd className="text-muted-foreground">{person?.detail}</dd>
          </div>
          <div className="border-l border-border px-5 py-4 sm:px-7">
            <dt className="text-muted-foreground">For</dt>
            <dd className="mt-0.5 font-medium tabular-nums">{visit?.label}</dd>
            <dd className="text-muted-foreground">{visit?.detail}</dd>
          </div>
        </dl>
      </div>

      {/* The open list, drawn as a picture so it shows without a click. */}
      <div role="img" aria-label="The clinician list when open: two labelled groups, a check on Dr Ngozi Okafor and Sam Bello highlighted.">
        <p className="text-sm font-medium">Clinician</p>
        <div className="mt-1.5 flex h-10 items-center justify-between gap-2 rounded-button border border-foreground bg-background px-3 text-sm">
          <span className="truncate">Dr Ngozi Okafor</span>
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 shrink-0 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 6.5 3-3 3 3M5 9.5l3 3 3-3" />
          </svg>
        </div>
        <SelectPanel className="mt-1.5">
          <SelectLabelView>Dentists</SelectLabelView>
          <SelectOptionView selected description="Next free Tue 12 May, 09:30">
            Dr Ngozi Okafor
          </SelectOptionView>
          <SelectOptionView description="Next free Thu 14 May, 14:00">
            Dr Tomas Reyes
          </SelectOptionView>
          <SelectOptionView disabled description="On leave until 1 June">
            Dr Iris Haldane
          </SelectOptionView>
          <SelectSeparatorView />
          <SelectLabelView>Hygienists</SelectLabelView>
          <SelectOptionView highlighted description="Next free today, 16:15">
            Sam Bello
          </SelectOptionView>
          <SelectOptionView description="Next free Wed 13 May, 11:00">
            Priya Wren
          </SelectOptionView>
        </SelectPanel>
      </div>
    </div>
  )
}
