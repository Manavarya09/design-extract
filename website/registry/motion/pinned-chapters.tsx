"use client"

// designlang motion: Pinned chapters.
// Written for the library; no third-party code.
// A picture stays pinned beside a column of text. As each chapter of the
// text reaches the middle of the scrolling area, the pinned picture changes
// to that chapter's: the new one fades in over the old while easing back
// from a slightly larger size, so the change reads as a slow dissolve, not a
// cut. The scroll only decides which chapter is current; the dissolve itself
// runs on a clock, so it is the same whatever the scrolling speed. Only
// opacity and scale are animated. With reduced motion the pictures swap with
// a short fade and do not change size.

import * as React from "react"

import { cn } from "@/lib/utils"

export type Chapter = {
  id: string
  /** The pinned picture for this chapter. It should fill its frame. */
  media: React.ReactNode
  /** The chapter's text. */
  content: React.ReactNode
}

export type PinnedChaptersProps = {
  chapters: Chapter[]
  /** Milliseconds for one picture to dissolve into the next. */
  duration?: number
  /** The size the arriving picture starts at, where 1 is its own size. */
  zoom?: number
  /** The curve of the dissolve, as CSS. */
  easing?: string
  /** Told which chapter is current, should you want to show it. */
  onChapter?: (index: number) => void
  className?: string
}

export function PinnedChapters({ chapters, duration = 900, zoom = 1.08, easing = "cubic-bezier(0.22, 1, 0.36, 1)", onChapter, className }: PinnedChaptersProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const [current, setCurrent] = React.useState(0)
  const told = React.useRef(onChapter)
  told.current = onChapter

  // The current chapter is the one crossing the middle of the nearest scrolling area.
  React.useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver === "undefined") return
    let scroller: HTMLElement | null = el.parentElement
    while (scroller && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const index = Number((entry.target as HTMLElement).dataset.chapter)
          setCurrent(index)
          told.current?.(index)
        }
      },
      { root: scroller, rootMargin: "-50% 0px -50% 0px" }
    )
    for (const section of el.querySelectorAll("[data-chapter]")) observer.observe(section)
    return () => observer.disconnect()
  }, [chapters.length])

  return (
    <div ref={root} className={cn("grid grid-cols-2 gap-8", className)} style={{ "--in": `${duration}ms`, "--settle": `${Math.round(duration * 1.8)}ms`, "--ease": easing, "--zoom": String(zoom) } as React.CSSProperties}>
      <div className="relative">
        <div className="sticky top-8 aspect-[4/5] overflow-hidden rounded-card bg-muted">
          {chapters.map((chapter, i) => (
            <div
              key={chapter.id}
              aria-hidden={i !== current}
              data-state={i === current ? "open" : "closed"}
              data-motion-track={i === 1 ? "" : undefined}
              className={cn(
                // Leaving: it stays put and is covered; it fades only once the next is over it.
                "absolute inset-0 scale-(--zoom) opacity-0 [transition:opacity_var(--in)_linear_var(--in),scale_0s_linear_calc(var(--in)*2)]",
                "data-[state=open]:z-10 data-[state=open]:scale-100 data-[state=open]:opacity-100 data-[state=open]:[transition:opacity_var(--in)_var(--ease),scale_var(--settle)_var(--ease)]",
                "motion-reduce:scale-100 motion-reduce:[transition:opacity_150ms_linear] motion-reduce:data-[state=open]:[transition:opacity_150ms_linear]"
              )}
            >
              {chapter.media}
            </div>
          ))}
        </div>
      </div>
      <div>
        {chapters.map((chapter, i) => (
          <section key={chapter.id} data-chapter={i} className="flex min-h-[26rem] flex-col justify-center py-8">
            {chapter.content}
          </section>
        ))}
      </div>
    </div>
  )
}
