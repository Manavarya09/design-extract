"use client"

// designlang UI: team members.
// Built on Radix DropdownMenu (MIT) for the role menus; the rest is written
// for the library. A team's people: each member with initials, name, email
// and a role menu (Owner, Admin, Member, Viewer); an invite box that takes
// one address or a pasted list, turns them into chips and says which ones
// are not valid; pending invites with Resend and Revoke; and removing a
// member behind a confirm step. You cannot remove yourself, and the last
// owner cannot be made anything else, so a team is never left without one.

import * as React from "react"
import { DropdownMenu } from "radix-ui"

import { cn } from "@/lib/utils"

export type TeamRole = "owner" | "admin" | "member" | "viewer"

export type TeamMember = {
  id: string
  name: string
  email: string
  role: TeamRole
  /** A quiet note after the email: "Active today". */
  note?: string
}

export type TeamInvite = {
  id: string
  email: string
  role: TeamRole
  /** When it was sent, as shown: "2 days ago". */
  sent: string
}

export type TeamRoleInfo = { value: TeamRole; label: string; description: string }

export const TEAM_ROLES: TeamRoleInfo[] = [
  { value: "owner", label: "Owner", description: "Everything, including deleting the team" },
  { value: "admin", label: "Admin", description: "Invite and remove people, change settings" },
  { value: "member", label: "Member", description: "Do the everyday work" },
  { value: "viewer", label: "Viewer", description: "See everything, change nothing" },
]

export type TeamMembersProps = Omit<React.ComponentProps<"section">, "title"> & {
  /** Who is looking. Their row says "You" and has no remove button. */
  currentUserId: string
  defaultMembers: TeamMember[]
  defaultInvites?: TeamInvite[]
  /** The team's name, used in sentences such as "They lose access to …". */
  team?: string
  title?: string
  description?: React.ReactNode
  roles?: TeamRoleInfo[]
  onInvite?: (emails: string[], role: TeamRole) => void | Promise<void>
  onRoleChange?: (memberId: string, role: TeamRole) => void
  onRemove?: (memberId: string) => void
  onResend?: (inviteId: string) => void
  onRevoke?: (inviteId: string) => void
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const outlineButton =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-button border border-input bg-background px-3 text-sm font-medium text-foreground hover:bg-card disabled:pointer-events-none disabled:opacity-50"
const quietButton =
  "inline-flex h-9 shrink-0 items-center justify-center rounded-button px-2.5 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"

const stroke = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i

function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase()
}

// The addresses in typed or pasted text. "Amara Lindqvist <amara@x.com>, sam@y.com" gives both
// addresses; text without any @ is kept word by word so it can be marked as not valid.
function addresses(text: string) {
  const words = text.split(/[\s,;<>()"']+/).filter(Boolean)
  const withAt = words.filter((word) => word.includes("@"))
  return (withAt.length ? withAt : words).map((word) => word.toLowerCase())
}

type Draft = { email: string; problem?: string }

export function TeamMembers({
  currentUserId,
  defaultMembers,
  defaultInvites = [],
  team = "the team",
  title = "Members",
  description,
  roles = TEAM_ROLES,
  onInvite,
  onRoleChange,
  onRemove,
  onResend,
  onRevoke,
  className,
  ...props
}: TeamMembersProps) {
  const id = React.useId()
  const [members, setMembers] = React.useState(defaultMembers)
  const [invites, setInvites] = React.useState(defaultInvites)
  const [drafts, setDrafts] = React.useState<Draft[]>([])
  const [text, setText] = React.useState("")
  const [inviteRole, setInviteRole] = React.useState<TeamRole>("member")
  const [error, setError] = React.useState("")
  const [sending, setSending] = React.useState(false)
  const [confirming, setConfirming] = React.useState<string | null>(null)
  const [resent, setResent] = React.useState<Set<string>>(() => new Set())
  const [status, setStatus] = React.useState("")
  const input = React.useRef<HTMLInputElement>(null)
  const membersHeading = React.useRef<HTMLHeadingElement>(null)
  const invitesHeading = React.useRef<HTMLHeadingElement>(null)
  const removeButtons = React.useRef<Record<string, HTMLButtonElement | null>>({})
  const cancelButton = React.useRef<HTMLButtonElement>(null)

  const me = members.find((m) => m.id === currentUserId)
  const canManage = me?.role === "owner" || me?.role === "admin"
  const owners = members.filter((m) => m.role === "owner").length
  const roleInfo = (role: TeamRole) => roles.find((r) => r.value === role) ?? { value: role, label: role, description: "" }

  React.useEffect(() => {
    if (confirming) cancelButton.current?.focus()
  }, [confirming])

  /* invites being written */

  function check(email: string): string | undefined {
    if (!EMAIL.test(email)) return "not a full email address"
    if (members.some((m) => m.email.toLowerCase() === email)) return "already a member"
    if (invites.some((i) => i.email.toLowerCase() === email)) return "already invited"
    return undefined
  }

  // Turns the text into chips and returns every chip.
  function commit(raw: string): Draft[] {
    const found = addresses(raw)
    if (!found.length) return drafts
    const next = [...drafts]
    for (const email of found) {
      if (next.some((d) => d.email === email)) continue
      next.push({ email, problem: check(email) })
    }
    setDrafts(next)
    setText("")
    setError("")
    return next
  }

  function dropDraft(email: string) {
    setDrafts((list) => list.filter((d) => d.email !== email))
    setError("")
    input.current?.focus()
  }

  async function send(event: React.FormEvent) {
    event.preventDefault()
    if (sending) return
    const list = text.trim() ? commit(text) : drafts
    const bad = list.filter((d) => d.problem)
    if (!list.length) {
      setError("Add at least one email address.")
      input.current?.focus()
      return
    }
    if (bad.length) {
      setError(bad.length === 1 ? "Fix or remove the address marked below." : `Fix or remove the ${bad.length} addresses marked below.`)
      input.current?.focus()
      return
    }
    const emails = list.map((d) => d.email)
    setSending(true)
    try {
      await onInvite?.(emails, inviteRole)
      const stamp = Date.now()
      setInvites((before) => [...emails.map((email, i) => ({ id: `invite-${stamp}-${i}`, email, role: inviteRole, sent: "just now" })), ...before])
      setDrafts([])
      const role = roleInfo(inviteRole).label
      setStatus(emails.length === 1 ? `Invited ${emails[0]} as ${role}.` : `Invited ${emails.length} people, each as ${role}.`)
    } catch {
      setError("The invites were not sent. Try again.")
    } finally {
      setSending(false)
    }
  }

  /* members */

  function changeRole(member: TeamMember, role: TeamRole) {
    if (role === member.role) return
    setMembers((list) => list.map((m) => (m.id === member.id ? { ...m, role } : m)))
    setStatus(`${member.name} is now ${roleInfo(role).label}.`)
    onRoleChange?.(member.id, role)
  }

  function remove(member: TeamMember) {
    setMembers((list) => list.filter((m) => m.id !== member.id))
    setConfirming(null)
    setStatus(`${member.name} removed from ${team}.`)
    onRemove?.(member.id)
    membersHeading.current?.focus()
  }

  function closeConfirm(memberId: string) {
    setConfirming(null)
    removeButtons.current[memberId]?.focus()
  }

  /* pending invites */

  function resend(invite: TeamInvite) {
    setResent((before) => new Set(before).add(invite.id))
    setStatus(`Invite sent again to ${invite.email}.`)
    onResend?.(invite.id)
  }

  function revoke(invite: TeamInvite) {
    setInvites((list) => list.filter((i) => i.id !== invite.id))
    setStatus(`Invite to ${invite.email} revoked.`)
    onRevoke?.(invite.id)
    invitesHeading.current?.focus()
  }

  const badDrafts = drafts.filter((d) => d.problem)

  return (
    <section
      data-slot="team-members"
      aria-labelledby={`${id}-title`}
      className={cn("overflow-clip rounded-card border border-border bg-background text-foreground", className)}
      {...props}
    >
      <header className="border-b border-border px-5 py-5 sm:px-7">
        <h2 id={`${id}-title`} className="text-lg font-pack-heading tracking-tight">
          {title}
        </h2>
        {description ? <p className="mt-1 max-w-[60ch] text-sm text-muted-foreground">{description}</p> : null}
      </header>

      {canManage ? (
        <form data-slot="team-invite" onSubmit={send} noValidate className="grid gap-2 border-b border-border px-5 py-5 sm:px-7">
          <label htmlFor={`${id}-emails`} className="text-sm font-medium">
            Invite by email
          </label>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
            <div
              className={cn(
                "flex min-h-10 min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-button border border-input bg-background px-1.5 py-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
                error && "border-foreground"
              )}
              onClick={(event) => {
                if (event.target === event.currentTarget) input.current?.focus()
              }}
            >
              {drafts.map((draft) => (
                <span
                  key={draft.email}
                  data-slot="team-invite-chip"
                  data-invalid={draft.problem ? "" : undefined}
                  className={cn(
                    "inline-flex h-7 min-w-0 max-w-full items-center gap-1 rounded-[calc(var(--radius)-4px)] border pl-2 text-sm",
                    draft.problem ? "border-dashed border-foreground bg-background font-medium" : "border-border bg-secondary text-secondary-foreground"
                  )}
                >
                  {draft.problem ? (
                    <svg {...stroke} className="size-3.5 shrink-0">
                      <path d="M8 2.25a5.75 5.75 0 1 0 0 11.5 5.75 5.75 0 0 0 0-11.5ZM8 5v3.25M8 10.75v.25" />
                    </svg>
                  ) : null}
                  <span className="truncate">{draft.email}</span>
                  {draft.problem ? <span className="sr-only">, {draft.problem}</span> : null}
                  <button
                    type="button"
                    onClick={() => dropDraft(draft.email)}
                    className={cn("grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius)-5px)] hover:bg-muted", focus)}
                  >
                    <span className="sr-only">Remove {draft.email}</span>
                    <svg {...stroke} className="size-3">
                      <path d="m4 4 8 8M12 4l-8 8" />
                    </svg>
                  </button>
                </span>
              ))}
              <input
                ref={input}
                id={`${id}-emails`}
                type="text"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={text}
                placeholder={drafts.length ? "Add another" : "name@clinic.com, or paste a list"}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-invite-help ${id}-invite-error`}
                onChange={(event) => {
                  const value = event.target.value
                  // A separator typed at the end closes the address before it.
                  if (/[,;\s]$/.test(value) && value.trim()) commit(value)
                  else setText(value)
                }}
                onPaste={(event) => {
                  const pasted = event.clipboardData.getData("text")
                  if (!/[\s,;<]/.test(pasted.trim())) return
                  event.preventDefault()
                  commit(`${text} ${pasted}`)
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && text.trim()) {
                    event.preventDefault()
                    commit(text)
                  } else if (event.key === "Backspace" && text === "" && drafts.length) {
                    event.preventDefault()
                    setDrafts(drafts.slice(0, -1))
                  }
                }}
                onBlur={() => {
                  if (text.trim()) commit(text)
                }}
                className="h-8 min-w-[10rem] flex-1 border-0 border-input bg-transparent px-1.5 text-base text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
              />
            </div>
            <div className="flex gap-2">
              <label htmlFor={`${id}-role`} className="sr-only">
                Role for the people invited
              </label>
              <div className="relative min-w-0 flex-1 sm:flex-none">
                <select
                  id={`${id}-role`}
                  value={inviteRole}
                  onChange={(event) => setInviteRole(event.target.value as TeamRole)}
                  className={cn("h-10 w-full appearance-none rounded-button border border-input bg-background pl-3 pr-8 text-sm text-foreground sm:w-32", focus)}
                >
                  {roles
                    .filter((r) => r.value !== "owner" || me?.role === "owner")
                    .map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                </select>
                <svg {...stroke} className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground">
                  <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
                </svg>
              </div>
              <button
                type="submit"
                aria-busy={sending || undefined}
                className={cn("inline-flex h-10 shrink-0 items-center justify-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90", focus)}
              >
                {sending ? "Sending" : drafts.length > 1 ? `Send ${drafts.length} invites` : "Send invite"}
              </button>
            </div>
          </div>
          <p id={`${id}-invite-help`} className="text-sm text-muted-foreground">
            Separate addresses with commas or spaces. They get an email with a link that works for 7 days.
          </p>
          <div id={`${id}-invite-error`} aria-live="polite" className="text-sm font-medium empty:hidden">
            {error ? <p>{error}</p> : null}
            {error && badDrafts.length ? (
              <ul className="mt-1 grid gap-0.5 font-normal">
                {badDrafts.map((d) => (
                  <li key={d.email}>
                    <span className="font-medium">{d.email}</span> is {d.problem}.
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </form>
      ) : null}

      <div className="px-5 py-5 sm:px-7">
        <h3 ref={membersHeading} tabIndex={-1} className="flex items-baseline gap-2 text-sm font-medium outline-none">
          People <span className="font-normal tabular-nums text-muted-foreground">{members.length}</span>
        </h3>
        <ul className="mt-3 divide-y divide-border rounded-card border border-border">
          {members.map((member) => {
            const you = member.id === currentUserId
            const lastOwner = member.role === "owner" && owners <= 1
            const canEdit = canManage && (member.role !== "owner" || me?.role === "owner")
            const canRemove = canManage && !you && !lastOwner && canEdit
            const info = roleInfo(member.role)
            return (
              <li key={member.id} data-slot="team-member" className="px-3 py-3 sm:px-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground">
                    {initials(member.name)}
                  </span>
                  <div className="min-w-0 flex-1 basis-40 text-sm">
                    <p className="flex min-w-0 items-center gap-2 font-medium">
                      <span className="truncate">{member.name}</span>
                      {you ? <span className="shrink-0 rounded-full border border-border px-1.5 text-xs font-normal text-muted-foreground">You</span> : null}
                    </p>
                    <p className="truncate text-muted-foreground">
                      {member.email}
                      {member.note ? <span className="hidden sm:inline"> · {member.note}</span> : null}
                    </p>
                  </div>
                  <div className="ml-auto flex items-center gap-1">
                    {canEdit ? (
                      <DropdownMenu.Root>
                        <DropdownMenu.Trigger className={cn(quietButton, focus, "gap-1.5 text-foreground data-[state=open]:bg-muted")}>
                          <span className="sr-only">Role for {member.name}: </span>
                          {info.label}
                          <svg {...stroke} className="size-3.5 text-muted-foreground">
                            <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
                          </svg>
                        </DropdownMenu.Trigger>
                        <DropdownMenu.Portal>
                          <DropdownMenu.Content
                            align="end"
                            sideOffset={6}
                            collisionPadding={8}
                            className="z-50 w-72 max-w-[calc(100vw-1rem)] rounded-card border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none"
                          >
                            <DropdownMenu.Label className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-muted-foreground">
                              Role for {member.name}
                            </DropdownMenu.Label>
                            <DropdownMenu.RadioGroup value={member.role} onValueChange={(value) => changeRole(member, value as TeamRole)}>
                              {roles.map((r) => (
                                <DropdownMenu.RadioItem
                                  key={r.value}
                                  value={r.value}
                                  disabled={(lastOwner && r.value !== "owner") || (r.value === "owner" && me?.role !== "owner")}
                                  className="group/item relative flex cursor-default select-none items-start rounded-button py-2 pl-8 pr-2.5 text-sm outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-foreground data-[highlighted]:text-background"
                                >
                                  <DropdownMenu.ItemIndicator className="absolute left-2.5 top-2.5">
                                    <svg {...stroke} strokeWidth={2} className="size-3.5">
                                      <path d="M3.5 8.5l3 3 6-7" />
                                    </svg>
                                  </DropdownMenu.ItemIndicator>
                                  <span className="min-w-0">
                                    <span className="block font-medium">{r.label}</span>
                                    <span className="block text-xs text-muted-foreground group-data-[highlighted]/item:text-background">{r.description}</span>
                                  </span>
                                </DropdownMenu.RadioItem>
                              ))}
                            </DropdownMenu.RadioGroup>
                            {lastOwner ? (
                              <p className="mx-1 mt-1 border-t border-border px-1.5 pb-1 pt-2 text-xs text-muted-foreground">
                                Every team needs an owner. Make someone else Owner first.
                              </p>
                            ) : null}
                          </DropdownMenu.Content>
                        </DropdownMenu.Portal>
                      </DropdownMenu.Root>
                    ) : (
                      <span className="px-2.5 text-sm text-muted-foreground">{info.label}</span>
                    )}
                    {canManage ? (
                      <button
                        ref={(el) => {
                          removeButtons.current[member.id] = el
                        }}
                        type="button"
                        disabled={!canRemove}
                        aria-expanded={confirming === member.id}
                        aria-controls={confirming === member.id ? `${id}-confirm-${member.id}` : undefined}
                        title={you ? "You can't remove yourself" : lastOwner ? "The last owner can't be removed" : undefined}
                        onClick={() => (confirming === member.id ? closeConfirm(member.id) : setConfirming(member.id))}
                        className={cn("grid size-9 shrink-0 place-items-center rounded-button text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40", focus)}
                      >
                        <span className="sr-only">
                          Remove {member.name}
                          {you ? " (you can't remove yourself)" : lastOwner ? " (the last owner can't be removed)" : ""}
                        </span>
                        <svg {...stroke} className="size-4">
                          <path d="M2.75 4.25h10.5M6.25 4.25V2.75h3.5v1.5M4 4.25l.6 8.6a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.6M6.75 7v4M9.25 7v4" />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                </div>
                {confirming === member.id ? (
                  <div
                    id={`${id}-confirm-${member.id}`}
                    role="group"
                    aria-label={`Confirm removing ${member.name}`}
                    data-slot="team-confirm"
                    className="mt-3 rounded-button border-2 border-foreground bg-card px-3 py-3 text-card-foreground sm:px-4"
                    onKeyDown={(event) => {
                      if (event.key === "Escape") closeConfirm(member.id)
                    }}
                  >
                    <p className="text-sm">
                      <span className="font-medium">Remove {member.name}?</span> They lose access to {team} straight away. What they made stays.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => remove(member)}
                        className={cn("inline-flex h-9 items-center justify-center rounded-button bg-foreground px-3.5 text-sm font-medium text-background hover:bg-foreground/90", focus)}
                      >
                        Remove {member.name.split(" ")[0]}
                      </button>
                      <button ref={cancelButton} type="button" onClick={() => closeConfirm(member.id)} className={cn(outlineButton, focus)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>

        <h3 ref={invitesHeading} tabIndex={-1} className="mt-7 flex items-baseline gap-2 text-sm font-medium outline-none">
          Pending invites <span className="font-normal tabular-nums text-muted-foreground">{invites.length}</span>
        </h3>
        {invites.length ? (
          <ul className="mt-3 divide-y divide-border rounded-card border border-border">
            {invites.map((invite) => (
              <li key={invite.id} data-slot="team-invite-row" className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:px-4">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full border border-dashed border-input text-muted-foreground">
                  <svg {...stroke} className="size-4">
                    <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
                    <path d="m2.5 4.5 5.5 4 5.5-4" />
                  </svg>
                </span>
                <div className="min-w-0 flex-1 basis-40 text-sm">
                  <p className="truncate font-medium">{invite.email}</p>
                  <p className="text-muted-foreground">
                    {roleInfo(invite.role).label} · {resent.has(invite.id) ? "sent again just now" : `sent ${invite.sent}`}
                  </p>
                </div>
                {canManage ? (
                  <div className="ml-auto flex items-center gap-1">
                    <button type="button" disabled={resent.has(invite.id)} onClick={() => resend(invite)} className={cn(quietButton, focus)}>
                      {resent.has(invite.id) ? "Sent" : "Resend"}
                      <span className="sr-only"> invite to {invite.email}</span>
                    </button>
                    <button type="button" onClick={() => revoke(invite)} className={cn(quietButton, focus)}>
                      Revoke<span className="sr-only"> invite to {invite.email}</span>
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">No one is waiting to join.</p>
        )}
      </div>

      <p role="status" className="sr-only">
        {status}
      </p>
    </section>
  )
}
