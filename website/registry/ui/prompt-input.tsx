"use client"

// designlang UI: prompt input.
// Built on Radix DropdownMenu (MIT) for the model menu; the rest is written
// for the library. The box an AI product asks in: a textarea that grows with
// what is typed, suggestion chips while it is empty, removable attachment
// chips, a small model menu and a send button that turns into Stop while a
// reply is being written. Enter sends, Shift+Enter starts a new line. Text,
// attachments and model can each be controlled or left to the component.

import * as React from "react"
import { DropdownMenu } from "radix-ui"

import { cn } from "@/lib/utils"

export type PromptAttachment = {
  id: string
  name: string
  /** Shown after the name: "240 KB", "3 pages". */
  detail?: string
  /** "image" draws a picture mark; anything else a page. */
  kind?: "file" | "image"
}

export type PromptModel = {
  value: string
  label: string
  /** One quiet line under the label in the menu. */
  description?: string
}

export type PromptSubmit = {
  text: string
  attachments: PromptAttachment[]
  model?: string
}

export type PromptInputProps = Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> & {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  attachments?: PromptAttachment[]
  defaultAttachments?: PromptAttachment[]
  onAttachmentsChange?: (attachments: PromptAttachment[]) => void
  /** Called by the attach button. Leave out to let the component open a file picker itself. */
  onAttach?: () => void
  /** What the built-in file picker accepts, as the accept attribute. */
  accept?: string
  models?: PromptModel[]
  model?: string
  defaultModel?: string
  onModelChange?: (model: string) => void
  /** Shown above the box while it is empty. Choosing one fills the box. */
  suggestions?: string[]
  onSubmit?: (message: PromptSubmit) => void
  /** A reply is being written: the send button becomes Stop. */
  busy?: boolean
  onStop?: () => void
  placeholder?: string
  /** The field's name for screen readers. */
  label?: string
  /** The most lines the box grows to before it scrolls. */
  maxRows?: number
  /** A quiet line under the box, such as a note on what the assistant can see. */
  footnote?: React.ReactNode
  disabled?: boolean
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const ghostButton =
  "inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-button px-2 text-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"

const stroke = {
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const

// One value that is either passed in or kept here.
function useControllable<T>(value: T | undefined, fallback: T, onChange?: (next: T) => void) {
  const [own, setOwn] = React.useState(fallback)
  const controlled = value !== undefined
  const current = controlled ? value : own
  const set = React.useCallback(
    (next: T) => {
      if (!controlled) setOwn(next)
      onChange?.(next)
    },
    [controlled, onChange]
  )
  return [current, set] as const
}

function bytes(size: number) {
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`
  return `${(size / (1024 * 1024)).toFixed(1)} MB`
}

export function PromptInput({
  value,
  defaultValue = "",
  onValueChange,
  attachments,
  defaultAttachments = [],
  onAttachmentsChange,
  onAttach,
  accept,
  models = [],
  model,
  defaultModel,
  onModelChange,
  suggestions = [],
  onSubmit,
  busy = false,
  onStop,
  placeholder = "Ask anything",
  label = "Message",
  maxRows = 8,
  footnote,
  disabled = false,
  className,
  ...props
}: PromptInputProps) {
  const id = React.useId()
  const [text, setText] = useControllable(value, defaultValue, onValueChange)
  const [files, setFiles] = useControllable(attachments, defaultAttachments, onAttachmentsChange)
  const [chosen, setChosen] = useControllable(model, defaultModel ?? models[0]?.value ?? "", onModelChange)
  const [status, setStatus] = React.useState("")
  const area = React.useRef<HTMLTextAreaElement>(null)
  const picker = React.useRef<HTMLInputElement>(null)

  const empty = text.trim() === "" && files.length === 0
  const current = models.find((m) => m.value === chosen)

  // Grow with the text, up to maxRows, then scroll.
  React.useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = "auto"
    const style = getComputedStyle(el)
    const edge = el.offsetHeight - el.clientHeight
    const most = (parseFloat(style.lineHeight) || 24) * maxRows + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) + edge
    const wanted = el.scrollHeight + edge
    el.style.height = `${Math.min(wanted, most)}px`
    el.style.overflowY = wanted > most ? "auto" : "hidden"
  }, [text, maxRows])

  function send() {
    if (busy || disabled || empty) return
    onSubmit?.({ text: text.trim(), attachments: files, model: chosen || undefined })
    setText("")
    setFiles([])
    setStatus("Message sent.")
    area.current?.focus()
  }

  function stop() {
    onStop?.()
    setStatus("Stopped.")
    area.current?.focus()
  }

  function remove(item: PromptAttachment) {
    setFiles(files.filter((f) => f.id !== item.id))
    setStatus(`${item.name} removed.`)
    area.current?.focus()
  }

  function picked(list: FileList | null) {
    if (!list?.length) return
    const added = Array.from(list).map((file, index) => ({
      id: `${file.name}-${file.size}-${Date.now()}-${index}`,
      name: file.name,
      detail: bytes(file.size),
      kind: file.type.startsWith("image/") ? ("image" as const) : ("file" as const),
    }))
    setFiles([...files, ...added])
    setStatus(added.length === 1 ? `${added[0].name} attached.` : `${added.length} files attached.`)
    if (picker.current) picker.current.value = ""
  }

  return (
    <form
      data-slot="prompt-input"
      className={cn("grid gap-3", className)}
      onSubmit={(event) => {
        event.preventDefault()
        send()
      }}
      {...props}
    >
      {suggestions.length > 0 && text === "" && files.length === 0 && !busy ? (
        <ul data-slot="prompt-suggestions" aria-label="Suggestions" className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <li key={suggestion} className="min-w-0 max-w-full">
              <button
                type="button"
                disabled={disabled}
                onClick={() => {
                  setText(suggestion)
                  area.current?.focus()
                }}
                className={cn(
                  "max-w-full truncate rounded-full border border-border bg-background px-3.5 py-1.5 text-left text-sm text-foreground hover:border-foreground disabled:pointer-events-none disabled:opacity-50",
                  focus
                )}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <div
        data-slot="prompt-box"
        data-disabled={disabled || undefined}
        className="rounded-card border border-input bg-background shadow-sm focus-within:border-foreground data-[disabled]:opacity-60"
        onClick={(event) => {
          // A click on the empty part of the box puts the caret in the text.
          if (event.target === event.currentTarget) area.current?.focus()
        }}
      >
        {files.length > 0 ? (
          <ul data-slot="prompt-attachments" aria-label="Attachments" className="flex flex-wrap gap-2 px-3 pt-3">
            {files.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 max-w-full items-center gap-2 rounded-button border border-border bg-card py-1 pl-2 pr-1 text-sm text-card-foreground"
              >
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[calc(var(--radius)-4px)] bg-muted text-muted-foreground">
                  {item.kind === "image" ? (
                    <svg {...stroke} className="size-4">
                      <rect x="2" y="3" width="12" height="10" rx="1.5" />
                      <path d="m2.5 11.5 3.25-3.25 2.5 2.5 1.75-1.75 3.5 3.25" />
                      <circle cx="10.5" cy="6" r="1" />
                    </svg>
                  ) : (
                    <svg {...stroke} className="size-4">
                      <path d="M9 1.75H4.5a1 1 0 0 0-1 1v10.5a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.25L9 1.75Z" />
                      <path d="M9 1.75v3.5h3.5M5.75 8.5h4.5M5.75 11h3" />
                    </svg>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block max-w-48 truncate font-medium">{item.name}</span>
                  {item.detail ? <span className="block text-xs text-muted-foreground">{item.detail}</span> : null}
                </span>
                <button
                  type="button"
                  onClick={() => remove(item)}
                  className={cn("grid size-7 shrink-0 place-items-center rounded-button text-muted-foreground hover:bg-muted hover:text-foreground", focus)}
                >
                  <span className="sr-only">Remove {item.name}</span>
                  <svg {...stroke} className="size-3.5">
                    <path d="m4 4 8 8M12 4l-8 8" />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        <label htmlFor={`${id}-text`} className="sr-only">
          {label}
        </label>
        <textarea
          ref={area}
          id={`${id}-text`}
          rows={1}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          aria-describedby={`${id}-keys`}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return
            event.preventDefault()
            send()
          }}
          className="block max-h-[60vh] min-h-12 w-full resize-none overflow-hidden border-0 border-input bg-transparent px-4 pb-2 pt-3.5 text-base leading-6 text-foreground outline-none placeholder:text-muted-foreground"
        />
        <p id={`${id}-keys`} className="sr-only">
          Enter sends. Shift and Enter start a new line.
        </p>

        <div className="flex items-center gap-1 px-2 pb-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => (onAttach ? onAttach() : picker.current?.click())}
            className={cn(ghostButton, focus, "w-8 px-0")}
          >
            <span className="sr-only">Attach files</span>
            <svg {...stroke} className="size-4">
              <path d="M13.25 7.5 8.1 12.65a3.25 3.25 0 0 1-4.6-4.6l5.3-5.3a2.1 2.1 0 0 1 3 3L6.5 11a1 1 0 0 1-1.4-1.4L10 4.75" />
            </svg>
          </button>
          {onAttach ? null : (
            <input
              ref={picker}
              type="file"
              multiple
              accept={accept}
              tabIndex={-1}
              aria-hidden="true"
              className="sr-only"
              onChange={(event) => picked(event.target.files)}
            />
          )}

          {models.length > 0 ? (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger disabled={disabled} className={cn(ghostButton, focus, "min-w-0 data-[state=open]:bg-muted data-[state=open]:text-foreground")}>
                <span className="sr-only">Model: </span>
                <span className="truncate">{current?.label ?? "Choose a model"}</span>
                <svg {...stroke} className="size-3.5 shrink-0">
                  <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
                </svg>
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  side="top"
                  align="start"
                  sideOffset={6}
                  collisionPadding={8}
                  className="z-50 w-72 max-w-[calc(100vw-1rem)] rounded-card border border-border bg-popover p-1.5 text-popover-foreground shadow-xl outline-none"
                >
                  <DropdownMenu.Label className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-muted-foreground">Model</DropdownMenu.Label>
                  <DropdownMenu.RadioGroup value={chosen} onValueChange={setChosen}>
                    {models.map((m) => (
                      <DropdownMenu.RadioItem
                        key={m.value}
                        value={m.value}
                        className="group/item relative flex cursor-default select-none items-start gap-2.5 rounded-button py-2 pl-8 pr-2.5 text-sm outline-none data-[highlighted]:bg-foreground data-[highlighted]:text-background"
                      >
                        <DropdownMenu.ItemIndicator className="absolute left-2.5 top-2.5">
                          <svg {...stroke} strokeWidth={2} className="size-3.5">
                            <path d="M3.5 8.5l3 3 6-7" />
                          </svg>
                        </DropdownMenu.ItemIndicator>
                        <span className="min-w-0">
                          <span className="block font-medium">{m.label}</span>
                          {m.description ? (
                            <span className="block text-xs text-muted-foreground group-data-[highlighted]/item:text-background">{m.description}</span>
                          ) : null}
                        </span>
                      </DropdownMenu.RadioItem>
                    ))}
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          ) : null}

          <span aria-hidden="true" className="ml-auto hidden pr-2 text-xs text-muted-foreground sm:inline">
            Shift + Enter for a new line
          </span>

          {busy ? (
            <button
              type="button"
              onClick={stop}
              className={cn(
                "ml-auto inline-flex h-9 shrink-0 items-center gap-2 rounded-button bg-foreground px-3 text-sm font-medium text-background hover:bg-foreground/90 sm:ml-0",
                focus
              )}
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="currentColor">
                <rect x="3.5" y="3.5" width="9" height="9" rx="1.5" />
              </svg>
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={disabled || empty}
              className={cn(
                "ml-auto grid size-9 shrink-0 place-items-center rounded-button bg-primary text-primary-foreground hover:bg-primary/90 disabled:pointer-events-none disabled:opacity-40 sm:ml-0",
                focus
              )}
            >
              <span className="sr-only">Send</span>
              <svg {...stroke} strokeWidth={1.75} className="size-4">
                <path d="M8 13V3M3.75 7.25 8 3l4.25 4.25" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {footnote ? <p className="px-1 text-center text-xs text-muted-foreground">{footnote}</p> : null}
      <p role="status" className="sr-only">
        {status}
      </p>
    </form>
  )
}
