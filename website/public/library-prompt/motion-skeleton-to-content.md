Build a React interface motion called `SkeletonToContent`: "Skeleton to content".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-skeleton-to-content.json
```

It writes `components/motion/skeleton-to-content.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Real content replaces its placeholder with a short crossfade and no jump: both sit in one grid cell. While it waits, one slow sheen crosses all the placeholder's blocks in step.

## How it works

A placeholder that gives way to the real content with a short crossfade and no jump. The placeholder and the content sit in the same grid cell, so the box is one size before, during and after; draw the placeholder with Bone blocks the size of what they stand for. While it waits the placeholder carries one slow sheen: every Bone shows its own part of a single band that crosses the whole placeholder, so the blocks are in step. Each Bone is told where it sits (measured once, and again on resize) and the band is moved with a transform. With reduced motion the blocks are still and the swap is a plain fade of 150ms or less.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Bone`, `SkeletonToContent`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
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
```

Defaults, when a prop is left out:

- `SkeletonToContent`: `loadingLabel = "Loading"`, `duration = 200`, `easing = "ease-out"`, `shimmer = 1800`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Crossfade, ms): a number from 0 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".
- `shimmer` (Sheen, ms): a number from 600 to 4000 in steps of 100. Default 1800.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Crossfade**: 200ms with `ease-out`. Starts from: placeholder opacity 1, content opacity 0, same box. Why: Common practice: a 200ms crossfade between layers of identical size, Material 3's short4 duration, so the page does not blink and nothing shifts.
- **Sheen, one pass**: 1800ms with `linear`. Why: Common practice: a 1.5 to 2 second linear sweep, all blocks in step. Slow enough to say waiting without asking to be watched.

The same timing, written as CSS, for reference:

```css
/* Placeholder and content share one cell, so the box never changes size. */
.swap { display: grid; }
.swap > * { grid-area: 1 / 1; transition: opacity 200ms ease-out; }
.swap[aria-busy="true"] > .content,
.swap[aria-busy="false"] > .skeleton { opacity: 0; }

/* background-attachment: fixed puts every block's sheen on one band. */
.bone {
  background: linear-gradient(100deg, transparent 35%, var(--sheen) 50%, transparent 65%) var(--bone);
  background-size: 200vw 100%;
  background-attachment: fixed;
  animation: sheen 1800ms linear infinite;
}
@keyframes sheen {
  from { background-position: 100vw 0; }
  to { background-position: -100vw 0; }
}
@media (prefers-reduced-motion: reduce) {
  .bone { animation: none; }
  .swap > * { transition-duration: min(200ms, 150ms); }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The placeholder's blocks are still, with no sheen, and the swap is a plain fade of 150ms or less.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Bone className="size-9 shrink-0 rounded-full" />
<Bone className={…} />
<Bone className="my-1 h-3 w-10" />
<SkeletonToContent {...feel} loading={loading} loadingLabel="Loading this morning's visits" skeleton={ <div className="divide-y divide-border"> {visits.map((v, i) => ( <div key={v.id} className={ROW}> <Bone className=…>
```

## Keyboard and screen readers

The region is marked aria-busy while it loads and a status line tells screen readers it is loading. The placeholder is hidden from them, and the content cannot be reached or focused until it has arrived.

## Done when

- The file exports `Bone`, `SkeletonToContent` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
