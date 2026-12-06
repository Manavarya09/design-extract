"use client"

// designlang UI: file upload.
// Written for the library; no third-party code.
// A drop zone over a real file input, and a list of files with size, a
// progress bar, done and failed states, retry and remove. It does not upload
// anything: pass the files in and move them along from your own code.

import * as React from "react"

import { cn } from "@/lib/utils"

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

/** 1536 becomes "1.5 KB". */
export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ["KB", "MB", "GB"]
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value >= 10 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

/* Drop zone --------------------------------------------------------------- */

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

export function FileDropzone({
  onAdd,
  title = "Drop files here, or choose from your computer",
  hint,
  accept,
  multiple = true,
  disabled = false,
  name,
  className,
  ...props
}: FileDropzoneProps) {
  const [over, setOver] = React.useState(false)
  // Enter and leave fire for every child; count them so the state is steady.
  const depth = React.useRef(0)

  const add = (list: FileList | null) => {
    const files = Array.from(list ?? [])
    if (files.length) onAdd?.(multiple ? files : files.slice(0, 1))
  }

  return (
    <label
      data-slot="file-dropzone"
      data-over={over ? "" : undefined}
      data-disabled={disabled ? "" : undefined}
      onDragEnter={(event) => {
        event.preventDefault()
        depth.current += 1
        if (!disabled) setOver(true)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setOver(false)
      }}
      onDrop={(event) => {
        event.preventDefault()
        depth.current = 0
        setOver(false)
        if (!disabled) add(event.dataTransfer.files)
      }}
      className={cn(
        "relative flex cursor-pointer flex-col items-center justify-center gap-3 rounded-card border border-dashed border-input bg-background px-6 py-10 text-center text-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring data-[disabled]:cursor-not-allowed data-[disabled]:opacity-60 data-[over]:border-solid data-[over]:border-foreground",
        className
      )}
      {...props}
    >
      {/* A real file input: Tab reaches it, Enter or Space opens the chooser. */}
      <input
        type="file"
        name={name}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        className="sr-only"
        onChange={(event) => {
          add(event.target.files)
          // Let the same file be chosen again after it is removed.
          event.target.value = ""
        }}
      />
      <span
        aria-hidden="true"
        className="grid size-11 place-items-center rounded-full border border-border bg-card"
      >
        <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M10 13V3.5M6.25 7 10 3.25 13.75 7" />
          <path d="M3.5 12.5v2.25c0 .97.78 1.75 1.75 1.75h9.5c.97 0 1.75-.78 1.75-1.75V12.5" />
        </svg>
      </span>
      <span className="grid gap-1">
        <span className="text-sm font-medium">{title}</span>
        {hint ? <span className="text-sm text-muted-foreground">{hint}</span> : null}
      </span>
    </label>
  )
}

/* File list ---------------------------------------------------------------- */

function FileGlyph({ name }: { name: string }) {
  const dot = name.lastIndexOf(".")
  const extension = dot > 0 ? name.slice(dot + 1, dot + 5).toUpperCase() : ""
  return (
    <span
      aria-hidden="true"
      className="relative grid h-11 w-9 shrink-0 place-items-end rounded-[0.3125rem] border border-input bg-background pb-1.5"
    >
      <span className="absolute top-0 right-0 size-2.5 rounded-bl-[0.25rem] border-b border-l border-input bg-card" />
      <span className="w-full text-center text-[0.5625rem] leading-none font-semibold tracking-wide">
        {extension}
      </span>
    </span>
  )
}

const iconButton =
  "grid size-8 shrink-0 place-items-center rounded-button text-muted-foreground hover:text-foreground"

export type FileRowProps = Omit<React.ComponentProps<"li">, "children"> & {
  file: UploadFile
  onRemove?: (id: string) => void
  onRetry?: (id: string) => void
}

export function FileRow({ file, onRemove, onRetry, className, ...props }: FileRowProps) {
  const percent = Math.max(0, Math.min(100, Math.round(file.progress ?? 0)))
  return (
    <li
      data-slot="file-row"
      data-status={file.status}
      className={cn("flex items-start gap-3 py-3.5", className)}
      {...props}
    >
      <FileGlyph name={file.name} />
      <div className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)] gap-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="min-w-0 truncate text-sm font-medium text-foreground">{file.name}</p>
          <p className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {file.status === "uploading"
              ? `${formatBytes((file.size * percent) / 100)} of ${formatBytes(file.size)}`
              : formatBytes(file.size)}
          </p>
        </div>

        {file.status === "uploading" ? (
          <div className="flex items-center gap-3">
            <div
              role="progressbar"
              aria-label={`Uploading ${file.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-border"
            >
              <div
                className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out motion-reduce:transition-none"
                style={{ width: `${percent}%` }}
              />
            </div>
            <span className="w-9 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
              {percent}%
            </span>
          </div>
        ) : file.status === "done" ? (
          <p className="flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0 text-foreground" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="m3.5 8.5 3 3 6-7" />
            </svg>
            Uploaded
          </p>
        ) : (
          <p className="flex items-start gap-1.5 text-[0.8125rem] font-medium text-foreground">
            <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2 14.5 13.5h-13L8 2Z" />
              <path d="M8 6.5v3M8 11.5v.01" />
            </svg>
            <span>
              Not uploaded. {file.error ?? "Something went wrong."}
            </span>
          </p>
        )}
      </div>

      <div className="-my-1 -mr-1.5 flex shrink-0 items-center">
        {file.status === "failed" && onRetry ? (
          <button
            type="button"
            aria-label={`Try ${file.name} again`}
            onClick={() => onRetry(file.id)}
            className={cn(iconButton, focusRing)}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 8a5 5 0 1 1-1.6-3.7" />
              <path d="M13.25 2.5v3h-3" />
            </svg>
          </button>
        ) : null}
        {onRemove ? (
          <button
            type="button"
            aria-label={`${file.status === "uploading" ? "Cancel" : "Remove"} ${file.name}`}
            onClick={() => onRemove(file.id)}
            className={cn(iconButton, focusRing)}
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        ) : null}
      </div>
    </li>
  )
}

export type FileListProps = Omit<React.ComponentProps<"ul">, "children"> & {
  files: UploadFile[]
  onRemove?: (id: string) => void
  onRetry?: (id: string) => void
}

export function FileList({ files, onRemove, onRetry, className, ...props }: FileListProps) {
  return (
    <ul
      data-slot="file-list"
      className={cn("min-w-0 divide-y divide-border", className)}
      {...props}
    >
      {files.map((file) => (
        <FileRow key={file.id} file={file} onRemove={onRemove} onRetry={onRetry} />
      ))}
    </ul>
  )
}

/** "2 of 3 uploaded, 1 failed": the list in one line. */
export function summarize(files: UploadFile[]) {
  const done = files.filter((f) => f.status === "done").length
  const failed = files.filter((f) => f.status === "failed").length
  const going = files.filter((f) => f.status === "uploading").length
  if (!files.length) return "No files yet"
  return [
    `${done} of ${files.length} uploaded`,
    going ? `${going} in progress` : null,
    failed ? `${failed} failed` : null,
  ]
    .filter(Boolean)
    .join(", ")
}

/* Both together ------------------------------------------------------------ */

export type FileUploadProps = Omit<React.ComponentProps<"div">, "title"> &
  Pick<FileDropzoneProps, "onAdd" | "title" | "hint" | "accept" | "multiple" | "disabled" | "name"> &
  Pick<FileListProps, "files" | "onRemove" | "onRetry">

export function FileUpload({
  files,
  onAdd,
  onRemove,
  onRetry,
  title,
  hint,
  accept,
  multiple,
  disabled,
  name,
  className,
  ...props
}: FileUploadProps) {
  return (
    <div data-slot="file-upload" className={cn("grid grid-cols-[minmax(0,1fr)] gap-3", className)} {...props}>
      <FileDropzone
        onAdd={onAdd}
        title={title}
        hint={hint}
        accept={accept}
        multiple={multiple}
        disabled={disabled}
        name={name}
      />
      {files.length ? (
        <FileList files={files} onRemove={onRemove} onRetry={onRetry} aria-label="Files" />
      ) : null}
      {/* Says the totals, not every percent, so a screen reader is not flooded. */}
      <p role="status" className="sr-only">
        {summarize(files)}
      </p>
    </div>
  )
}
