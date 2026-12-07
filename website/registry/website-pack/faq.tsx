"use client"

// designlang Website pack: frequently asked questions.
// Written for the pack; no third-party code. The keyboard behaviour follows
// the accordion pattern in the WAI-ARIA Authoring Practices: each question is
// a button in a heading, Enter or Space toggles it, and Up, Down, Home and
// End move between questions. Topics filter the list.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FaqItem = { question: string; answer: string; topic?: string }

export type FaqProps = {
  title?: string
  description?: string
  /** Who answers, shown as a small card under the heading. */
  contact?: { label: string; href: string; people?: string[]; note?: string }
  items?: FaqItem[]
  /** Shows the topic filter when items carry topics. */
  filter?: boolean
  /** Index of the question open at first, or -1 for none. */
  defaultOpen?: number
  className?: string
}

const defaultItems: FaqItem[] = [
  { topic: "Booking", question: "Do patients need an account to book?", answer: "No. They pick a time, give a name and a phone number, and get a confirmation by text. There is nothing to sign up for or remember." },
  { topic: "Booking", question: "Can we keep taking bookings by phone?", answer: "Yes. Staff add phone bookings to the same calendar, and those patients get the same reminders as everyone else." },
  { topic: "Setting up", question: "What happens to our existing appointments?", answer: "Import them from Google Calendar, Outlook or a spreadsheet. Harbor shows you every row it could not read before anything is saved." },
  { topic: "Setting up", question: "How much do text reminders cost?", answer: "They are included in every plan for the countries listed on the pricing page. There is no charge per message." },
  { topic: "Privacy", question: "Is patient information kept private?", answer: "Bookings are encrypted in transit and at rest, and only the staff you invite can see them. You can export or delete everything from settings." },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function Faq({
  title = "Questions clinics ask first",
  description = "If yours is not here, write to us and a person will answer.",
  contact = {
    label: "hello@harbor.example",
    href: "mailto:hello@harbor.example",
    people: ["KO", "RS", "JL"],
    note: "Answered by the support team, usually within two hours.",
  },
  items = defaultItems,
  filter = true,
  defaultOpen = 0,
  className,
}: FaqProps) {
  const [open, setOpen] = React.useState<Set<string>>(
    () => new Set(defaultOpen >= 0 && items[defaultOpen] ? [items[defaultOpen].question] : [])
  )
  const [topic, setTopic] = React.useState<string | null>(null)
  const baseId = React.useId()
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([])

  const topics = Array.from(
    new Set(items.map((item) => item.topic).filter(Boolean))
  ) as string[]
  const shown = topic ? items.filter((item) => item.topic === topic) : items

  function toggle(question: string) {
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(question)) next.delete(question)
      else next.add(question)
      return next
    })
  }

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = shown.length - 1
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
            <div className="mt-7 rounded-card border border-border bg-card p-5 text-card-foreground">
              {contact.people?.length ? (
                <span aria-hidden="true" className="flex -space-x-2">
                  {contact.people.map((initials) => (
                    <span
                      key={initials}
                      className="grid size-9 place-items-center rounded-full border-2 border-card bg-background text-xs font-medium text-foreground"
                    >
                      {initials}
                    </span>
                  ))}
                </span>
              ) : null}
              {contact.note ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {contact.note}
                </p>
              ) : null}
              <a
                href={contact.href}
                className={cn(
                  "mt-3 inline-block rounded-button text-sm font-medium underline decoration-input underline-offset-4 transition-colors hover:decoration-foreground motion-reduce:transition-none",
                  focus
                )}
              >
                {contact.label}
              </a>
            </div>
          ) : null}
        </div>

        <div className="lg:col-span-8">
          {filter && topics.length > 1 ? (
            <div
              role="group"
              aria-label="Show questions about"
              className="mb-5 flex flex-wrap gap-2"
            >
              {[null, ...topics].map((name) => (
                <button
                  key={name ?? "all"}
                  type="button"
                  aria-pressed={topic === name}
                  onClick={() => setTopic(name)}
                  className={cn(
                    "inline-flex h-8 items-center rounded-full border border-input px-3.5 text-sm transition-colors hover:border-foreground aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background motion-reduce:transition-none",
                    focus
                  )}
                >
                  {name ?? "All"}
                </button>
              ))}
            </div>
          ) : null}

          <div className="grid gap-2">
            {shown.map((item, index) => {
              const isOpen = open.has(item.question)
              const key = items.indexOf(item)
              const buttonId = `${baseId}-q-${key}`
              const panelId = `${baseId}-a-${key}`
              return (
                <div
                  key={item.question}
                  className={cn(
                    "rounded-card border transition-colors motion-reduce:transition-none",
                    isOpen
                      ? "border-border bg-card text-card-foreground"
                      : "border-border hover:border-input"
                  )}
                >
                  <h3>
                    <button
                      ref={(node) => {
                        buttons.current[index] = node
                      }}
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggle(item.question)}
                      onKeyDown={(event) => onKeyDown(event, index)}
                      className={cn(
                        "flex w-full items-center justify-between gap-6 rounded-card px-5 py-4 text-left text-lg font-pack-heading tracking-tight",
                        focus
                      )}
                    >
                      {item.question}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-full border border-input transition-[transform,background-color,color,border-color] duration-200 motion-reduce:transition-none",
                          isOpen &&
                            "rotate-45 border-transparent bg-foreground text-background"
                        )}
                      >
                        <svg
                          viewBox="0 0 16 16"
                          className="size-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        >
                          <path d="M8 3v10M3 8h10" />
                        </svg>
                      </span>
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
                      "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="max-w-[62ch] px-5 pb-5 text-body text-muted-foreground">
                        {item.answer}
                      </p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
