Build a React UI component called `UnsavedChangesBar`: "Unsaved changes bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A bar that sticks to the bottom of a form while something is unsaved: "3 unsaved changes" with Discard and Save, a spinner while saving, a short "Saved" moment, and a retry message if the save fails. Comes with useUnsavedChanges, a small hook that knows which fields differ from what is stored (putting a field back lowers the count), UnsavedMark for the dot beside a changed field's label, and useLeaveWarning for the browser's warning before the page is closed.

## How it works

together or alone: useUnsavedChanges, a small form-state hook that knows which fields differ from what is stored (putting a field back lowers the count); UnsavedMark, the dot beside a changed field's label, with words for screen readers; and UnsavedChangesBar, a bar that sticks to the bottom while there are changes, with Discard and Save, a saving state, a "Saved" moment and a retry message if saving fails. useLeaveWarning asks the browser to warn before the page is closed with changes still unsaved.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type UnsavedChanges<T extends Record<string, unknown>> = {
  /** What the form shows now. */
  values: T
  /** What is stored. */
  saved: T
  set: <K extends keyof T>(key: K, value: T[K]) => void
  /** The fields that differ from what is stored, in the order of `saved`. */
  changed: (keyof T)[]
  count: number
  isChanged: (key: keyof T) => boolean
  /** Puts every field back to what is stored. */
  discard: () => void
  /** Treats these values (or the current ones) as stored. Call it after a save succeeds, with what was sent. */
  commit: (next?: T) => void
}

export type UnsavedMarkProps = React.ComponentProps<"span"> & {
  show: boolean
  /** Read after the label by screen readers. */
  label?: string
}

export type UnsavedChangesBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** How many fields differ from what is stored. The bar shows while this is above 0. */
  count: number
  onSave: () => void | Promise<void>
  onDiscard: () => void
  /** "sticky" sits at the bottom of its scrolling parent; "fixed" at the bottom of the screen. */
  position?: "sticky" | "fixed"
  /** Warn before the page is closed while there are changes. */
  warnOnLeave?: boolean
  /** Save with Ctrl+S or Cmd+S while there are changes. */
  saveShortcut?: boolean
  /** The words for the count: (n) => "3 unsaved changes". */
  describe?: (count: number) => string
}
```

## Keyboard and screen readers

The bar is a region named "Unsaved changes". UnsavedMark goes inside the field's label and adds the word "unsaved" to the field's spoken name, so the dot is not the only sign. Save reports busy while saving, and saving, discarding and a failed save are announced through a status message. Ctrl+S or Cmd+S saves when saveShortcut is on. The bar rises into place only for people who have not asked for reduced motion.

## Done when

- The file exports `UnsavedChangesBar` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
