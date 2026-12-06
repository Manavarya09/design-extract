"use client"

// designlang motion: Skeleton to content.
// Written for the library; no third-party code.
// A placeholder that gives way to the real content with a short crossfade and
// no jump. The placeholder and the content sit in the same grid cell, so the
// box is one size before, during and after; draw the placeholder with Bone
// blocks the size of what they stand for. While it waits the placeholder
// carries one slow sheen: every Bone shows its own part of a single band that
// crosses the whole placeholder, so the blocks are in step. Each Bone is told
// where it sits (measured once, and again on resize) and the band is moved
// with a transform. With reduced motion the blocks are still and the swap is
// a plain fade of 150ms or less.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type SkeletonToContentProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** True while the content is not here yet. */
  loading: boolean
  /** The placeholder: Bone blocks laid out like the content. */
  skeleton: React.ReactNode
  /** The real content. */
  children?: React.ReactNode
  /** What screen readers are told while it loads. */
  loadingLabel?: string
  /** Milliseconds the crossfade takes. */
  duration?: number
  /** The curve of the crossfade, as CSS. */
  easing?: string
  /** Milliseconds the sheen takes to cross the placeholder. */
  shimmer?: number
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const KEYFRAMES = "@keyframes mo-skeleton-sheen{from{translate:-100% 0}to{translate:100% 0}}"
const FADE = "transition-[opacity] duration-(--mo-duration) ease-(--mo-easing) motion-reduce:duration-[min(var(--mo-duration),150ms)]"

/** One block of a placeholder. Size it with classes: "size-9 rounded-full", or "my-1 h-3 w-40" for a line of small text. */
export function Bone({ className }: { className?: string }) {
  return (
    <span data-bone="" className={cn("relative block overflow-hidden rounded-sm bg-foreground/10", className)}>
      {/* This block's window onto the one band that crosses the whole placeholder. */}
      <span className="absolute top-(--bone-y,0px) left-(--bone-x,0px) h-(--bone-h,100%) w-(--bone-w,100%) animate-[mo-skeleton-sheen_var(--mo-shimmer,1800ms)_linear_infinite] bg-linear-100 from-transparent from-35% via-foreground/15 via-50% to-transparent to-65% motion-reduce:hidden" />
    </span>
  )
}

export function SkeletonToContent({
  loading,
  skeleton,
  children,
  loadingLabel = "Loading",
  duration = 200,
  easing = "ease-out",
  shimmer = 1800,
  className,
  style,
  ...props
}: SkeletonToContentProps) {
  const layer = React.useRef<HTMLDivElement>(null)
  const { mounted, state } = usePresence(loading, layer)
  // A placeholder that is there from the start is simply there; one that
  // comes back later fades in.
  const [later, setLater] = React.useState(false)
  React.useEffect(() => setLater(true), [])

  // Tell every Bone where it sits in the placeholder, so the sheens line up.
  useIsoEffect(() => {
    const el = layer.current
    if (!mounted || !el) return
    const place = () => {
      const box = el.getBoundingClientRect()
      if (!box.width || !el.offsetWidth) return
      // The page may be scaled; offsets are wanted in the element's own pixels.
      const k = el.offsetWidth / box.width
      for (const bone of el.querySelectorAll<HTMLElement>("[data-bone]")) {
        const r = bone.getBoundingClientRect()
        bone.style.setProperty("--bone-x", `${((box.left - r.left) * k).toFixed(1)}px`)
        bone.style.setProperty("--bone-y", `${((box.top - r.top) * k).toFixed(1)}px`)
        bone.style.setProperty("--bone-w", `${el.offsetWidth}px`)
        bone.style.setProperty("--bone-h", `${el.offsetHeight}px`)
      }
    }
    place()
    if (typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(place)
    observer.observe(el)
    return () => observer.disconnect()
  }, [mounted])

  return (
    <div
      {...props}
      aria-busy={loading}
      style={{ "--mo-duration": `${duration}ms`, "--mo-easing": easing, "--mo-shimmer": `${shimmer}ms`, ...style } as React.CSSProperties}
      className={cn("grid", className)}
    >
      <style href="mo-skeleton-to-content" precedence="medium">{KEYFRAMES}</style>
      <div data-motion-track="" inert={loading} className={cn("[grid-area:1/1] min-w-0", FADE, loading ? "opacity-0" : "opacity-100")}>
        {children}
      </div>
      {mounted ? (
        <div
          ref={layer}
          data-state={state}
          aria-hidden="true"
          className={cn("pointer-events-none [grid-area:1/1] min-w-0 data-[state=closed]:opacity-0", FADE, later && "starting:opacity-0")}
        >
          {skeleton}
        </div>
      ) : null}
      <span role="status" className="sr-only">
        {loading ? loadingLabel : ""}
      </span>
    </div>
  )
}
