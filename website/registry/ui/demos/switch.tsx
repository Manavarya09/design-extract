"use client"

import * as React from "react"

import { Switch } from "../switch"

const channels = [
  { id: "deploys", name: "#deploys", detail: "Every production release", on: true },
  { id: "incidents", name: "#incidents", detail: "Pages and status changes", on: true },
  { id: "design-review", name: "#design-review", detail: "New threads only", on: false },
  { id: "random", name: "#random", detail: "Muted by your admin", on: false, locked: true },
]

export default function SwitchDemo() {
  const [quiet, setQuiet] = React.useState(true)
  const [channelState, setChannelState] = React.useState<Record<string, boolean>>(
    Object.fromEntries(channels.map((c) => [c.id, c.on]))
  )
  const onCount = Object.values(channelState).filter(Boolean).length

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] lg:gap-10">
      <section className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <header className="border-b border-border px-5 py-5 sm:px-7">
          <h2 className="text-lg font-pack-heading">Notifications</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Juno Park in the Fieldwork workspace
          </p>
        </header>

        <div className="grid gap-5 px-5 py-6 sm:px-7">
          <Switch
            side="end"
            defaultChecked
            label="Direct messages"
            description="A banner and a sound when someone writes to you."
          />
          <Switch
            side="end"
            label="Mentions in threads you follow"
            description="Off means you only see them in the Activity tab."
          />
          <Switch
            side="end"
            checked={quiet}
            onCheckedChange={setQuiet}
            label="Quiet hours"
            description={
              quiet
                ? "Nothing gets through from 22:00 to 07:30, except pages."
                : "Notifications arrive at any hour."
            }
          />
          <Switch
            side="end"
            disabled
            defaultChecked
            label="Security alerts"
            description="Sign-ins from a new device. Required by your workspace."
          />
        </div>

        <div className="border-t border-border px-5 py-5 sm:px-7">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="demo-channels" className="text-sm font-medium">
              Channels
            </h3>
            <p className="text-sm text-muted-foreground tabular-nums">
              {onCount} of {channels.length} on
            </p>
          </div>
          <ul aria-labelledby="demo-channels" className="mt-3 divide-y divide-border">
            {channels.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p id={`demo-ch-${c.id}`} className="truncate text-sm font-medium">
                    {c.name}
                  </p>
                  <p className="text-[0.8125rem] text-muted-foreground">{c.detail}</p>
                </div>
                <Switch
                  size="sm"
                  aria-labelledby={`demo-ch-${c.id}`}
                  checked={channelState[c.id]}
                  disabled={c.locked}
                  onCheckedChange={(next) =>
                    setChannelState((s) => ({ ...s, [c.id]: next }))
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <aside className="grid gap-6 rounded-card border border-border px-5 py-6">
        <div className="grid gap-1">
          <h3 className="text-sm font-medium">Two sizes</h3>
          <p className="text-sm text-muted-foreground">
            Medium for settings, small for dense lists and table rows.
          </p>
        </div>
        <div className="grid gap-4">
          <Switch defaultChecked label="Medium, on" />
          <Switch label="Medium, off" />
          <Switch size="sm" defaultChecked label="Small, on" />
          <Switch size="sm" label="Small, off" />
          <Switch disabled label="Disabled" description="Shown at reduced strength." />
        </div>
      </aside>
    </div>
  )
}
