"use client"

// designlang UI: sign-up.
// Written for the library; no third-party code.
// A whole sign-up screen: the form with a live password strength meter and
// the rules it checks, beside a short list of what happens next and a drawn
// preview of the booking page, which takes the clinic name as it is typed.

import * as React from "react"

import { cn } from "@/lib/utils"

export type SignUpValues = {
  name: string
  email: string
  clinic: string
  password: string
  terms: boolean
}
export type SignUpErrors = Partial<Record<keyof SignUpValues | "form", string>>

export type PasswordRule = { label: string; test: (password: string) => boolean }

export type SignUpProps = {
  brand?: string
  title?: string
  description?: string
  defaultValues?: Partial<SignUpValues>
  /** Return errors (or a promise of them) to show them; return nothing on success. */
  onSubmit?: (values: SignUpValues) => void | SignUpErrors | Promise<void | SignUpErrors>
  submitLabel?: string
  /** The checks the meter counts. */
  rules?: PasswordRule[]
  /** How many rules a password must meet before the form will send. */
  minimumRules?: number
  termsHref?: string
  privacyHref?: string
  signInHref?: string
  /** The address the booking page will live under, without the clinic part. */
  pageHost?: string
  nextTitle?: string
  next?: { title: string; detail: string }[]
  /** A line for the live region after the account is made. */
  status?: string
  className?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const field =
  "h-11 w-full min-w-0 rounded-button border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground"
const link =
  "rounded-sm font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground"

export const defaultPasswordRules: PasswordRule[] = [
  { label: "10 characters or more", test: (p) => p.length >= 10 },
  { label: "Upper and lower case", test: (p) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
  { label: "A symbol, such as ! or ?", test: (p) => /[^A-Za-z0-9\s]/.test(p) },
]

const defaultNext = [
  { title: "We build your booking page", detail: "Opening hours and a first visit type are filled in. Change them in two minutes." },
  { title: "Bring your calendar", detail: "Import from Google, Outlook or a spreadsheet so nobody is double booked." },
  { title: "Take the first booking", detail: "Share the link or put the button on your site. Reminders go out by text." },
]

const strengthWords = ["Not set", "Weak", "Fair", "Good", "Strong"]

const slugOf = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "your-clinic"
const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]?.toUpperCase()).join("") || "YC"

export function SignUp({
  brand = "Harbor",
  title = "Create your clinic account",
  description = "Free for 14 days with every feature. No card needed.",
  defaultValues,
  onSubmit,
  submitLabel = "Create account",
  rules = defaultPasswordRules,
  minimumRules = 3,
  termsHref = "#terms",
  privacyHref = "#privacy",
  signInHref = "#sign-in",
  pageHost = "harbor.app",
  nextTitle = "What happens next",
  next = defaultNext,
  status,
  className,
}: SignUpProps) {
  const id = React.useId()
  const formRef = React.useRef<HTMLFormElement>(null)
  const [values, setValues] = React.useState<SignUpValues>({
    name: "",
    email: "",
    clinic: "",
    password: "",
    terms: false,
    ...defaultValues,
  })
  const [errors, setErrors] = React.useState<SignUpErrors>({})
  const [loading, setLoading] = React.useState(false)
  const [show, setShow] = React.useState(false)

  const set = <K extends keyof SignUpValues>(key: K, value: SignUpValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }

  const met = rules.map((rule) => rule.test(values.password))
  const count = met.filter(Boolean).length
  const need = Math.min(minimumRules, rules.length)
  const level = values.password ? Math.max(1, Math.round((count / rules.length) * 4)) : 0
  const strength = strengthWords[level]

  function fail(next: SignUpErrors) {
    setErrors(next)
    const first = (["name", "email", "clinic", "password", "terms"] as const).find((key) => next[key])
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const found: SignUpErrors = {}
    if (!values.name.trim()) found.name = "Enter your name."
    if (!values.email.trim()) found.email = "Enter your work email."
    else if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) found.email = "Check the address for a missing @ or dot."
    if (!values.clinic.trim()) found.clinic = "Enter the name patients know your clinic by."
    if (!values.password) found.password = "Choose a password."
    else if (count < need) found.password = `Make the password stronger: it meets ${count} of the ${rules.length} rules and needs ${need}.`
    if (!values.terms) found.terms = "Tick the box to agree before you continue."
    if (Object.keys(found).length) return fail(found)

    setErrors({})
    setLoading(true)
    try {
      const result = await onSubmit?.(values)
      if (result && Object.values(result).some(Boolean)) fail(result)
    } finally {
      setLoading(false)
    }
  }

  const text = (key: "name" | "email" | "clinic", extra?: string) => ({
    id: `${id}-${key}`,
    name: key,
    value: values[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => set(key, event.target.value),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": cn(errors[key] && `${id}-${key}-error`, extra) || undefined,
    className: cn(field, focus, "mt-2"),
  })

  return (
    <div
      data-slot="sign-up"
      className={cn(
        "overflow-hidden rounded-card border border-border bg-background text-foreground",
        className
      )}
    >
      <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-8">
        <p className="flex items-center gap-2.5 font-pack-heading">
          <span aria-hidden="true" className="grid size-7 place-items-center rounded-[0.5rem] bg-foreground text-background">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
              <path d="M4.5 3.5v9M11.5 3.5v9M4.5 8.5c2.3-2 4.7-2 7 0" />
            </svg>
          </span>
          {brand}
        </p>
        <p className="text-right text-sm text-muted-foreground">
          <span className="hidden sm:inline">Already have an account? </span>
          <a href={signInHref} className={cn(link, focus)}>
            Sign in
          </a>
        </p>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)]">
        <div data-slot="sign-up-form" className="px-5 py-8 sm:px-10 sm:py-10 lg:order-2 lg:px-12">
          <h1 className="text-3xl font-pack-display tracking-display text-balance">{title}</h1>
          <p className="mt-2 text-muted-foreground">{description}</p>

          <form ref={formRef} noValidate onSubmit={handleSubmit} className="mt-8">
            <div role="alert">
              {errors.form ? (
                <p className="mb-5 flex gap-2.5 rounded-button border border-foreground px-3 py-2.5 text-sm font-medium">
                  <AlertIcon />
                  {errors.form}
                </p>
              ) : null}
            </div>

            <div className="grid gap-x-4 gap-y-5 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div>
                <label htmlFor={`${id}-name`} className="text-sm font-medium">Your name</label>
                <input type="text" autoComplete="name" placeholder="Amara Diallo" {...text("name")} />
                <FieldError id={`${id}-name-error`} message={errors.name} />
              </div>
              <div>
                <label htmlFor={`${id}-email`} className="text-sm font-medium">Work email</label>
                <input type="email" autoComplete="email" placeholder="you@clinic.com" {...text("email")} />
                <FieldError id={`${id}-email-error`} message={errors.email} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor={`${id}-clinic`} className="text-sm font-medium">Clinic name</label>
                <input type="text" autoComplete="organization" placeholder="Northgate Dental" {...text("clinic", `${id}-clinic-hint`)} />
                <FieldError id={`${id}-clinic-error`} message={errors.clinic} />
                <p id={`${id}-clinic-hint`} className="mt-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                  Your booking page will be at{" "}
                  <span className="font-medium text-foreground">
                    {pageHost}/{slugOf(values.clinic)}
                  </span>
                </p>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor={`${id}-password`} className="text-sm font-medium">Password</label>
                <div className="relative mt-2">
                  <input
                    id={`${id}-password`}
                    name="password"
                    type={show ? "text" : "password"}
                    autoComplete="new-password"
                    value={values.password}
                    onChange={(event) => set("password", event.target.value)}
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={cn(errors.password && `${id}-password-error`, `${id}-rules`)}
                    className={cn(field, focus, "pr-12")}
                  />
                  <button
                    type="button"
                    onClick={() => setShow((value) => !value)}
                    aria-label={show ? "Hide password" : "Show password"}
                    className={cn("absolute inset-y-1 right-1 grid w-9 place-items-center rounded-button text-muted-foreground hover:text-foreground", focus)}
                  >
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
                      <circle cx="8" cy="8" r="2" />
                      {show ? <path d="m2.5 2.5 11 11" /> : null}
                    </svg>
                  </button>
                </div>
                <FieldError id={`${id}-password-error`} message={errors.password} />

                <div data-slot="password-strength" className="mt-3 rounded-button border border-border bg-card p-3.5 text-card-foreground">
                  <div className="flex items-center gap-3">
                    <div
                      role="meter"
                      aria-label="Password strength"
                      aria-valuemin={0}
                      aria-valuemax={4}
                      aria-valuenow={level}
                      aria-valuetext={strength}
                      className="grid flex-1 grid-cols-4 gap-1"
                    >
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={cn("h-1.5 rounded-full transition-colors duration-200 motion-reduce:transition-none", step <= level ? "bg-foreground" : "bg-input/40")}
                        />
                      ))}
                    </div>
                    <p aria-live="polite" className="w-14 text-right text-sm font-medium tabular-nums">
                      {strength}
                    </p>
                  </div>
                  <ul id={`${id}-rules`} className="mt-3 grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
                    {rules.map((rule, index) => (
                      <li key={rule.label} className={cn("flex items-center gap-2", met[index] ? "text-foreground" : "text-muted-foreground")}>
                        <span
                          aria-hidden="true"
                          className={cn("grid size-4 shrink-0 place-items-center rounded-full border", met[index] ? "border-foreground bg-foreground text-background" : "border-input")}
                        >
                          {met[index] ? (
                            <svg viewBox="0 0 12 12" className="size-2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                            </svg>
                          ) : null}
                        </span>
                        {rule.label}
                        <span className="sr-only">{met[index] ? ", met" : ", not met yet"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            <label className="mt-6 flex cursor-pointer items-start gap-2.5 text-sm">
              <span className="relative mt-px grid size-[1.125rem] shrink-0 place-items-center">
                <input
                  type="checkbox"
                  name="terms"
                  checked={values.terms}
                  onChange={(event) => set("terms", event.target.checked)}
                  aria-invalid={errors.terms ? true : undefined}
                  aria-describedby={errors.terms ? `${id}-terms-error` : undefined}
                  className={cn("peer size-full cursor-pointer appearance-none rounded-[0.3125rem] border border-input bg-background checked:border-foreground checked:bg-foreground aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground", focus)}
                />
                <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute size-3 text-background opacity-0 peer-checked:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                </svg>
              </span>
              <span className="text-muted-foreground">
                I agree to the{" "}
                <a href={termsHref} className={cn(link, focus)}>terms of service</a> and the{" "}
                <a href={privacyHref} className={cn(link, focus)}>privacy notice</a>.
              </span>
            </label>
            <FieldError id={`${id}-terms-error`} message={errors.terms} />

            <div className="mt-7 flex flex-col gap-x-5 gap-y-3 sm:flex-row sm:items-center">
              <button
                type="submit"
                aria-busy={loading || undefined}
                aria-disabled={loading || undefined}
                className={cn("relative inline-flex h-11 shrink-0 items-center justify-center rounded-button bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90", focus)}
              >
                <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>
                  {submitLabel}
                  <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
                  </svg>
                </span>
                {loading ? (
                  <span className="absolute inset-0 grid place-items-center">
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
                    </svg>
                    <span className="sr-only">Creating your account</span>
                  </span>
                ) : null}
              </button>
              <p className="text-sm text-muted-foreground">
                We send one email to confirm the address.
              </p>
            </div>
            <p role="status" className="mt-3 text-sm font-medium empty:hidden">
              {status || null}
            </p>
          </form>
        </div>

        <aside
          data-slot="sign-up-next"
          className="flex flex-col gap-8 border-t border-border bg-card px-5 py-8 text-card-foreground sm:px-10 sm:py-10 lg:order-1 lg:border-r lg:border-t-0"
        >
          <div>
            <h2 className="font-pack-heading">{nextTitle}</h2>
            <ol className="mt-5">
              {next.map((item, index) => (
                <li key={item.title} className="relative flex gap-4 pb-6 last:pb-0">
                  {index < next.length - 1 ? (
                    <span aria-hidden="true" className="absolute bottom-0 left-3.5 top-7 w-px -translate-x-1/2 bg-input/50" />
                  ) : null}
                  <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full border border-input bg-background text-xs font-medium tabular-nums text-foreground">
                    {index + 1}
                  </span>
                  <div className="pt-0.5 text-sm">
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-muted-foreground">{item.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <PagePreview clinic={values.clinic} host={pageHost} />
        </aside>
      </div>
    </div>
  )
}

// A small drawn copy of the booking page the account will start with.
function PagePreview({ clinic, host }: { clinic: string; host: string }) {
  const name = clinic.trim() || "Your clinic"
  const days = [
    { day: "Mon", date: "18" },
    { day: "Tue", date: "19" },
    { day: "Wed", date: "20" },
    { day: "Thu", date: "21" },
  ]
  const times = ["09:00", "09:30", "11:00", "13:30", "14:00", "16:30"]
  return (
    <div className="mt-auto">
      <p className="text-sm font-medium">The page your patients will see</p>
      <p className="sr-only">
        A sample booking page for {name} at {host}/{slugOf(clinic)}, with days and times to choose from.
      </p>
      <div aria-hidden="true" className="mt-3 overflow-hidden rounded-card border border-border bg-background text-foreground shadow-xl">
        <div className="flex items-center gap-3 border-b border-border px-3 py-2">
          <span className="flex gap-1">
            <span className="size-2 rounded-full bg-input/60" />
            <span className="size-2 rounded-full bg-input/60" />
            <span className="size-2 rounded-full bg-input/60" />
          </span>
          <span className="min-w-0 flex-1 truncate rounded-full border border-border px-3 py-0.5 text-xs text-muted-foreground">
            {host}/{slugOf(clinic)}
          </span>
        </div>
        <div className="p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-xs font-medium text-primary-foreground">
              {initialsOf(clinic)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-pack-heading leading-tight">{name}</p>
              <p className="text-xs text-muted-foreground">Check-up, 30 minutes</p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-1.5">
            {days.map((item, index) => (
              <span key={item.date} className={cn("flex flex-col items-center rounded-button border py-1.5", index === 1 ? "border-foreground bg-foreground text-background" : "border-border")}>
                <span className="text-[0.625rem]">{item.day}</span>
                <span className="text-sm font-medium leading-tight">{item.date}</span>
              </span>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {times.map((time, index) => (
              <span key={time} className={cn("grid h-7 place-items-center rounded-button border text-xs tabular-nums", index === 2 ? "border-transparent bg-primary font-medium text-primary-foreground" : "border-border")}>
                {time}
              </span>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
            <span>
              <span className="block text-muted-foreground">Your visit</span>
              Tue 19 May, 11:00
            </span>
            <span className="inline-flex h-7 items-center rounded-button bg-foreground px-3 font-medium text-background">Confirm</span>
          </div>
        </div>
      </div>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <p id={id} role="alert" className="mt-2 flex gap-2 text-sm font-medium empty:hidden">
      {message ? (
        <>
          <AlertIcon />
          {message}
        </>
      ) : null}
    </p>
  )
}

function AlertIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75v3.75M8 11v.25" />
    </svg>
  )
}
