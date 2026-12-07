"use client"

import * as React from "react"

import {
  FileDropzone,
  FileList,
  formatBytes,
  summarize,
  type UploadFile,
} from "../file-upload"

const MB = 1024 * 1024

// What the server renders: one done, one part way, one failed.
const initial: UploadFile[] = [
  { id: "referral", name: "Referral letter, Dr Reyes.pdf", size: 1.4 * MB, status: "done" },
  { id: "xray", name: "Panoramic X-ray 2026-05-06.dcm", size: 18.2 * MB, status: "uploading", progress: 60 },
  { id: "scan", name: "Insurance card (both sides).heic", size: 31.6 * MB, status: "failed", error: "Larger than 25 MB." },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export default function FileUploadDemo() {
  const [files, setFiles] = React.useState(initial)
  const counter = React.useRef(0)

  // Stands in for a real upload: every tick moves each file along a little.
  const uploading = files.some((f) => f.status === "uploading")
  React.useEffect(() => {
    if (!uploading) return
    const timer = window.setInterval(() => {
      setFiles((list) =>
        list.map((f) => {
          if (f.status !== "uploading") return f
          const progress = Math.min(100, (f.progress ?? 0) + (f.size > 10 * MB ? 4 : 12))
          return progress >= 100 ? { ...f, status: "done", progress: 100 } : { ...f, progress }
        })
      )
    }, 700)
    return () => window.clearInterval(timer)
  }, [uploading])

  const add = (chosen: File[]) =>
    setFiles((list) => [
      ...list,
      ...chosen.map((file): UploadFile => {
        counter.current += 1
        const tooBig = file.size > 25 * MB
        return {
          id: `new-${counter.current}`,
          name: file.name,
          size: file.size,
          status: tooBig ? "failed" : "uploading",
          progress: 0,
          error: tooBig ? "Larger than 25 MB." : undefined,
        }
      }),
    ])
  const remove = (id: string) => setFiles((list) => list.filter((f) => f.id !== id))
  // In the demo a second try always goes through.
  const retry = (id: string) =>
    setFiles((list) =>
      list.map((f) => (f.id === id ? { ...f, status: "uploading", progress: 0, size: Math.min(f.size, 9.8 * MB), error: undefined } : f))
    )

  const total = files.reduce((sum, f) => sum + f.size, 0)
  const ready = files.length > 0 && files.every((f) => f.status === "done")

  return (
    <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2 border-b border-border px-5 py-5 sm:px-8">
        <div>
          <h2 className="text-xl font-pack-heading">Add documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            For Amara Lindqvist, ahead of her visit with Dr Okafor on Thu 14 May.
          </p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {files.length} {files.length === 1 ? "file" : "files"}, {formatBytes(total)}
        </p>
      </header>

      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5 px-5 py-6 sm:px-8">
          <FileDropzone
            onAdd={add}
            accept=".pdf,.dcm,image/*"
            title="Drop files here, or choose from your computer"
            hint="PDF, images or DICOM. Up to 25 MB each."
            className="lg:py-14"
          />
          <ul className="grid gap-2.5 text-sm text-muted-foreground">
            {[
              "Files go straight to the patient's record.",
              "Only the care team at Northgate Dental can open them.",
              "The patient can see what was added in their app.",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-foreground" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m3.5 8.5 3 3 6-7" />
                </svg>
                {line}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col border-t border-border lg:border-t-0 lg:border-l">
          <div className="flex-1 px-5 py-4 sm:px-8">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 pt-2 pb-1">
              <h3 className="text-sm font-pack-heading">Files</h3>
              <p role="status" className="text-sm text-muted-foreground tabular-nums">
                {summarize(files)}
              </p>
            </div>
            {files.length ? (
              <FileList files={files} onRemove={remove} onRetry={retry} aria-label="Files" />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Nothing added yet. Files you drop on the left appear here.
              </p>
            )}
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-border px-5 py-4 sm:px-8">
            <p className="text-sm text-muted-foreground">
              {ready ? "Everything is uploaded." : "Retry or remove the failed file."}
            </p>
            <div className="flex gap-2">
              <button type="button" className={`inline-flex h-10 items-center rounded-button border border-input bg-background px-4 text-sm font-medium text-foreground ${focus}`}>
                Cancel
              </button>
              <button type="button" disabled={!ready} className={`inline-flex h-10 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50 ${focus}`}>
                Save to record
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  )
}
