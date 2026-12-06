// designlang Website pack: testimonial wall.
// Written for the pack; no third-party code. The people and clinics are made up.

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
  className?: string
}

const defaultTestimonials: TestimonialWallItem[] = [
  { quote: "The phone rings half as much. That is the whole review.", name: "Marcus Oyelaran", role: "Owner, Alder Physio" },
  { quote: "I was sure our older patients would not book online. Two thirds of them did in the first month, mostly in the evening after we had closed. The rest still call, and that is fine, because now we have time to answer.", name: "Dr Ingrid Solberg", role: "GP partner, Brook Street GP", featured: true },
  { quote: "Setting up took one afternoon, including importing three years of appointments from a spreadsheet.", name: "Tomás Rivera", role: "Office lead, Lumen Eye Care" },
  { quote: "A cancellation at 7am used to be a hole in the day. Now it is usually filled before I have parked.", name: "Aiko Tanabe", role: "Veterinary surgeon, Kestrel Vets" },
  { quote: "We run four rooms and eleven clinicians. Having one calendar that everyone trusts ended a daily argument.", name: "Femi Adeyemi", role: "Operations, Tidewater Clinic" },
  { quote: "Intake forms arrive before the patient does. Appointments start on time.", name: "Claire Dubois", role: "Nurse practitioner, Northgate Dental" },
]

export function TestimonialWall({
  title = "From the people at the front desk",
  description = "Unedited, from clinics that have used Harbor for at least six months.",
  testimonials = defaultTestimonials,
  className,
}: TestimonialWallProps) {
  return (
    <section className={cn("bg-background text-foreground", className)}>
      <div className="mx-auto w-full max-w-6xl px-5 py-16 sm:px-8 lg:py-24">
        <h2 className="text-title font-pack-display tracking-display text-balance">
          {title}
        </h2>
        <p className="mt-3 max-w-[52ch] text-body text-muted-foreground">
          {description}
        </p>

        {/* CSS columns: quotes keep their own height and read top to bottom. */}
        <ul className="mt-12 columns-1 gap-5 sm:columns-2 lg:columns-3">
          {testimonials.map((item) => (
            <li key={item.name} className="mb-5 break-inside-avoid">
              <figure
                className={cn(
                  "rounded-card border p-6",
                  item.featured
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-card text-card-foreground"
                )}
              >
                <blockquote
                  className={cn(
                    "text-pretty",
                    item.featured
                      ? "text-xl font-pack-heading tracking-tight"
                      : "text-body"
                  )}
                >
                  <p>“{item.quote}”</p>
                </blockquote>
                <figcaption className="mt-5 text-sm">
                  <span className="block font-medium">{item.name}</span>
                  <span
                    className={cn(
                      "block",
                      !item.featured && "text-muted-foreground"
                    )}
                  >
                    {item.role}
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
