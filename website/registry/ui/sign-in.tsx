"use client"

// designlang UI: sign-in.
// Written for the library; no third-party code.
// A whole sign-in screen: the form on one side, and a panel with a drawn day
// list and one customer quote on the other. Errors are announced and tied to
// their fields; the submit button keeps its width while it waits.

import * as React from "react"

import { cn } from "@/lib/utils"

export type SignInValues = { email: string; password: string; remember: boolean }
export type SignInErrors = { email?: string; password?: string; form?: string }

export type SignInQuote = {
  text: string
  name: string
  role: string
  initials?: string
}

export type SignInVisit = {
  time: string
  patient: string
  detail: string
  state?: "confirmed" | "arrived" | "waiting"
}

export type SignInProps = {
  brand?: string
  title?: string
  description?: string
  defaultEmail?: string
  defaultRemember?: boolean
  /** Return errors (or a promise of them) to show them; return nothing on success. */
  onSubmit?: (values: SignInValues) => void | SignInErrors | Promise<void | SignInErrors>
  /** Shows the single sign-on button when set. */
  onSingleSignOn?: () => void
  singleSignOnLabel?: string
  forgotHref?: string
  signUpHref?: string
  /** Errors from the server, shown as if the form had just been sent. */
  errors?: SignInErrors
  /** A line for the live region after a successful sign-in. */
  status?: string
  quote?: SignInQuote
  /** The drawn day list on the panel. */
  visits?: SignInVisit[]
  visitsTitle?: string
  /** Replaces the drawn visual. */
  visual?: React.ReactNode
  /** Which side the panel sits on at desktop widths. */
  panelSide?: "left" | "right"
  className?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const field =
  "h-11 w-full min-w-0 rounded-button border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground aria-invalid:border-foreground aria-invalid:ring-1 aria-invalid:ring-foreground"

const defaultQuote: SignInQuote = {
  text: "The front desk used to spend the first hour of the day on the phone. Now the list is full before we unlock the door.",
  name: "Dr Ngozi Okafor",
  role: "Owner, Northgate Dental",
  initials: "NO",
}

const defaultVisits: SignInVisit[] = [
  { time: "08:30", patient: "Priya Raman", detail: "Check-up, Room 1", state: "arrived" },
  { time: "09:00", patient: "Tom Whitlock", detail: "Filling, Room 2", state: "arrived" },
  { time: "09:45", patient: "Elena Sousa", detail: "Hygienist, Room 1", state: "confirmed" },
  { time: "10:30", patient: "Marcus Bell", detail: "New patient, Room 3", state: "confirmed" },
  { time: "11:15", patient: "Waiting list", detail: "2 people can take this time", state: "waiting" },
]

export function SignIn({
  brand = "Harbor",
  title = "Sign in to your clinic",
  description = "Use the email your clinic invited you with.",
  defaultEmail = "",
  defaultRemember = true,
  onSubmit,
  onSingleSignOn,
  singleSignOnLabel = "Continue with single sign-on",
  forgotHref = "#forgot-password",
  signUpHref = "#sign-up",
  errors: givenErrors,
  status,
  quote = defaultQuote,
  visits = defaultVisits,
  visitsTitle = "Thursday 14 May",
  visual,
  panelSide = "right",
  className,
}: SignInProps) {
  const id = React.useId()
  const [errors, setErrors] = React.useState<SignInErrors>(givenErrors ?? {})
  const [loading, setLoading] = React.useState(false)
  const [show, setShow] = React.useState(false)
  const emailRef = React.useRef<HTMLInputElement>(null)
  const passwordRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (givenErrors) setErrors(givenErrors)
  }, [givenErrors])

  function fail(next: SignInErrors) {
    setErrors(next)
    if (next.email) emailRef.current?.focus()
    else if (next.password) passwordRef.current?.focus()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return
    const data = new FormData(event.currentTarget)
    const values: SignInValues = {
      email: String(data.get("email") ?? "").trim(),
      password: String(data.get("password") ?? ""),
      remember: data.get("remember") === "on",
    }
    const found: SignInErrors = {}
    if (!values.email) found.email = "Enter your email address."
    else if (!/^\S+@\S+\.\S+$/.test(values.email))
      found.email = "That does not look like an email address. Check for a missing @ or dot."
    if (!values.password) found.password = "Enter your password."
    if (found.email || found.password) return fail(found)

    setErrors({})
    setLoading(true)
    try {
      const result = await onSubmit?.(values)
      if (result && (result.email || result.password || result.form)) fail(result)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      data-slot="sign-in"
      className={cn(
        "grid overflow-hidden rounded-card border border-border bg-background text-foreground lg:min-h-[44rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]",
        className
      )}
    >
      <div
        data-slot="sign-in-form"
        className={cn(
          "flex flex-col px-5 py-6 sm:px-10 sm:py-8",
          panelSide === "left" && "lg:order-2"
        )}
      >
        <p className="flex items-center gap-2.5 font-pack-heading">
          <BrandMark />
          {brand}
        </p>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 motion-safe:animate-pack-rise">
          <h1 className="text-3xl font-pack-display tracking-display text-balance">
            {title}
          </h1>
          <p className="mt-2 text-muted-foreground">{description}</p>

          {onSingleSignOn ? (
            <>
              <button
                type="button"
                onClick={onSingleSignOn}
                className={cn(
                  "mt-8 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground hover:bg-card",
                  focus
                )}
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="5" cy="8" r="2.75" />
                  <path d="M7.75 8h6.5M12 8v2.5M14.25 8v1.75" />
                </svg>
                {singleSignOnLabel}
              </button>
              <p className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
                or with your password
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </p>
            </>
          ) : null}

          <form noValidate onSubmit={handleSubmit} className={onSingleSignOn ? "mt-6" : "mt-8"}>
            <div role="alert">
              {errors.form ? (
                <p className="mb-5 flex gap-2.5 rounded-button border border-foreground px-3 py-2.5 text-sm font-medium">
                  <AlertIcon className="mt-0.5" />
                  {errors.form}
                </p>
              ) : null}
            </div>

            <label htmlFor={`${id}-email`} className="text-sm font-medium">
              Email
            </label>
            <input
              ref={emailRef}
              id={`${id}-email`}
              name="email"
              type="email"
              autoComplete="username"
              defaultValue={defaultEmail}
              placeholder="you@clinic.com"
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? `${id}-email-error` : undefined}
              className={cn(field, focus, "mt-2")}
            />
            <FieldError id={`${id}-email-error`} message={errors.email} />

            <div className="mt-5 flex items-baseline justify-between gap-4">
              <label htmlFor={`${id}-password`} className="text-sm font-medium">
                Password
              </label>
              <a
                href={forgotHref}
                className={cn(
                  "rounded-sm text-sm text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground",
                  focus
                )}
              >
                Forgot password
              </a>
            </div>
            <div className="relative mt-2">
              <input
                ref={passwordRef}
                id={`${id}-password`}
                name="password"
                type={show ? "text" : "password"}
                autoComplete="current-password"
                aria-invalid={errors.password ? true : undefined}
                aria-describedby={errors.password ? `${id}-password-error` : undefined}
                className={cn(field, focus, "pr-12")}
              />
              <button
                type="button"
                onClick={() => setShow((value) => !value)}
                aria-label={show ? "Hide password" : "Show password"}
                className={cn(
                  "absolute inset-y-1 right-1 grid w-9 place-items-center rounded-button text-muted-foreground hover:text-foreground",
                  focus
                )}
              >
                <EyeIcon off={show} />
              </button>
            </div>
            <FieldError id={`${id}-password-error`} message={errors.password} />

            <label className="mt-5 flex w-fit cursor-pointer items-center gap-2.5 text-sm">
              <span className="relative grid size-[1.125rem] place-items-center">
                <input
                  type="checkbox"
                  name="remember"
                  defaultChecked={defaultRemember}
                  className={cn(
                    "peer size-full cursor-pointer appearance-none rounded-[0.3125rem] border border-input bg-background checked:border-foreground checked:bg-foreground",
                    focus
                  )}
                />
                <svg aria-hidden="true" viewBox="0 0 12 12" className="pointer-events-none absolute size-3 text-background opacity-0 peer-checked:opacity-100" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
                </svg>
              </span>
              Keep me signed in on this device
            </label>

            <button
              type="submit"
              aria-busy={loading || undefined}
              aria-disabled={loading || undefined}
              className={cn(
                "relative mt-7 inline-flex h-11 w-full items-center justify-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90",
                focus
              )}
            >
              <span className={cn("inline-flex items-center gap-2", loading && "invisible")}>
                Sign in
                <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M2 6h8M6.5 2.5 10 6l-3.5 3.5" />
                </svg>
              </span>
              {loading ? (
                <span className="absolute inset-0 grid place-items-center">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M8 1.5a6.5 6.5 0 1 1-6.5 6.5" />
                  </svg>
                  <span className="sr-only">Signing in</span>
                </span>
              ) : null}
            </button>
            <p role="status" className="mt-3 text-sm font-medium empty:hidden">
              {status || null}
            </p>
          </form>
        </div>

        <p className="text-sm text-muted-foreground">
          New to {brand}?{" "}
          <a
            href={signUpHref}
            className={cn(
              "rounded-sm font-medium text-foreground underline decoration-input underline-offset-4 hover:decoration-foreground",
              focus
            )}
          >
            Create a clinic account
          </a>
        </p>
      </div>

      <aside
        data-slot="sign-in-panel"
        className={cn(
          "relative flex flex-col justify-between gap-10 overflow-hidden border-t border-border bg-card px-5 py-8 text-card-foreground sm:px-10 lg:border-t-0 lg:py-12",
          panelSide === "left" ? "lg:order-1 lg:border-r" : "lg:border-l"
        )}
      >
        <div className="hidden lg:block">
          {visual ?? <DayList title={visitsTitle} visits={visits} />}
        </div>
        <figure className="max-w-md">
          <svg aria-hidden="true" viewBox="0 0 24 18" className="h-4 w-auto" fill="currentColor">
            <path d="M0 18V10.5C0 4.6 3.4 1 9.4 0l.9 2.6C7.2 3.5 5.6 5.4 5.4 8H10v10H0Zm13.6 0V10.5c0-5.9 3.4-9.5 9.4-10.5l.9 2.6c-3.1.9-4.7 2.8-4.9 5.4h4.6v10h-10Z" />
          </svg>
          <blockquote className="mt-4 text-xl font-pack-heading leading-snug tracking-tight text-pretty">
            {quote.text}
          </blockquote>
          <figcaption className="mt-5 flex items-center gap-3 text-sm">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-foreground text-sm font-medium text-background">
              {quote.initials ?? quote.name.slice(0, 1)}
            </span>
            <span>
              <span className="block font-medium">{quote.name}</span>
              <span className="block text-muted-foreground">{quote.role}</span>
            </span>
          </figcaption>
        </figure>
      </aside>
    </div>
  )
}

function FieldError({ id, message }: { id: string; message?: string }) {
  return (
    <p id={id} role="alert" className="mt-2 flex gap-2 text-sm font-medium empty:hidden">
      {message ? (
        <>
          <AlertIcon className="mt-0.5" />
          {message}
        </>
      ) : null}
    </p>
  )
}

// The drawn product visual: today's list, with a note pinned over its corner.
function DayList({ title, visits }: { title: string; visits: SignInVisit[] }) {
  return (
    <div className="relative pb-11 pr-6">
      <p className="sr-only">
        A sample of the day list in {title}: {visits.length} visits.
      </p>
      <div aria-hidden="true">
        <div className="absolute inset-x-4 bottom-8 top-4 rounded-card border border-border bg-background" />
        <div className="relative overflow-hidden rounded-card border border-border bg-background text-foreground shadow-xl">
          <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5">
            <div>
              <p className="text-xs text-muted-foreground">Today</p>
              <p className="font-pack-heading leading-tight">{title}</p>
            </div>
            <div className="flex gap-1 rounded-button border border-border p-0.5 text-xs">
              <span className="rounded-[calc(var(--radius-button,0.375rem)-2px)] bg-foreground px-2.5 py-1 font-medium text-background">Day</span>
              <span className="px-2.5 py-1 text-muted-foreground">Week</span>
            </div>
          </div>
          <ul className="divide-y divide-border">
            {visits.map((visit) => (
              <li key={visit.time} className="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3">
                <span className="text-sm tabular-nums text-muted-foreground">{visit.time}</span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{visit.patient}</span>
                  <span className="block truncate text-xs text-muted-foreground">{visit.detail}</span>
                </span>
                <VisitState state={visit.state} />
              </li>
            ))}
          </ul>
        </div>
        <div className="absolute bottom-0 right-0 flex items-center gap-3 rounded-card bg-foreground py-3 pl-3 pr-4 text-background shadow-xl">
          <span className="grid size-8 place-items-center rounded-full bg-primary text-primary-foreground">
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" />
            </svg>
          </span>
          <span className="text-xs leading-tight">
            <span className="block text-sm font-medium">14 reminders sent</span>
            12 confirmed by text
          </span>
        </div>
      </div>
    </div>
  )
}

function VisitState({ state }: { state?: SignInVisit["state"] }) {
  if (state === "arrived")
    return (
      <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-foreground px-2.5 text-xs font-medium text-background">
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2.5 6.5 2.25 2.25L9.5 3.5" />
        </svg>
        Arrived
      </span>
    )
  if (state === "waiting")
    return (
      <span className="inline-flex h-6 items-center rounded-full border border-dashed border-input px-2.5 text-xs text-foreground">
        Offer
      </span>
    )
  return (
    <span className="inline-flex h-6 items-center rounded-full border border-border px-2.5 text-xs text-foreground">
      Confirmed
    </span>
  )
}

function BrandMark() {
  return (
    <span aria-hidden="true" className="grid size-7 place-items-center rounded-[0.5rem] bg-foreground text-background">
      <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round">
        <path d="M4.5 3.5v9M11.5 3.5v9M4.5 8.5c2.3-2 4.7-2 7 0" />
      </svg>
    </span>
  )
}

function AlertIcon({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className={cn("size-4 shrink-0", className)} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.75v3.75M8 11v.25" />
    </svg>
  )
}

function EyeIcon({ off }: { off: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" />
      <circle cx="8" cy="8" r="2" />
      {off ? <path d="m2.5 2.5 11 11" /> : null}
    </svg>
  )
}
