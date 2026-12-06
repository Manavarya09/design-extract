// designlang Website pack: logo row.
// Written for the pack; no third-party code. The names and marks are made up;
// pass your customers' logos through `logos`.

import * as React from "react"

import { cn } from "@/lib/utils"

export type LogoRowItem = {
  name: string
  /** An image URL. Without it the name is set as a wordmark. */
  src?: string
}

export type LogoRowProps = {
  statement?: string
  logos?: LogoRowItem[]
  className?: string
}

const defaultLogos: LogoRowItem[] = [
  { name: "Northgate Dental" },
  { name: "Alder Physio" },
  { name: "Kestrel Vets" },
  { name: "Lumen Eye Care" },
  { name: "Brook Street GP" },
  { name: "Tidewater Clinic" },
]

// Six plain marks, drawn to stand beside a wordmark until real logos arrive.
const marks = [
  <circle key="a" cx="8" cy="8" r="6" />,
  <path key="b" d="M2 14 8 2l6 12z" />,
  <rect key="c" x="2.5" y="2.5" width="11" height="11" rx="2.5" />,
  <path key="d" d="M8 2a6 6 0 1 0 6 6h-6z" />,
  <path key="e" d="M2 3h5v10H2zM9 3h5v10H9z" />,
  <path key="f" d="M8 1.5 14.5 8 8 14.5 1.5 8z" />,
]

export function LogoRow({
  statement = "1,200 clinics take their bookings through Harbor",
  logos = defaultLogos,
  className,
}: LogoRowProps) {
  return (
    <section
      className={cn(
        "border-y border-border bg-background text-foreground",
        className
      )}
    >
      <div className="mx-auto grid w-full max-w-6xl items-center gap-x-12 gap-y-6 px-5 py-10 sm:px-8 lg:grid-cols-[14rem_1fr]">
        <p className="text-sm text-muted-foreground lg:max-w-[22ch]">
          {statement}
        </p>
        <ul className="grid grid-cols-2 gap-x-8 gap-y-5 sm:grid-cols-3">
          {logos.map((logo, index) => (
            <li key={logo.name} className="flex items-center gap-2.5">
              {logo.src ? (
                <img src={logo.src} alt={logo.name} className="h-7 w-auto" />
              ) : (
                <>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-4 shrink-0 fill-muted-foreground"
                  >
                    {marks[index % marks.length]}
                  </svg>
                  <span className="truncate text-sm font-pack-heading tracking-tight text-muted-foreground sm:text-base">
                    {logo.name}
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
