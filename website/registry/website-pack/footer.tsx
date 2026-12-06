// designlang Website pack: footer with link columns.
// Written for the pack; no third-party code. The brand name is set very
// large across the foot as an outline; it is decoration and is hidden from
// screen readers.

import * as React from "react"

import { cn } from "@/lib/utils"

export type FooterColumn = {
  title: string
  links: { label: string; href: string }[]
}

export type FooterProps = {
  brand?: string
  blurb?: string
  columns?: FooterColumn[]
  legal?: { label: string; href: string }[]
  /** The line after the year, usually the company's legal name. */
  owner?: string
  /** Pass the year yourself. Reading the clock here would stop the page
   *  from being prerendered. Left out, the line shows no year. */
  year?: number
  /** A line saying the service is up, with a link to the status page. */
  status?: { label: string; href: string }
  /** Sets the brand name very large across the foot, as an outline. */
  wordmark?: boolean
  className?: string
}

const defaultColumns: FooterColumn[] = [
  { title: "Product", links: [{ label: "Online booking", href: "#booking" }, { label: "Reminders", href: "#reminders" }, { label: "Waiting list", href: "#waiting-list" }, { label: "Pricing", href: "#pricing" }] },
  { title: "For", links: [{ label: "Dental practices", href: "#dental" }, { label: "Physiotherapy", href: "#physio" }, { label: "GP surgeries", href: "#gp" }, { label: "Vets", href: "#vets" }] },
  { title: "Help", links: [{ label: "Setting up", href: "#setup" }, { label: "Importing a calendar", href: "#import" }, { label: "Service status", href: "#status" }, { label: "Contact", href: "#contact" }] },
  { title: "Company", links: [{ label: "About", href: "#about" }, { label: "Customers", href: "#customers" }, { label: "Careers", href: "#careers" }] },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function Footer({
  brand = "Harbor",
  blurb = "Online booking, reminders and a waiting list for clinics of one to fifty rooms.",
  columns = defaultColumns,
  legal = [{ label: "Privacy", href: "#privacy" }, { label: "Terms", href: "#terms" }, { label: "Security", href: "#security" }],
  owner = "Harbor Scheduling Ltd",
  year,
  status = { label: "All systems normal", href: "#status" },
  wordmark = true,
  className,
}: FooterProps) {
  return (
    <footer
      className={cn(
        "overflow-hidden border-t border-border bg-background text-foreground",
        className
      )}
    >
      <div className="mx-auto w-full max-w-6xl px-5 pb-8 pt-14 sm:px-8">
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="flex items-center gap-2.5 text-lg font-pack-heading tracking-tight">
              <svg aria-hidden="true" viewBox="0 0 28 28" className="size-7">
                <rect width="28" height="28" rx="7" className="fill-primary" />
                <path
                  d="M8 19.5c3 0 3-4 6-4s3 4 6 4M8 13.5c3 0 3-4 6-4s3 4 6 4"
                  className="fill-none stroke-primary-foreground"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              {brand}
            </p>
            <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
              {blurb}
            </p>
            {status ? (
              <a
                href={status.href}
                className={cn(
                  "mt-6 inline-flex h-8 items-center gap-2.5 rounded-full border border-border px-3 text-sm transition-colors hover:border-input motion-reduce:transition-none",
                  focus
                )}
              >
                <span aria-hidden="true" className="relative grid size-2">
                  <span className="absolute inset-0 rounded-full bg-primary opacity-60 motion-safe:animate-ping" />
                  <span className="size-2 rounded-full bg-primary" />
                </span>
                {status.label}
              </a>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4 lg:col-span-8">
            {columns.map((column) => (
              <nav key={column.title} aria-label={column.title}>
                <h2 className="text-sm font-medium">{column.title}</h2>
                <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className={cn(
                          "rounded-button underline decoration-transparent underline-offset-4 transition-colors hover:text-foreground hover:decoration-input motion-reduce:transition-none",
                          focus
                        )}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-border pt-6 text-sm text-muted-foreground">
          <p>
            © {year ? `${year} ` : ""}
            {owner}
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {legal.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  className={cn(
                    "rounded-button transition-colors hover:text-foreground motion-reduce:transition-none",
                    focus
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {wordmark ? (
        <p
          aria-hidden="true"
          className="-mb-[0.22em] select-none text-center text-[clamp(5rem,24vw,19rem)] font-pack-display leading-none tracking-display text-transparent [-webkit-text-stroke:1px_var(--input)]"
        >
          {brand}
        </p>
      ) : null}
    </footer>
  )
}
