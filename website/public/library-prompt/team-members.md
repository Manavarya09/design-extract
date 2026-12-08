Build a React UI component called `TeamMembers`: "Team members".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/team-members.json
```

It writes `components/designlang/team-members.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A team's people: each member with initials, name, email and a role menu (Owner, Admin, Member, Viewer, each with a line on what it allows), an invite box that takes one address or a pasted list and turns them into chips, pending invites with Resend and Revoke, and removing a member behind a confirm step. You cannot remove yourself, admins cannot change owners, and the last owner cannot be made anything else.

## How it works

for the library. You cannot remove yourself, and the last owner cannot be made anything else, so a team is never left without one.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Packages it imports: `radix-ui`. Nothing else.
- The file exports `TEAM_ROLES`, `TeamMembers`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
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
```

Defaults, when a prop is left out:

- `TeamMembers`: `defaultInvites = []`, `team = "the team"`, `title = "Members"`, `roles = TEAM_ROLES`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TeamMembers className="mx-auto w-full max-w-3xl" currentUserId="ngozi" team="Northgate Dental" title="Team" description="Everyone who can sign in to Northgate Dental. Try pasting several addresses at once. You are th…>
```

## Keyboard and screen readers

The invite field has a label and help text; addresses that are not valid, already members or already invited are marked with an icon, a dashed edge and words, both in the chip's spoken name and in a list under the field when sending is blocked. Backspace in the empty field removes the last chip. Role menus are Radix DropdownMenu: the trigger reads "Role for Tomas Reyes: Admin", arrows move, Enter chooses, Escape closes, and roles that are not allowed are disabled with the reason given in the menu. Remove opens a confirm group with focus on Cancel; Escape closes it and returns focus to the button. Every role change, invite, removal, resend and revoke is announced through a status message.

## Done when

- The file exports `TEAM_ROLES`, `TeamMembers` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
