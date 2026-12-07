import * as React from "react"

import {
  Breadcrumb,
  BreadcrumbCollapsed,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbMenuPanel,
  BreadcrumbMenuRow,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbTrail,
} from "../breadcrumb"
import { Button } from "../button"

const Home = (
  <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M2.5 7.25 8 2.5l5.5 4.75V13a.5.5 0 0 1-.5.5H9.75V10h-3.5v3.5H3a.5.5 0 0 1-.5-.5V7.25Z" />
  </svg>
)
const Plus = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
    <path d="M8 3v10M3 8h10" />
  </svg>
)

const hidden = [
  { label: "Calendar", href: "#calendar" },
  { label: "Thursday 21 May", href: "#day" },
  { label: "Room 2", href: "#room-2" },
]

export default function BreadcrumbDemo() {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Two levels: a patient's page */}
      <section className="flex flex-col rounded-card border border-border bg-card text-card-foreground">
        <div className="p-5 sm:p-6">
          <BreadcrumbTrail
            items={[
              { label: "Patients", href: "#patients" },
              { label: "Amara Nwosu", href: "#amara" },
            ]}
          />
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span
              aria-hidden="true"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-sm font-pack-heading text-background"
            >
              AN
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <h2 className="text-2xl font-pack-heading tracking-tight">
                Amara Nwosu
              </h2>
              <p className="text-sm text-muted-foreground">Patient 10482</p>
            </div>
            <Button size="sm" leading={Plus}>Book a visit</Button>
          </div>
        </div>
        <dl className="mt-auto grid grid-cols-3 divide-x divide-border border-t border-border text-sm">
          {[
            ["Next visit", "21 May"],
            ["Last visit", "12 May"],
            ["Balance", "$0.00"],
          ].map(([label, value]) => (
            <div key={label} className="px-5 py-3 sm:px-6">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Four levels, slash separators: a settings page */}
      <section className="flex flex-col rounded-card border border-border bg-card text-card-foreground">
        <div className="p-5 sm:p-6">
          <BreadcrumbTrail
            mark="slash"
            items={[
              { label: "Settings", href: "#settings" },
              { label: "Clinic", href: "#clinic" },
              { label: "Reminders", href: "#reminders" },
              { label: "Text templates", href: "#templates" },
            ]}
          />
          <div className="mt-4 flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="min-w-0 flex-1 basis-48">
              <h2 className="text-2xl font-pack-heading tracking-tight">
                Text templates
              </h2>
              <p className="text-sm text-muted-foreground">
                The wording of each reminder a patient gets.
              </p>
            </div>
            <Button size="sm" variant="outline" leading={Plus}>New template</Button>
          </div>
        </div>
        <ul className="mt-auto divide-y divide-border border-t border-border text-sm">
          {[
            ["The day before", "Used 412 times in May"],
            ["Two hours before", "Used 96 times in May"],
          ].map(([name, used]) => (
            <li key={name} className="flex items-center justify-between gap-4 px-5 py-3 sm:px-6">
              <span className="font-medium">{name}</span>
              <span className="text-muted-foreground">{used}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* Seven levels: the middle folds into a menu */}
      <section className="overflow-hidden rounded-card border border-border lg:col-span-2">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-border bg-card px-5 py-3 sm:px-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="#clinic">
                  {Home}
                  Northgate Dental
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem className="relative">
                <BreadcrumbCollapsed items={hidden} />
                {/* A still picture of the open menu, for the preview. */}
                <div aria-hidden="true" className="absolute top-full left-0 mt-1.5 hidden sm:block">
                  <BreadcrumbMenuPanel>
                    <BreadcrumbMenuRow highlighted>Calendar</BreadcrumbMenuRow>
                    <BreadcrumbMenuRow>Thursday 21 May</BreadcrumbMenuRow>
                    <BreadcrumbMenuRow>Room 2</BreadcrumbMenuRow>
                  </BreadcrumbMenuPanel>
                </div>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#amara">Amara Nwosu</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="#visit">Visit at 09:40</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Medical history</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <p className="text-sm text-muted-foreground">Seven levels, three in the menu</p>
        </div>

        <div className="grid gap-x-8 px-5 py-6 sm:grid-cols-[14rem_minmax(0,1fr)] sm:px-6">
          <div aria-hidden="true" className="hidden gap-3 pt-1 sm:grid sm:content-start">
            {["w-24", "w-32", "w-20", "w-28", "w-24"].map((w, i) => (
              <span key={i} className={`h-2 rounded-full bg-border ${w}`} />
            ))}
          </div>
          <div>
            <h2 className="text-2xl font-pack-heading tracking-tight">
              Medical history, 2026
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Sent on 14 May. Due before the visit on Thursday 21 May.
            </p>
            <div aria-hidden="true" className="mt-5 grid max-w-md gap-4">
              {["w-28", "w-40"].map((w) => (
                <div key={w} className="grid gap-2">
                  <span className={`h-2 rounded-full bg-border ${w}`} />
                  <span className="h-9 rounded-button border border-input" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
