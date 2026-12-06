Build a React UI component called `SettingsPage`: "Settings page".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A whole settings screen: section links on the left (a select on small screens) and sections built from the SettingsSection and SettingsRow parts: profile, notification switches, reminder timing with a live preview of the text message, and a danger zone marked by wording, an icon and a heavier border, with a type-to-confirm step. A save bar counts the unsaved changes and shows only while there are some.

## How it works

A whole settings screen: section links (a select on small screens), and sections made from SettingsSection and SettingsRow: profile, notifications, reminders with a live message preview, a danger zone with a confirm step, and a save bar that shows only while something has changed.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Build the behaviour on Radix UI primitives (`radix-ui`), in the shadcn/ui style: a `cn()` class helper, `className` passed through, props spread onto the root.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SettingsSectionProps = Omit<React.ComponentProps<"section">, "title"> & {
  id: string
  title: string
  description?: React.ReactNode
  /** "danger" is said with an icon, wording and a heavier edge, not a colour. */
  tone?: "default" | "danger"
}

export type SettingsRowProps = React.ComponentProps<"div"> & {
  label: React.ReactNode
  description?: React.ReactNode
  /** The id of the control, so the label names it. */
  htmlFor?: string
  /** Puts the control under the label instead of beside it. */
  stacked?: boolean
}

export type SettingsSwitchProps = React.ComponentProps<typeof Switch.Root>

export type SettingsOption = { value: string; label: string }

export type SettingsSelectProps = {
  id?: string
  value: string
  onValueChange: (value: string) => void
  options: SettingsOption[]
  "aria-label"?: string
  className?: string
}

export type SettingsValues = {
  name: string
  email: string
  /** Notification id to on or off. */
  notifications: Record<string, boolean>
  reminderLead: string
  template: string
}

export type SettingsNotification = { id: string; label: string; description: string }

export type SettingsPageProps = {
  title?: string
  /** The account the settings belong to, shown beside the title. */
  account?: string
  defaultValues?: SettingsValues
  /** What is stored. Leave out to treat defaultValues as stored. */
  savedValues?: SettingsValues
  profile?: { initials: string; role: string }
  notifications?: SettingsNotification[]
  leadOptions?: SettingsOption[]
  /** What {patient}, {time} and so on become in the preview. */
  templateSample?: Record<string, string>
  templateLimit?: number
  danger?: {
    pauseLabel: string
    pauseDescription: string
    deleteLabel: string
    deleteDescription: string
    /** What must be typed before the delete button works. */
    confirmWord: string
    consequence: string
  }
  onSave?: (values: SettingsValues) => void | Promise<void>
  onChangePhoto?: () => void
  onPause?: () => void
  onDelete?: () => void | Promise<void>
  className?: string
}
```

## Keyboard and screen readers

Every control is named by its row label. Switches and the select are Radix, so Space flips a switch and the arrow keys, typing and Escape work in the select. The section links are a navigation list with the current one marked; the small-screen select moves focus to the chosen section's heading. Opening the delete step moves focus to its field, Escape closes it and returns focus to the button, and the delete button stays off until the clinic name is typed. Saving and discarding are announced.

## Done when

- The file exports `SettingsPage` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
