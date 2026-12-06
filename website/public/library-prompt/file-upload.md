Build a React UI component called `FileUpload`: "File upload".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A drop zone over a real file input, and a list of files with name, size, a progress bar, done and failed states, retry and remove. It does not upload anything itself: you pass the files in and handle the callbacks.

## How it works

A drop zone over a real file input, and a list of files with size, a progress bar, done and failed states, retry and remove. It does not upload anything: pass the files in and move them along from your own code.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type UploadFile = {
  id: string
  name: string
  /** In bytes. */
  size: number
  status: "uploading" | "done" | "failed"
  /** 0 to 100 while uploading. */
  progress?: number
  /** Why it failed, in a few words. */
  error?: string
}

export type FileDropzoneProps = Omit<React.ComponentProps<"label">, "title"> & {
  /** Called with the files that were dropped or chosen. */
  onAdd?: (files: File[]) => void
  title?: React.ReactNode
  /** The limits, in words: types and size. */
  hint?: React.ReactNode
  /** Passed to the file input, e.g. ".pdf,image/*". */
  accept?: string
  multiple?: boolean
  disabled?: boolean
  name?: string
}

export type FileRowProps = Omit<React.ComponentProps<"li">, "children"> & {
  file: UploadFile
  onRemove?: (id: string) => void
  onRetry?: (id: string) => void
}

export type FileListProps = Omit<React.ComponentProps<"ul">, "children"> & {
  files: UploadFile[]
  onRemove?: (id: string) => void
  onRetry?: (id: string) => void
}

export type FileUploadProps = Omit<React.ComponentProps<"div">, "title"> &
```

## Keyboard and screen readers

The drop zone is a label around a native file input, so Tab reaches it and Enter or Space opens the file chooser. Each progress bar has progressbar semantics with its value, failures are stated in words with an icon, and the remove and retry buttons name their file. A summary of the list is announced when it changes.

## Done when

- The file exports `FileUpload` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
