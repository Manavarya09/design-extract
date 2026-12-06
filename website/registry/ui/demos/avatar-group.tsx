import * as React from "react"

import { Avatar, AvatarGroup } from "../avatar-group"

const team = [
  { name: "Dr Chidi Okafor", role: "Dentist", where: "In room 2 until 11:30", status: "busy", tone: "inverted" },
  { name: "Dr Elsa Lindqvist", role: "Dentist", where: "Free until 11:00", status: "online", tone: "neutral" },
  { name: "Priya Raman", role: "Hygienist", where: "In room 4 until 10:50", status: "busy", tone: "accent" },
  { name: "Joan Whitlock", role: "Front desk", where: "Back at 11:15", status: "away", tone: "neutral" },
  { name: "Dr Tunde Adeyemi", role: "Dentist", where: "Not in on Thursdays", status: "offline", tone: "neutral" },
] as const

const sizes = ["xs", "sm", "md", "lg", "xl"] as const

export default function AvatarGroupDemo() {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="grid gap-5">
        {/* Clinicians on a visit */}
        <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
          <div className="flex items-start gap-4 p-5 sm:p-6">
            <div className="grid w-14 shrink-0 justify-items-center rounded-button bg-primary py-2 text-primary-foreground">
              <span className="text-xl leading-tight font-pack-heading tabular-nums">14</span>
              <span className="text-xs leading-tight">May</span>
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-pack-heading tracking-tight">
                Crown fitting for Amara Nwosu
              </h2>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Thursday, 10:40 to 11:30, room 2 at Northgate Dental
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-6">
            <div className="min-w-0 text-sm">
              <p className="font-medium">On this visit</p>
              <p className="text-muted-foreground">
                Dr Okafor, Priya Raman and four others
              </p>
            </div>
            <AvatarGroup label="Clinicians on this visit" size="lg" max={3} surface="card">
              <Avatar name="Dr Chidi Okafor" tone="inverted" />
              <Avatar name="Priya Raman" tone="accent" />
              <Avatar name="Dr Elsa Lindqvist" />
              <Avatar name="Joan Whitlock" />
              <Avatar name="Dr Tunde Adeyemi" />
              <Avatar name="Maya Ortiz" />
            </AvatarGroup>
          </div>
        </section>

        {/* Sizes, shapes and status marks */}
        <section className="rounded-card border border-border p-5 sm:p-6">
          <h3 className="text-base font-pack-heading tracking-tight">
            Sizes and shapes
          </h3>
          <div className="mt-4 flex flex-wrap items-end gap-x-3 gap-y-4">
            {sizes.map((size, i) => (
              <Avatar
                key={size}
                size={size}
                name={team[i].name}
                tone={team[i].tone}
                status={i === 4 ? "online" : undefined}
              />
            ))}
            <span aria-hidden="true" className="mx-1 hidden h-10 w-px self-center bg-border sm:block" />
            {(["sm", "md", "lg"] as const).map((size, i) => (
              <Avatar
                key={size}
                size={size}
                shape="square"
                name={["Northgate Dental", "Harbor", "Canal Street Clinic"][i]}
                tone={(["neutral", "accent", "inverted"] as const)[i]}
                status={i === 2 ? "busy" : undefined}
              />
            ))}
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4 text-sm sm:grid-cols-4">
            {(["online", "busy", "away", "offline"] as const).map((status) => (
              <div key={status} className="flex items-center gap-2.5">
                <dt>
                  <Avatar size="sm" name="Joan Whitlock" status={status} />
                </dt>
                <dd className="text-muted-foreground">
                  {{ online: "Available", busy: "Busy", away: "Away", offline: "Offline" }[status]}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      {/* A team list */}
      <section className="overflow-hidden rounded-card border border-border">
        <header className="flex items-center justify-between gap-4 border-b border-border bg-card px-5 py-3.5 sm:px-6">
          <div>
            <h3 className="text-base font-pack-heading tracking-tight text-card-foreground">
              In today
            </h3>
            <p className="text-sm text-muted-foreground">Thursday 14 May 2026</p>
          </div>
          <AvatarGroup label="Team in today" size="sm" max={4} total={9} surface="card">
            {team.map((p) => (
              <Avatar key={p.name} name={p.name} tone={p.tone} />
            ))}
          </AvatarGroup>
        </header>
        <ul className="divide-y divide-border">
          {team.map((p) => (
            <li key={p.name} className="flex items-center gap-3.5 px-5 py-3 sm:px-6">
              <Avatar name={p.name} tone={p.tone} status={p.status} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p className="truncate text-sm text-muted-foreground">{p.role}</p>
              </div>
              <p className="max-w-[9rem] text-right text-xs text-muted-foreground sm:max-w-none">
                {p.where}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
