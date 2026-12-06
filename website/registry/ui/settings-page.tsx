"use client"

// designlang UI: settings-page.
// Built on Radix Switch and Select (MIT); styling and composition written for the library.
// A whole settings screen: section links (a select on small screens), and
// sections made from SettingsSection and SettingsRow: profile, notifications,
// reminders with a live message preview, a danger zone with a confirm step,
// and a save bar that shows only while something has changed.

import * as React from "react"
import { Select, Switch } from "radix-ui"

import { cn } from "@/lib/utils"

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const field =
  "w-full min-w-0 rounded-button border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground"
const outlineButton =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-button border border-input bg-background px-3.5 text-sm font-medium text-foreground hover:bg-card disabled:pointer-events-none disabled:opacity-50"

/* ---------------------------------------------------------------- parts */

export type SettingsSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  id: string
  title: string
  description?: React.ReactNode
  /** "danger" is said with an icon, wording and a heavier edge, not a colour. */
  tone?: "default" | "danger"
}

export function SettingsSection({ id, title, description, tone = "default", className, children, ...props }: SettingsSectionProps) {
  return (
    <section
      id={id}
      data-slot="settings-section"
      data-tone={tone}
      aria-labelledby={`${id}-title`}
      className={cn("scroll-mt-6", className)}
      {...props}
    >
      <h2 id={`${id}-title`} tabIndex={-1} className="flex items-center gap-2 text-lg font-pack-heading tracking-tight outline-none">
        {tone === "danger" ? (
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-[1.125rem] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 2 1.75 13h12.5L8 2Z" />
            <path d="M8 6.5v3M8 11.25v.25" />
          </svg>
        ) : null}
        {title}
      </h2>
      {description ? <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">{description}</p> : null}
      <div
        className={cn(
          "mt-4 divide-y rounded-card border bg-background",
          tone === "danger" ? "divide-foreground border-2 border-foreground" : "divide-border border-border"
        )}
      >
        {children}
      </div>
    </section>
  )
}

export type SettingsRowProps = React.ComponentProps<"div"> & {
  label: React.ReactNode
  description?: React.ReactNode
  /** The id of the control, so the label names it. */
  htmlFor?: string
  /** Puts the control under the label instead of beside it. */
  stacked?: boolean
}

export function SettingsRow({ label, description, htmlFor, stacked = false, className, children, ...props }: SettingsRowProps) {
  const Label = htmlFor ? "label" : "p"
  return (
    <div
      data-slot="settings-row"
      className={cn(
        "grid gap-x-6 gap-y-3 px-4 py-4 sm:px-5",
        !stacked && "sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
        className
      )}
      {...props}
    >
      <div className="min-w-0 text-sm">
        <Label htmlFor={htmlFor} className="block font-medium">
          {label}
        </Label>
        {description ? <p className="mt-0.5 text-muted-foreground">{description}</p> : null}
      </div>
      <div className={cn("min-w-0", !stacked && "sm:justify-self-end")}>{children}</div>
    </div>
  )
}

export type SettingsSwitchProps = React.ComponentProps<typeof Switch.Root>

export function SettingsSwitch({ className, ...props }: SettingsSwitchProps) {
  return (
    <Switch.Root
      data-slot="settings-switch"
      className={cn(
        "inline-flex h-6 w-10 shrink-0 items-center rounded-full border border-input bg-background data-[state=checked]:border-foreground data-[state=checked]:bg-foreground disabled:opacity-50",
        focus,
        className
      )}
      {...props}
    >
      <Switch.Thumb className="block size-4 translate-x-[0.1875rem] rounded-full bg-muted-foreground transition-transform duration-150 data-[state=checked]:translate-x-[1.125rem] data-[state=checked]:bg-background motion-reduce:transition-none" />
    </Switch.Root>
  )
}

export type SettingsOption = { value: string; label: string }

export type SettingsSelectProps = {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: SettingsOption[]
  "aria-label"?: string
  className?: string
}

export function SettingsSelect({ id, value, onValueChange, options, className, ...props }: SettingsSelectProps) {
  const chosen = options.find((option) => option.value === value)
  return (
    <Select.Root value={value} onValueChange={onValueChange}>
      <Select.Trigger
        id={id}
        data-slot="settings-select"
        aria-label={props["aria-label"]}
        className={cn(
          "inline-flex h-10 w-full items-center justify-between gap-3 rounded-button border border-input bg-background px-3 text-left text-sm text-foreground sm:w-60",
          focus,
          className
        )}
      >
        {/* The label is passed in so the choice also shows before the script runs. */}
        <Select.Value>{chosen?.label}</Select.Value>
        <Select.Icon>
          <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m3 4.5 3 3 3-3" />
          </svg>
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-card border border-border bg-popover p-1 text-popover-foreground shadow-xl"
        >
          <Select.Viewport>
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="relative flex h-9 cursor-default select-none items-center rounded-button pl-8 pr-3 text-sm outline-none data-[highlighted]:bg-foreground data-[highlighted]:text-background"
              >
                <Select.ItemIndicator className="absolute left-2.5">
                  <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                  </svg>
                </Select.ItemIndicator>
                <Select.ItemText>{option.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  )
}

/* ----------------------------------------------------------- the screen */

export type SettingsValues = {
  name: string
  email: string
  /** Notification id to on or off. */
  notifications: Record<string, boolean>
  reminderLead: string
  template: string
}

export type SettingsNotification = { id: string; label: string; description: string }

export type SettingsPageProps = {
  title?: string
  /** The account the settings belong to, shown beside the title. */
  account?: string
  defaultValues?: SettingsValues
  /** What is stored. Leave out to treat defaultValues as stored. */
  savedValues?: SettingsValues
  profile?: { initials: string; role: string }
  notifications?: SettingsNotification[]
  leadOptions?: SettingsOption[]
  /** What {patient}, {time} and so on become in the preview. */
  templateSample?: Record<string, string>
  templateLimit?: number
  danger?: {
    pauseLabel: string
    pauseDescription: string
    deleteLabel: string
    deleteDescription: string
    /** What must be typed before the delete button works. */
    confirmWord: string
    consequence: string
  }
  onSave?: (values: SettingsValues) => void | Promise<void>
  onChangePhoto?: () => void
  onPause?: () => void
  onDelete?: () => void | Promise<void>
  className?: string
}

const harborValues: SettingsValues = {
  name: "Ngozi Okafor",
  email: "ngozi@northgatedental.com",
  notifications: { booked: true, cancelled: true, waiting: false, summary: true },
  reminderLead: "24h",
  template: "Hi {patient}, this is a reminder of your visit to {clinic} on {time}. Reply C to confirm or R to move it.",
}

const harborNotifications: SettingsNotification[] = [
  { id: "booked", label: "New booking", description: "An email each time a patient books online." },
  { id: "cancelled", label: "Cancellation", description: "An email and a text when a visit is cancelled inside 24 hours." },
  { id: "waiting", label: "Waiting list match", description: "A text when someone on the list can take a freed time." },
  { id: "summary", label: "Daily summary", description: "Tomorrow's list, sent at 17:30 on working days." },
]

const harborLeads: SettingsOption[] = [
  { value: "2h", label: "2 hours before the visit" },
  { value: "morning", label: "At 08:00 on the day" },
  { value: "24h", label: "24 hours before the visit" },
  { value: "48h", label: "48 hours before the visit" },
]

const harborDanger = {
  pauseLabel: "Pause online booking",
  pauseDescription: "Your booking page shows a notice and takes no new visits. Existing visits stay.",
  deleteLabel: "Delete this clinic",
  deleteDescription: "Removes the clinic, its calendar and every patient record.",
  confirmWord: "Northgate Dental",
  consequence: "This deletes 1,284 patient records and 312 upcoming visits. It cannot be undone.",
}

const sections = [
  { id: "settings-profile", label: "Profile" },
  { id: "settings-notifications", label: "Notifications" },
  { id: "settings-reminders", label: "Reminders" },
  { id: "settings-danger", label: "Danger zone" },
]

function countChanges(a: SettingsValues, b: SettingsValues) {
  let count = 0
  if (a.name !== b.name) count += 1
  if (a.email !== b.email) count += 1
  if (a.reminderLead !== b.reminderLead) count += 1
  if (a.template !== b.template) count += 1
  for (const key of new Set([...Object.keys(a.notifications), ...Object.keys(b.notifications)]))
    if (Boolean(a.notifications[key]) !== Boolean(b.notifications[key])) count += 1
  return count
}

export function SettingsPage({
  title = "Settings",
  account = "Northgate Dental",
  defaultValues = harborValues,
  savedValues,
  profile = { initials: "NO", role: "Owner" },
  notifications = harborNotifications,
  leadOptions = harborLeads,
  templateSample = { patient: "Priya", clinic: "Northgate Dental", time: "Tue 19 May at 11:00" },
  templateLimit = 160,
  danger = harborDanger,
  onSave,
  onChangePhoto,
  onPause,
  onDelete,
  className,
}: SettingsPageProps) {
  const id = React.useId()
  const [values, setValues] = React.useState(defaultValues)
  const [saved, setSaved] = React.useState(savedValues ?? defaultValues)
  const [saving, setSaving] = React.useState(false)
  const [status, setStatus] = React.useState("")
  const [active, setActive] = React.useState(sections[0].id)
  const [confirming, setConfirming] = React.useState(false)
  const [typed, setTyped] = React.useState("")
  const confirmRef = React.useRef<HTMLInputElement>(null)
  const deleteRef = React.useRef<HTMLButtonElement>(null)

  const changes = countChanges(values, saved)
  const patch = (next: Partial<SettingsValues>) => {
    setStatus("")
    setValues((current) => ({ ...current, ...next }))
  }

  // Marks the link of the section nearest the top of the screen.
  React.useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting)
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: "-15% 0px -70% 0px" }
    )
    for (const section of sections) {
      const element = document.getElementById(section.id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  React.useEffect(() => {
    if (confirming) confirmRef.current?.focus()
  }, [confirming])

  function jump(target: string) {
    setActive(target)
    const element = document.getElementById(target)
    element?.scrollIntoView({ block: "start" })
    document.getElementById(`${target}-title`)?.focus({ preventScroll: true })
  }

  async function save() {
    if (saving) return
    setSaving(true)
    try {
      await onSave?.(values)
      setSaved(values)
      setStatus("Changes saved.")
    } finally {
      setSaving(false)
    }
  }

  function closeConfirm() {
    setConfirming(false)
    setTyped("")
    deleteRef.current?.focus()
  }

  const message = values.template.replace(/\{(\w+)\}/g, (whole, key: string) => templateSample[key] ?? whole)
  const lead = leadOptions.find((option) => option.value === values.reminderLead)?.label ?? ""
  const texts = Math.max(1, Math.ceil(message.length / templateLimit))

  return (
    <div
      data-slot="settings-page"
      className={cn("overflow-clip rounded-card border border-border bg-background text-foreground", className)}
    >
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-border px-5 py-5 sm:px-8 sm:py-6">
        <div>
          <p className="text-sm text-muted-foreground">{account}</p>
          <h1 className="mt-0.5 text-2xl font-pack-display tracking-display">{title}</h1>
        </div>
        <div className="w-full lg:hidden">
          <label htmlFor={`${id}-jump`} className="sr-only">
            Go to section
          </label>
          <div className="relative">
            <select
              id={`${id}-jump`}
              value={active}
              onChange={(event) => jump(event.target.value)}
              className={cn(field, focus, "h-11 appearance-none pr-9")}
            >
              {sections.map((section) => (
                <option key={section.id} value={section.id}>
                  {section.label}
                </option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute right-3.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3 4.5 3 3 3-3" />
            </svg>
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-[13.5rem_minmax(0,1fr)]">
        <nav aria-label="Settings sections" className="hidden border-r border-border bg-card px-4 py-8 text-card-foreground lg:block">
          <ul className="sticky top-6 grid gap-0.5">
            {sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  aria-current={active === section.id ? "true" : undefined}
                  onClick={() => setActive(section.id)}
                  className={cn(
                    "relative flex h-9 items-center rounded-button px-3 text-sm text-muted-foreground hover:text-foreground aria-[current]:bg-background aria-[current]:font-medium aria-[current]:text-foreground aria-[current]:shadow-sm",
                    focus
                  )}
                >
                  {active === section.id ? (
                    <span aria-hidden="true" className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-foreground" />
                  ) : null}
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="min-w-0">
          <div className="grid gap-10 px-5 py-8 sm:px-8 lg:px-10">
            <SettingsSection id="settings-profile" title="Profile" description="How you appear to colleagues and in messages sent on your behalf.">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-4 sm:px-5">
                <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-foreground text-lg font-medium text-background">
                  {profile.initials}
                </span>
                <div className="min-w-[9rem] flex-1 text-sm">
                  <p className="truncate font-medium">{values.name || "Your name"}</p>
                  <p className="truncate text-muted-foreground">
                    {profile.role}, {account}
                  </p>
                </div>
                <button type="button" onClick={onChangePhoto} className={cn(outlineButton, focus)}>
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 10.5v-8M4.75 5.5 8 2.25l3.25 3.25M2.5 10.5v2a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-2" />
                  </svg>
                  Change photo
                </button>
              </div>
              <SettingsRow label="Name" description="Shown on the calendar and in reminders." htmlFor={`${id}-name`}>
                <input
                  id={`${id}-name`}
                  type="text"
                  autoComplete="name"
                  value={values.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  className={cn(field, focus, "h-10 sm:w-72")}
                />
              </SettingsRow>
              <SettingsRow label="Email" description="Where sign-in links and notifications go." htmlFor={`${id}-email`}>
                <input
                  id={`${id}-email`}
                  type="email"
                  autoComplete="email"
                  value={values.email}
                  onChange={(event) => patch({ email: event.target.value })}
                  className={cn(field, focus, "h-10 sm:w-72")}
                />
              </SettingsRow>
            </SettingsSection>

            <SettingsSection id="settings-notifications" title="Notifications" description="What Harbor tells you about, and how.">
              {notifications.map((item) => (
                <SettingsRow
                  key={item.id}
                  label={item.label}
                  description={item.description}
                  htmlFor={`${id}-${item.id}`}
                  className="grid-cols-[minmax(0,1fr)_auto] items-center"
                >
                  <SettingsSwitch
                    id={`${id}-${item.id}`}
                    checked={Boolean(values.notifications[item.id])}
                    onCheckedChange={(checked) => patch({ notifications: { ...values.notifications, [item.id]: checked } })}
                  />
                </SettingsRow>
              ))}
            </SettingsSection>

            <SettingsSection id="settings-reminders" title="Reminders" description="The text every patient gets before a visit.">
              <SettingsRow label="Send the reminder" description="One text per visit. Replies come back to the front desk." htmlFor={`${id}-lead`}>
                <SettingsSelect
                  id={`${id}-lead`}
                  value={values.reminderLead}
                  onValueChange={(reminderLead) => patch({ reminderLead })}
                  options={leadOptions}
                />
              </SettingsRow>
              <SettingsRow
                stacked
                label="Message"
                description={`Write ${Object.keys(templateSample).map((key) => `{${key}}`).join(", ")} where the details should go.`}
                htmlFor={`${id}-template`}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <textarea
                      id={`${id}-template`}
                      rows={5}
                      value={values.template}
                      onChange={(event) => patch({ template: event.target.value })}
                      aria-describedby={`${id}-count`}
                      className={cn(field, focus, "block resize-none py-2.5 text-sm leading-relaxed")}
                    />
                    <p id={`${id}-count`} className="mt-2 text-sm tabular-nums text-muted-foreground">
                      {message.length} of {templateLimit * texts} characters, sent as {texts === 1 ? "1 text" : `${texts} texts`}
                    </p>
                  </div>
                  <figure data-slot="settings-preview" className="flex flex-col rounded-card border border-border bg-card p-4 text-card-foreground">
                    <figcaption className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                      <span>Preview</span>
                      <span>{lead}</span>
                    </figcaption>
                    <p className="mt-3 w-fit max-w-full rounded-2xl rounded-bl-sm bg-foreground px-3.5 py-2.5 text-sm leading-relaxed text-background [overflow-wrap:anywhere]">
                      {message}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">From {account}</p>
                  </figure>
                </div>
              </SettingsRow>
            </SettingsSection>

            <SettingsSection
              id="settings-danger"
              tone="danger"
              title="Danger zone"
              description="These change what patients can do, or remove data for good. Read each one before you press it."
            >
              <SettingsRow label={danger.pauseLabel} description={danger.pauseDescription}>
                <button type="button" onClick={onPause} className={cn(outlineButton, focus)}>
                  Pause booking
                </button>
              </SettingsRow>
              <SettingsRow label={danger.deleteLabel} description={danger.deleteDescription}>
                <button
                  ref={deleteRef}
                  type="button"
                  aria-expanded={confirming}
                  aria-controls={`${id}-confirm`}
                  onClick={() => (confirming ? closeConfirm() : setConfirming(true))}
                  className={cn(outlineButton, focus, "border-2 border-foreground")}
                >
                  Delete clinic
                </button>
              </SettingsRow>
              {confirming ? (
                <div
                  id={`${id}-confirm`}
                  role="group"
                  aria-label="Confirm deleting the clinic"
                  data-slot="settings-confirm"
                  className="bg-card px-4 py-4 text-card-foreground sm:px-5"
                  onKeyDown={(event) => {
                    if (event.key === "Escape") closeConfirm()
                  }}
                >
                  <p className="text-sm font-medium">{danger.consequence}</p>
                  <label htmlFor={`${id}-word`} className="mt-3 block text-sm text-muted-foreground">
                    Type <span className="font-medium text-foreground">{danger.confirmWord}</span> to confirm.
                  </label>
                  <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                    <input
                      ref={confirmRef}
                      id={`${id}-word`}
                      type="text"
                      autoComplete="off"
                      value={typed}
                      onChange={(event) => setTyped(event.target.value)}
                      className={cn(field, focus, "h-10 sm:max-w-64")}
                    />
                    <button
                      type="button"
                      disabled={typed.trim() !== danger.confirmWord}
                      onClick={async () => {
                        await onDelete?.()
                        closeConfirm()
                      }}
                      className={cn("inline-flex h-10 shrink-0 items-center justify-center rounded-button bg-foreground px-4 text-sm font-medium text-background disabled:pointer-events-none disabled:opacity-50", focus)}
                    >
                      Delete permanently
                    </button>
                    <button type="button" onClick={closeConfirm} className={cn(outlineButton, focus)}>
                      Keep the clinic
                    </button>
                  </div>
                </div>
              ) : null}
            </SettingsSection>
          </div>

          <p role="status" className="sr-only">
            {status}
          </p>
          {changes > 0 ? (
            <div data-slot="settings-save-bar" role="region" aria-label="Unsaved changes" className="sticky bottom-0 z-10 px-3 pb-3 sm:px-8 sm:pb-5 lg:px-10">
              <div className="flex items-center gap-2 rounded-card bg-foreground py-2.5 pl-4 pr-2.5 text-background shadow-xl">
                <p className="mr-auto flex items-center gap-2.5 whitespace-nowrap text-sm font-medium tabular-nums">
                  <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
                  {changes} unsaved<span className="hidden sm:inline">{changes === 1 ? " change" : " changes"}</span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setValues(saved)
                    setStatus("Changes discarded.")
                  }}
                  className={cn("inline-flex h-9 items-center rounded-button px-3 text-sm font-medium text-background underline decoration-background/50 underline-offset-4 hover:decoration-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background")}
                >
                  Discard
                </button>
                <button
                  type="button"
                  aria-busy={saving || undefined}
                  onClick={save}
                  className="relative inline-flex h-9 items-center justify-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-background"
                >
                  <span className={cn(saving && "invisible")}>Save<span className="hidden sm:inline"> changes</span></span>
                  {saving ? (
                    <span className="absolute inset-0 grid place-items-center">
                      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
                      </svg>
                      <span className="sr-only">Saving</span>
                    </span>
                  ) : null}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}
