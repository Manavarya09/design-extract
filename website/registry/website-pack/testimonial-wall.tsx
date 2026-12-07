// designlang Website pack: testimonial wall.
// Written for the pack; no third-party code. Three columns of quotes that
// drift upwards at different speeds and pause under the pointer. Each column
// is rendered twice so the loop has no seam; the copy is hidden from screen
// readers. With reduced motion, or moving={false}, it is a still wall.

import * as React from "react"

import { cn } from "@/lib/utils"

export type TestimonialWallItem = {
  quote: string
  name: string
  role: string
  /** One or two quotes can be picked out with the inverted colours. */
  featured?: boolean
}

export type TestimonialWallProps = {
  title?: string
  description?: string
  testimonials?: TestimonialWallItem[]
  moving?: boolean
  className?: string
}

const defaultTestimonials: TestimonialWallItem[] = [
  { quote: "The phone rings half as much. That is the whole review.", name: "Marcus Oyelaran", role: "Owner, Alder Physio" },
  { quote: "I was sure our older patients would not book online. Two thirds of them did in the first month, mostly in the evening after we had closed. The rest still call, and that is fine, because now we have time to answer.", name: "Dr Ingrid Solberg", role: "GP partner, Brook Street GP", featured: true },
  { quote: "Setting up took one afternoon, including importing three years of appointments from a spreadsheet.", name: "Tomás Rivera", role: "Office lead, Lumen Eye Care" },
  { quote: "A cancellation at 7am used to be a hole in the day. Now it is usually filled before I have parked.", name: "Aiko Tanabe", role: "Veterinary surgeon, Kestrel Vets" },
  { quote: "We run four rooms and eleven clinicians. Having one calendar that everyone trusts ended a daily argument.", name: "Femi Adeyemi", role: "Operations, Tidewater Clinic" },
  { quote: "Intake forms arrive before the patient does. Appointments start on time.", name: "Claire Dubois", role: "Nurse practitioner, Northgate Dental" },
  { quote: "Patients move their own appointments now. I had not realised how much of my day that was.", name: "Hannah Weiss", role: "Receptionist, Fenwick Podiatry" },
  { quote: "The Monday report is one page and I read all of it. No-shows went from fourteen a week to five.", name: "Priya Raman", role: "Practice manager, Northgate Dental" },
  { quote: "We tried a general calendar app first. It could not tell a room from a person.", name: "Jonas Lindqvist", role: "Clinic director, Alder Physio" },
]

const initialsOf = (name: string) =>
  name
    .replace(/^Dr\s+/, "")
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")

function Quotes({ items }: { items: TestimonialWallItem[] }) {
  return (
    <>
      {items.map((item) => (
        <li key={item.name}>
          <figure
            className={cn(
              "rounded-card border p-6",
              item.featured
                ? "border-transparent bg-foreground text-background"
                : "border-border bg-card text-card-foreground"
            )}
          >
            <blockquote
              className={cn(
                "text-pretty",
                item.featured
                  ? "text-lg font-pack-heading leading-snug tracking-tight"
                  : "text-body"
              )}
            >
              <p>“{item.quote}”</p>
            </blockquote>
            <figcaption className="mt-5 flex items-center gap-3 text-sm">
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full text-xs font-medium",
                  item.featured
                    ? "bg-background text-foreground"
                    : "border border-border bg-background text-foreground"
                )}
              >
                {initialsOf(item.name)}
              </span>
              <span>
                <span className="block font-medium">{item.name}</span>
                <span
                  className={cn(
                    "block",
                    !item.featured && "text-muted-foreground"
                  )}
                >
                  {item.role}
                </span>
              </span>
            </figcaption>
          </figure>
        </li>
      ))}
    </>
  )
}

export function TestimonialWall({
  title = "From the people at the front desk",
  description = "Unedited, from clinics that have used Harbor for at least six months.",
  testimonials = defaultTestimonials,
  moving = true,
  className,
}: TestimonialWallProps) {
  const columns = [0, 1, 2].map((column) =>
    testimonials.filter((_, index) => index % 3 === column)
  )
  const durations = [46, 58, 50]

  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-2xl">
          <h2 className="text-title font-pack-display tracking-display text-balance">
            {title}
          </h2>
          <p className="mt-3 text-body text-muted-foreground">{description}</p>
        </div>

        <div
          className={cn(
            "mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3",
            moving &&
              "motion-safe:h-[38rem] motion-safe:overflow-hidden motion-safe:[mask-image:linear-gradient(to_bottom,transparent,black_10%,black_90%,transparent)]"
          )}
        >
          {columns.map((items, column) => (
            <div
              key={column}
              style={
                {
                  "--marquee-duration": `${durations[column]}s`,
                  "--marquee-gap": "1rem",
                } as React.CSSProperties
              }
              className={cn(
                "group flex flex-col gap-4",
                moving && column === 1 && "motion-safe:max-md:hidden",
                moving && column === 2 && "motion-safe:max-lg:hidden"
              )}
            >
              <ul
                className={cn(
                  "grid shrink-0 gap-4",
                  moving &&
                    "group-hover:[animation-play-state:paused] motion-safe:animate-pack-marquee-y"
                )}
              >
                <Quotes items={items} />
              </ul>
              {moving ? (
                <ul
                  aria-hidden="true"
                  className="grid shrink-0 gap-4 group-hover:[animation-play-state:paused] motion-safe:animate-pack-marquee-y motion-reduce:hidden"
                >
                  <Quotes items={items} />
                </ul>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
