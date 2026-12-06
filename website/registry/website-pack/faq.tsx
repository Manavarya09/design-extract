"use client"

// designlang Website pack: frequently asked questions.
// Written for the pack; no third-party code. The keyboard behaviour follows
// the WAI-ARIA accordion pattern: Enter or Space toggles, Up, Down, Home and
// End move between questions.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FaqItem = { question: string; answer: string }

export type FaqProps = {
  title?: string
  description?: string
  contact?: { label: string; href: string }
  items?: FaqItem[]
  /** Index of the question open at first, or -1 for none. */
  defaultOpen?: number
  className?: string
}

const defaultItems: FaqItem[] = [
  { question: "Do patients need an account to book?", answer: "No. They pick a time, give a name and a phone number, and get a confirmation by text. There is nothing to sign up for or remember." },
  { question: "Can we keep taking bookings by phone?", answer: "Yes. Staff add phone bookings to the same calendar, and those patients get the same reminders as everyone else." },
  { question: "What happens to our existing appointments?", answer: "Import them from Google Calendar, Outlook or a spreadsheet. Harbor shows you every row it could not read before anything is saved." },
  { question: "How much do text reminders cost?", answer: "They are included in every plan for the countries listed on the pricing page. There is no charge per message." },
  { question: "Is patient information kept private?", answer: "Bookings are encrypted in transit and at rest, and only the staff you invite can see them. You can export or delete everything from settings." },
]

export function Faq({
  title = "Questions clinics ask first",
  description = "If yours is not here, write to us and a person will answer.",
  contact = { label: "hello@harbor.example", href: "mailto:hello@harbor.example" },
  items = defaultItems,
  defaultOpen = 0,
  className,
}: FaqProps) {
  const [open, setOpen] = React.useState<Set<number>>(
    () => new Set(defaultOpen >= 0 ? [defaultOpen] : [])
  )
  const baseId = React.useId()
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([])

  function toggle(index: number) {
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = items.length - 1
    const target =
      event.key === "ArrowDown" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowUp" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null
    if (target === null) return
    event.preventDefault()
    buttons.current[target]?.focus()
  }

  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-10 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-4">
          <h2 className="text-title font-pack-display tracking-display text-balance">
            {title}
          </h2>
          <p className="mt-4 text-body text-muted-foreground">{description}</p>
          {contact ? (
            <a
              href={contact.href}
              className="mt-3 inline-block rounded-button text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {contact.label}
            </a>
          ) : null}
        </div>

        <div className="border-t border-border lg:col-span-8">
          {items.map((item, index) => {
            const isOpen = open.has(index)
            const buttonId = `${baseId}-q-${index}`
            const panelId = `${baseId}-a-${index}`
            return (
              <div key={item.question} className="border-b border-border">
                <h3>
                  <button
                    ref={(node) => {
                      buttons.current[index] = node
                    }}
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggle(index)}
                    onKeyDown={(event) => onKeyDown(event, index)}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left text-lg font-pack-heading tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {item.question}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className={cn(
                        "size-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none",
                        isOpen && "rotate-45"
                      )}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    >
                      <path d="M8 2.5v11M2.5 8h11" />
                    </svg>
                  </button>
                </h3>
                {/* Rows animate from 0fr to 1fr; `inert` keeps a closed
                    answer out of the tab order and away from screen readers. */}
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  inert={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-200 motion-reduce:transition-none",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                  )}
                >
                  <div className="overflow-hidden">
                    <p className="max-w-[62ch] pb-6 text-body text-muted-foreground">
                      {item.answer}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
