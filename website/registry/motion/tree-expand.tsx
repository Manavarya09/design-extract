"use client"

// designlang motion: Tree expand.
// Written for the library; no third-party code.
// A tree whose branches open under their parent. Open a branch and its rows
// take their place in the layout at once: they are wiped in from the top
// with clip-path while they fade, the rows below are put back where they
// were with a transform and travel down on the same clock (FLIP, through the
// kit), and the caret turns a quarter. No height is animated. Close it
// mid-flight and everything turns round from where it is.
// It is the WAI-ARIA tree: one tab stop, the arrow keys move and open and
// close, Home and End jump, Enter or Space toggles, and a typed letter goes
// to the next row that starts with it. A branch opened from the keyboard is
// simply open, with no motion: somebody stepping through a tree with the
// arrow keys should never wait for it.
// With reduced motion every branch opens and closes at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useFlip, usePresence } from "./lib/motion"

export type TreeNode = {
  id: string
  label: string
  /** Something small at the end of the row, such as a count or a time. */
  detail?: React.ReactNode
  children?: TreeNode[]
}

export type TreeExpandProps = {
  nodes: TreeNode[]
  /** The ids of the open branches, when you hold the state yourself. */
  expanded?: string[]
  onExpandedChange?: (ids: string[]) => void
  /** The branches that start open, when you do not. */
  defaultExpanded?: string[]
  /** Called when a row with no children is chosen. */
  onAction?: (id: string) => void
  /** Milliseconds for a branch to open or close. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the tree for screen readers. */
  label?: string
  className?: string
}

type Flat = { node: TreeNode; level: number; parent: string | null; at: number; of: number }

const SHUT = "inset(-4px -4px 100% -4px)"

function Branch({ open, children }: { open: boolean; children: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(open, ref)
  // A branch the page opened with is simply open, until it has been closed once.
  const still = React.useRef(open)
  if (!open) still.current = false
  const fresh = !still.current
  if (!mounted) return null
  return (
    // Closing: no height at once, so the rows below can come up.
    <div ref={ref} role="group" data-state={state} inert={!open} className="group/branch data-[state=closed]:h-0">
      <div
        role="none"
        data-motion-track=""
        style={{ "--shut": SHUT } as React.CSSProperties}
        className={cn(
          "[clip-path:inset(-4px_-4px_0%_-4px)] transition-[clip-path,opacity] duration-(--d) ease-(--ease)",
          "group-data-[state=closed]/branch:[clip-path:var(--shut)] group-data-[state=closed]/branch:opacity-0",
          fresh && "starting:[clip-path:var(--shut)] starting:opacity-0",
          "group-data-instant/tree:transition-none motion-reduce:transition-none"
        )}
      >
        {children}
      </div>
    </div>
  )
}

export function TreeExpand({ nodes, expanded, onExpandedChange, defaultExpanded = [], onAction, duration = 180, easing = "cubic-bezier(0.2, 0, 0, 1)", label, className }: TreeExpandProps) {
  const uid = React.useId()
  const root = React.useRef<HTMLDivElement>(null)
  const [own, setOwn] = React.useState(defaultExpanded)
  const open = expanded === undefined ? own : expanded
  const flipper = useFlip(root, { duration, easing }, { size: false, name: "open" })

  // Every row that can be seen, in order: what the arrow keys walk through.
  const rows: Flat[] = []
  const walk = (list: TreeNode[], level: number, parent: string | null) =>
    list.forEach((node, i) => {
      rows.push({ node, level, parent, at: i + 1, of: list.length })
      if (node.children?.length && open.includes(node.id)) walk(node.children, level + 1, node.id)
    })
  walk(nodes, 1, null)

  const [active, setActive] = React.useState<string | null>(null)
  const current = rows.some((row) => row.node.id === active) ? active : (rows[0]?.node.id ?? null)

  // A change made with the keyboard is instant. Any other is measured first and animated.
  const byKeys = React.useRef(false)
  const instant = React.useRef(false)
  const key = [...open].sort().join("\n")
  const seen = React.useRef(key)
  if (seen.current !== key) {
    seen.current = key
    instant.current = byKeys.current
    byKeys.current = false
    if (!instant.current) flipper.read()
  }
  const toggle = (id: string, keys: boolean) => {
    byKeys.current = keys
    const next = open.includes(id) ? open.filter((other) => other !== id) : [...open, id]
    if (expanded === undefined) setOwn(next)
    onExpandedChange?.(next)
  }
  const focus = (id: string | null | undefined) => {
    if (!id) return
    setActive(id)
    root.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(id)}"]`)?.focus()
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    const i = rows.findIndex((row) => row.node.id === current)
    const row = rows[i]
    if (!row || event.altKey || event.ctrlKey || event.metaKey) return
    const branch = Boolean(row.node.children?.length)
    const isOpen = branch && open.includes(row.node.id)
    let handled = true
    if (event.key === "ArrowDown") focus(rows[i + 1]?.node.id)
    else if (event.key === "ArrowUp") focus(rows[i - 1]?.node.id)
    else if (event.key === "Home") focus(rows[0].node.id)
    else if (event.key === "End") focus(rows[rows.length - 1].node.id)
    else if (event.key === "ArrowRight") {
      if (branch && !isOpen) toggle(row.node.id, true)
      else if (isOpen) focus(rows[i + 1]?.node.id)
    } else if (event.key === "ArrowLeft") {
      if (isOpen) toggle(row.node.id, true)
      else focus(row.parent)
    } else if (event.key === "Enter" || event.key === " ") {
      if (branch) toggle(row.node.id, true)
      else onAction?.(row.node.id)
    } else if (event.key.length === 1 && /\S/.test(event.key)) {
      // A typed letter goes to the next row that starts with it.
      const letter = event.key.toLowerCase()
      const hit = [...rows.slice(i + 1), ...rows.slice(0, i)].find((other) => other.node.label.toLowerCase().startsWith(letter))
      if (hit) focus(hit.node.id)
      else handled = false
    } else handled = false
    if (handled) event.preventDefault()
  }

  const onClick = (event: React.MouseEvent) => {
    const el = (event.target as Element).closest<HTMLElement>("[data-row]")
    const id = el?.dataset.row
    const row = rows.find((other) => other.node.id === id)
    if (!row || !id) return
    setActive(id)
    if (row.node.children?.length) toggle(id, false)
    else onAction?.(id)
  }

  const render = (list: TreeNode[], level: number): React.ReactNode =>
    list.map((node, i) => {
      const branch = Boolean(node.children?.length)
      const isOpen = branch && open.includes(node.id)
      return (
        <div
          key={node.id}
          role="treeitem"
          data-node={node.id}
          aria-labelledby={`${uid}-${node.id}`}
          aria-level={level}
          aria-posinset={i + 1}
          aria-setsize={list.length}
          aria-expanded={branch ? isOpen : undefined}
          tabIndex={node.id === current ? 0 : -1}
          onFocus={(event) => {
            if (event.target === event.currentTarget) setActive(node.id)
          }}
          className="outline-none [&:focus-visible>[data-row]]:outline-2 [&:focus-visible>[data-row]]:-outline-offset-2 [&:focus-visible>[data-row]]:outline-ring"
        >
          <div
            data-row={node.id}
            data-flip={node.id}
            style={{ paddingLeft: `${(level - 1) * 1.25 + 0.5}rem` }}
            className="flex h-10 cursor-pointer items-center gap-2 rounded-button pr-3 text-sm hover:bg-accent hover:text-accent-foreground"
          >
            {branch ? (
              <svg viewBox="0 0 16 16" aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-[rotate] duration-150 ease-out group-data-instant/tree:transition-none motion-reduce:transition-none", isOpen && "rotate-90")}>
                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <span aria-hidden="true" className="size-4 shrink-0" />
            )}
            <span id={`${uid}-${node.id}`} className={cn("min-w-0 flex-1 truncate", branch && "font-medium")}>
              {node.label}
            </span>
            {node.detail ? <span className="shrink-0 text-muted-foreground tabular-nums">{node.detail}</span> : null}
          </div>
          {branch ? (
            <Branch open={isOpen}>
              {render(node.children!, level + 1)}
            </Branch>
          ) : null}
        </div>
      )
    })

  return (
    <div
      ref={root}
      role="tree"
      aria-label={label}
      data-instant={instant.current ? "" : undefined}
      onKeyDown={onKeyDown}
      onClick={onClick}
      style={{ "--d": `${duration}ms`, "--ease": easing } as React.CSSProperties}
      className={cn("group/tree select-none", className)}
    >
      {render(nodes, 1)}
    </div>
  )
}
