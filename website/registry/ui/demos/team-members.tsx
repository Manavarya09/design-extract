"use client"

import * as React from "react"

import { TeamMembers, type TeamInvite, type TeamMember } from "../team-members"

const members: TeamMember[] = [
  { id: "ngozi", name: "Ngozi Okafor", email: "ngozi@northgatedental.com", role: "owner", note: "Active now" },
  { id: "tomas", name: "Tomas Reyes", email: "tomas@northgatedental.com", role: "admin", note: "Active today" },
  { id: "iris", name: "Iris Haldane", email: "iris@northgatedental.com", role: "member", note: "On leave until 1 June" },
  { id: "sam", name: "Sam Bello", email: "sam.bello@northgatedental.com", role: "member", note: "Active yesterday" },
  { id: "priya", name: "Priya Wren", email: "frontdesk@northgatedental.com", role: "viewer", note: "Active today" },
]

const invites: TeamInvite[] = [
  { id: "amara", email: "amara.lindqvist@gmail.com", role: "member", sent: "2 days ago" },
  { id: "locum", email: "locum.cover@dentalbank.co.uk", role: "viewer", sent: "last Monday" },
]

export default function TeamMembersDemo() {
  return (
    <TeamMembers
      className="mx-auto w-full max-w-3xl"
      currentUserId="ngozi"
      team="Northgate Dental"
      title="Team"
      description="Everyone who can sign in to Northgate Dental. Try pasting several addresses at once. You are the only owner, so your own role is locked."
      defaultMembers={members}
      defaultInvites={invites}
      // No network here: wait a moment, the way sending would.
      onInvite={() => new Promise<void>((resolve) => window.setTimeout(resolve, 700))}
    />
  )
}
