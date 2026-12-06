"use client"

import * as React from "react"

import { OnboardingField, OnboardingSteps, OnboardingSwitch } from "../onboarding-steps"

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const select =
  "h-10 min-w-0 rounded-button border border-input bg-background px-2 text-base tabular-nums text-foreground " + focus
const outline =
  "inline-flex h-10 items-center gap-2 rounded-button border border-input bg-background px-3.5 text-sm font-medium text-foreground hover:bg-card " + focus

function Pick({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <span className={`relative inline-flex min-w-0 ${className ?? ""}`}>
      <select {...props} className={`${select} w-full appearance-none pl-3 pr-8`}>
        {children}
      </select>
      <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute right-3 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="m3 4.5 3 3 3-3" />
      </svg>
    </span>
  )
}

const times = Array.from({ length: 27 }, (_, i) => {
  const minutes = 7 * 60 + i * 30
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${minutes % 60 === 0 ? "00" : "30"}`
})

type Day = { day: string; short: string; open: boolean; from: string; to: string }
type Invite = { email: string; role: string }

const firstHours: Day[] = [
  { day: "Monday", short: "Mon", open: true, from: "08:30", to: "17:30" },
  { day: "Tuesday", short: "Tue", open: true, from: "08:30", to: "17:30" },
  { day: "Wednesday", short: "Wed", open: true, from: "08:30", to: "19:00" },
  { day: "Thursday", short: "Thu", open: true, from: "08:30", to: "17:30" },
  { day: "Friday", short: "Fri", open: true, from: "08:30", to: "16:00" },
  { day: "Saturday", short: "Sat", open: true, from: "09:00", to: "13:00" },
  { day: "Sunday", short: "Sun", open: false, from: "09:00", to: "13:00" },
]

// "Mon to Tue 08:30 to 17:30, Wed 08:30 to 19:00": neighbours with the same hours are joined.
function hoursSummary(hours: Day[]) {
  const runs: { first: Day; last: Day }[] = []
  for (const day of hours) {
    const run = runs[runs.length - 1]
    const previous = hours[hours.indexOf(day) - 1]
    if (!day.open) continue
    if (run && previous?.open && run.last === previous && previous.from === day.from && previous.to === day.to) run.last = day
    else runs.push({ first: day, last: day })
  }
  if (!runs.length) return "Closed every day"
  return runs
    .map((run) => `${run.first.short}${run.last === run.first ? "" : ` to ${run.last.short}`} ${run.first.from} to ${run.first.to}`)
    .join(", ")
}

export default function Demo() {
  const [clinic, setClinic] = React.useState({ name: "Northgate Dental", phone: "0113 496 0142", address: "14 Mill Lane, Leeds LS1 4DT", visit: "30" })
  const [hours, setHours] = React.useState(firstHours)
  const [invites, setInvites] = React.useState<Invite[]>([
    { email: "tom.reyes@northgatedental.com", role: "Clinician" },
    { email: "frontdesk@northgatedental.com", role: "Front desk" },
  ])
  const [waitingList, setWaitingList] = React.useState(true)
  const [message, setMessage] = React.useState("")

  const setDay = (index: number, patch: Partial<Day>) =>
    setHours((current) => current.map((day, i) => (i === index ? { ...day, ...patch } : day)))
  const setInvite = (index: number, patch: Partial<Invite>) =>
    setInvites((current) => current.map((invite, i) => (i === index ? { ...invite, ...patch } : invite)))
  const openDays = hours.filter((day) => day.open).length
  const sent = invites.filter((invite) => invite.email.trim())
  const link = `harbor.app/${clinic.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "your-clinic"}`

  return (
    <OnboardingSteps
      defaultStep={1}
      title={`Set up ${clinic.name || "your clinic"}`}
      onStepChange={() => setMessage("")}
      onComplete={async () => {
        await new Promise((resolve) => window.setTimeout(resolve, 1200))
        setMessage("Set-up finished. Your booking page is live.")
      }}
      steps={[
        {
          id: "clinic",
          title: "Clinic details",
          hint: "Name, address, visit length",
          description: "Patients see these on your booking page and in every reminder.",
          summary: `${clinic.name}, ${clinic.address}. Visits are ${clinic.visit} minutes.`,
          canContinue: clinic.name.trim().length > 0,
          content: (
            <div className="grid max-w-xl gap-5 sm:grid-cols-2">
              <OnboardingField label="Clinic name" autoComplete="organization" value={clinic.name} onChange={(e) => setClinic({ ...clinic, name: e.target.value })} className="sm:col-span-2" />
              <OnboardingField label="Address" autoComplete="street-address" value={clinic.address} onChange={(e) => setClinic({ ...clinic, address: e.target.value })} className="sm:col-span-2" />
              <OnboardingField label="Phone" type="tel" autoComplete="tel" value={clinic.phone} onChange={(e) => setClinic({ ...clinic, phone: e.target.value })} hint="Shown to patients who need to call." />
              <div>
                <label htmlFor="demo-visit-length" className="text-sm font-medium">Usual visit length</label>
                <Pick id="demo-visit-length" value={clinic.visit} onChange={(e) => setClinic({ ...clinic, visit: e.target.value })} className="mt-2 flex w-full [&>select]:h-11">
                  {["15", "20", "30", "45", "60"].map((value) => (
                    <option key={value} value={value}>{value} minutes</option>
                  ))}
                </Pick>
              </div>
            </div>
          ),
        },
        {
          id: "hours",
          title: "Opening hours",
          hint: `Open ${openDays} days a week`,
          description: "Patients can only book inside these hours. Lunch breaks and holidays come later, in the calendar.",
          summary: hoursSummary(hours),
          canContinue: openDays > 0,
          content: (
            <div className="max-w-2xl">
              <ul className="divide-y divide-border rounded-card border border-border">
                {hours.map((day, index) => (
                  <li key={day.day} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[auto_7rem_minmax(0,1fr)]">
                    <OnboardingSwitch checked={day.open} onCheckedChange={(open) => setDay(index, { open })} label={`Open on ${day.day}`} />
                    <span className={day.open ? "text-sm font-medium" : "text-sm text-muted-foreground"}>{day.day}</span>
                    {day.open ? (
                      <div className="col-span-2 flex items-center gap-2 sm:col-span-1 sm:justify-end">
                        <Pick aria-label={`${day.day} opens at`} value={day.from} onChange={(e) => setDay(index, { from: e.target.value })} className="flex-1 sm:w-28 sm:flex-none">
                          {times.map((time) => <option key={time}>{time}</option>)}
                        </Pick>
                        <span className="text-sm text-muted-foreground">to</span>
                        <Pick aria-label={`${day.day} closes at`} value={day.to} onChange={(e) => setDay(index, { to: e.target.value })} className="flex-1 sm:w-28 sm:flex-none">
                          {times.map((time) => <option key={time}>{time}</option>)}
                        </Pick>
                      </div>
                    ) : (
                      <p className="col-span-2 text-sm text-muted-foreground sm:col-span-1 sm:text-right">Closed. Patients cannot book this day.</p>
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <button type="button" className={outline} onClick={() => setHours((current) => current.map((day, i) => (i > 0 && i < 5 ? { ...day, open: true, from: current[0].from, to: current[0].to } : day)))}>
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                    <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
                  </svg>
                  Copy Monday to all weekdays
                </button>
                <p className="text-sm tabular-nums text-muted-foreground">Times are in Europe/London</p>
              </div>
            </div>
          ),
        },
        {
          id: "staff",
          title: "Invite staff",
          hint: sent.length ? `${sent.length} invitations ready` : "Nobody invited yet",
          description: "Each person gets an email with a link to set their own password. Clinicians get a calendar; the front desk sees every room.",
          summary: sent.length ? sent.map((invite) => `${invite.email} (${invite.role})`).join(", ") : "Nobody invited yet. You can do this later.",
          optional: true,
          content: (
            <div className="max-w-2xl">
              <div className="flex items-center gap-3 rounded-card border border-border bg-card px-4 py-3 text-card-foreground">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground text-xs font-medium text-background">NO</span>
                <p className="min-w-0 text-sm">
                  <span className="block font-medium">Dr Ngozi Okafor</span>
                  <span className="block truncate text-muted-foreground">Owner. That is you.</span>
                </p>
              </div>
              <ul className="mt-4 grid gap-3">
                {invites.map((invite, index) => (
                  <li key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_auto]">
                    <input type="email" aria-label={`Email of person ${index + 1}`} placeholder="name@clinic.com" value={invite.email} onChange={(e) => setInvite(index, { email: e.target.value })} className={`${select} col-span-2 h-11 px-3 sm:col-span-1`} />
                    <Pick aria-label={`Role of person ${index + 1}`} value={invite.role} onChange={(e) => setInvite(index, { role: e.target.value })} className="[&>select]:h-11">
                      {["Clinician", "Front desk", "Manager"].map((role) => <option key={role}>{role}</option>)}
                    </Pick>
                    <button type="button" aria-label={`Remove person ${index + 1}`} onClick={() => setInvites((current) => current.filter((_, i) => i !== index))} className={`${outline} h-11 w-11 justify-center px-0`}>
                      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                        <path d="m4 4 8 8M12 4l-8 8" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className={`${outline} mt-4`} onClick={() => setInvites((current) => [...current, { email: "", role: "Clinician" }])}>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                  <path d="M8 3v10M3 8h10" />
                </svg>
                Add another person
              </button>
            </div>
          ),
        },
        {
          id: "share",
          title: "Share your booking page",
          hint: "Copy the link",
          description: "The page goes live when you finish. Put the link on your website, in your email footer or on the door.",
          content: (
            <div className="max-w-2xl">
              <p className="text-sm font-medium" id="demo-link-label">Your booking link</p>
              <div className="mt-2 flex items-center gap-2 rounded-button border border-input bg-card p-1.5 pl-3.5 text-card-foreground">
                <p aria-labelledby="demo-link-label" className="min-w-0 flex-1 truncate text-base">{link}</p>
                <button type="button" className={`inline-flex h-9 shrink-0 items-center rounded-button bg-foreground px-3.5 text-sm font-medium text-background ${focus}`} onClick={() => { navigator.clipboard?.writeText(`https://${link}`).catch(() => {}); setMessage("Link copied.") }}>
                  Copy link
                </button>
              </div>
              <div className="mt-5 flex items-start gap-3">
                <OnboardingSwitch checked={waitingList} onCheckedChange={setWaitingList} label="Offer the waiting list when a day is full" className="mt-0.5" />
                <p className="text-sm">
                  <span className="block font-medium">Offer the waiting list when a day is full</span>
                  <span className="block text-muted-foreground">Patients are texted if an earlier time opens up.</span>
                </p>
              </div>
              <p role="status" className="mt-4 text-sm font-medium empty:hidden">{message || null}</p>
            </div>
          ),
        },
      ]}
    />
  )
}
