// designlang Website pack: call to action band.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type CtaBandProps = {
  title?: string
  description?: string
  primary?: { label: string; href: string }
  secondary?: { label: string; href: string }
  className?: string
}

export function CtaBand({
  title = "Take your first online booking today",
  description = "Set your hours, share the link, and let the reminders run. Free for 14 days.",
  primary = { label: "Start free", href: "#start" },
  secondary = { label: "Book a 20-minute walkthrough", href: "#demo" },
  className,
}: CtaBandProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-12 sm:px-8 lg:py-16">
        <div className="grid items-end gap-x-12 gap-y-8 rounded-card bg-primary px-6 py-10 text-primary-foreground sm:px-10 sm:py-14 lg:grid-cols-12">
          <h2 className="text-title font-pack-display tracking-display text-balance lg:col-span-7">
            {title}
          </h2>
          <div className="lg:col-span-5">
            <p className="text-body">{description}</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
              <a
                href={primary.href}
                className="inline-flex h-11 items-center rounded-button bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
              >
                {primary.label}
              </a>
              {secondary ? (
                <a
                  href={secondary.href}
                  className="rounded-button text-sm font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground"
                >
                  {secondary.label}
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
