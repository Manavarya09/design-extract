"use client"

// designlang effects: Sea floor.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// An underwater scene to sit behind a footer or a closing section: shafts of
// light from the surface, weed swaying on the dunes, fish crossing at their
// own depths and bubbles rising. Everything is drawn on a canvas in the
// theme's colours, in layers that slide past each other as the pointer moves.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, rgba, seeded, useCanvas, type Rgb } from "./lib/fx"

export type SeaFloorProps = {
  /** How fast everything moves. 1 is a calm default. */
  speed?: number
  /** How many fish cross the scene. */
  fish?: number
  /** How many bubbles are rising at once. */
  bubbles?: number
  /** How much weed grows on the floor, from 0 (none) to 1. */
  weed?: number
  /** How far the weed swings. */
  sway?: number
  /** Strength of the shafts of light, from 0 (none) to 1. */
  light?: number
  /** How far the layers slide when the pointer crosses, in pixels. */
  parallax?: number
  /** Colour of the water and the weed. Any CSS colour. */
  color?: string
  /** Colour of the light, the fish and the tips of the weed. */
  accentColor?: string
  className?: string
  children?: React.ReactNode
}

const TAU = Math.PI * 2
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)].map(Math.round) as Rgb

type Blade = { x: number; height: number; width: number; phase: number; rate: number; depth: number; lean: number }
type Fish = { y: number; size: number; rate: number; lead: number; back: boolean; bright: boolean; depth: number }
type Bubble = { x: number; size: number; time: number; lead: number; drift: number }

export function SeaFloor({
  speed = 1,
  fish = 6,
  bubbles = 26,
  weed = 0.7,
  sway = 1,
  light = 0.7,
  parallax = 30,
  color = "var(--primary)",
  accentColor = "var(--ring)",
  className,
  children,
}: SeaFloorProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const scene = React.useRef<{ blades: Blade[]; fish: Fish[]; bubbles: Bubble[]; motes: number[][] }>({ blades: [], fish: [], bubbles: [], motes: [] })
  const look = React.useRef(0)

  useCanvas(
    canvas,
    {
      stillAt: 5,
      setup() {
        const random = seeded(41)
        const blades: Blade[] = []
        // Weed grows thick at both ends and thin across the middle.
        const total = Math.round(34 * clamp(weed, 0, 1))
        for (let i = 0; i < total; i++) {
          const edge = random()
          const sideways = random() < 0.5 ? edge * edge * 0.34 : 1 - edge * edge * 0.34
          const middle = i % 6 === 5
          blades.push({
            x: middle ? 0.3 + random() * 0.4 : sideways,
            height: (middle ? 0.16 : 0.3) + random() * (middle ? 0.12 : 0.34),
            width: 5 + random() * 7,
            phase: random() * TAU,
            rate: 0.6 + random() * 0.5,
            depth: random() < 0.4 ? 0.5 : 1,
            lean: (random() - 0.5) * 0.5,
          })
        }
        blades.sort((a, b) => a.depth - b.depth)
        const shoal: Fish[] = []
        for (let i = 0; i < Math.round(clamp(fish, 0, 24)); i++) {
          shoal.push({
            y: 0.2 + ((i * 0.37 + random() * 0.1) % 0.5),
            size: 0.6 + random() * 0.6,
            rate: 0.028 + random() * 0.03,
            lead: random(),
            back: i % 3 === 1,
            bright: i % 2 === 0,
            depth: 0.5 + random() * 0.5,
          })
        }
        const rising: Bubble[] = []
        for (let i = 0; i < Math.round(clamp(bubbles, 0, 120)); i++) {
          rising.push({ x: 0.02 + random() * 0.96, size: 2 + random() * 7, time: 7 + random() * 9, lead: random(), drift: (random() - 0.5) * 40 })
        }
        const motes = Array.from({ length: 46 }, () => [random(), random(), 0.5 + random(), random() * TAU])
        scene.current = { blades, fish: shoal, bubbles: rising, motes }
      },
      frame(stage, time, delta) {
        const { ctx, width, height, pointer } = stage
        const water = stage.color(color)
        const glow = stage.color(accentColor)
        const page = stage.color("var(--background)")
        const panel = stage.color("var(--card)")
        const ink = stage.color("var(--foreground)")
        const line = stage.color("var(--input)")
        const t = time * speed
        const unit = Math.min(1.5, Math.max(0.7, height / 480))
        const floor = height - Math.min(height * 0.2, 96 * unit)

        const want = pointer.inside ? (pointer.x / width - 0.5) * -2 : 0
        look.current = stage.still ? 0 : look.current + (want - look.current) * (1 - Math.exp(-delta * 3))
        const slide = (depth: number) => look.current * parallax * depth

        ctx.clearRect(0, 0, width, height)

        // Water: the colour gathers toward the floor, so words at the top stay clear.
        const deep = ctx.createLinearGradient(0, 0, 0, height)
        deep.addColorStop(0, rgba(water, 0.04))
        deep.addColorStop(0.55, rgba(water, 0.16))
        deep.addColorStop(1, rgba(water, 0.42))
        ctx.fillStyle = deep
        ctx.fillRect(0, 0, width, height)

        // Shafts of light from the surface, each breathing at its own pace.
        if (light > 0) {
          for (let i = 0; i < 5; i++) {
            const at = (0.1 + i * 0.2 + 0.03 * Math.sin(t * 0.13 + i * 2)) * width + slide(0.2)
            const wide = width * (0.05 + 0.03 * ((i * 7) % 3))
            const tilt = height * 0.42
            const strength = light * (0.1 + 0.07 * Math.sin(t * 0.5 + i * 1.7))
            const beam = ctx.createLinearGradient(0, 0, 0, height * 0.95)
            beam.addColorStop(0, rgba(i % 2 ? water : glow, strength))
            beam.addColorStop(1, rgba(glow, 0))
            ctx.fillStyle = beam
            ctx.beginPath()
            ctx.moveTo(at, 0)
            ctx.lineTo(at + wide, 0)
            ctx.lineTo(at + wide * 2.4 - tilt, height)
            ctx.lineTo(at - wide * 1.2 - tilt, height)
            ctx.closePath()
            ctx.fill()
          }
        }

        // Fine drifting specks, for depth.
        for (const [mx, my, size, lead] of scene.current.motes) {
          const x = ((mx * width + Math.sin(t * 0.2 + lead) * 18 + slide(0.4)) % width + width) % width
          const y = ((my - t * 0.006 * size) % 1 + 1) % 1 * floor
          ctx.fillStyle = rgba(ink, 0.1 + 0.16 * (0.5 + 0.5 * Math.sin(t + lead)))
          ctx.beginPath()
          ctx.arc(x, y, size * 0.9, 0, TAU)
          ctx.fill()
        }

        const dune = (base: number, rise: number, wave: number, shift: number, fill: string, edge?: string) => {
          ctx.beginPath()
          ctx.moveTo(-40, height + 2)
          for (let x = -40; x <= width + 40; x += 16) {
            const u = (x + shift) / Math.max(width, 480)
            ctx.lineTo(x, base - rise * (0.5 + 0.5 * Math.sin(u * wave + base)) - rise * 0.35 * Math.sin(u * wave * 2.7 + 1))
          }
          ctx.lineTo(width + 40, height + 2)
          ctx.closePath()
          ctx.fillStyle = fill
          ctx.fill()
          if (edge) {
            ctx.strokeStyle = edge
            ctx.lineWidth = 1
            ctx.stroke()
          }
        }

        const blade = (b: Blade, front: boolean) => {
          const base = b.x * width + slide(b.depth)
          const tall = b.height * Math.min(height, 620) * (0.8 + 0.2 * unit)
          const foot = floor + (front ? 46 : 22) * unit
          const steps = 12
          const left: [number, number][] = []
          const right: [number, number][] = []
          for (let n = 0; n <= steps; n++) {
            const k = n / steps
            const swing = Math.sin(t * b.rate - k * 2.2 + b.phase) * 20 * sway * unit * k * k + b.lean * tall * 0.3 * k * k
            const half = (b.width * unit * (front ? 1 : 0.7) * (1 - k * 0.85)) / 2 + 0.6
            const x = base + swing
            const y = foot - tall * k
            left.push([x - half, y])
            right.push([x + half, y])
          }
          ctx.beginPath()
          ctx.moveTo(left[0][0], left[0][1])
          for (const [x, y] of left) ctx.lineTo(x, y)
          for (let n = steps; n >= 0; n--) ctx.lineTo(right[n][0], right[n][1])
          ctx.closePath()
          const body = ctx.createLinearGradient(0, foot, 0, foot - tall)
          const dim = front ? 1 : 0.55
          body.addColorStop(0, rgba(mix(water, page, 0.45), 0.95 * dim))
          body.addColorStop(0.7, rgba(water, 0.9 * dim))
          body.addColorStop(1, rgba(glow, 0.95 * dim))
          ctx.fillStyle = body
          ctx.fill()
        }
        // Weed is drawn before the dune it grows from, so the dune hides its foot.
        for (const b of scene.current.blades) if (b.depth < 1) blade(b, false)
        dune(floor + 6 * unit, 26 * unit, 5.2, slide(0.5), rgba(mix(panel, water, 0.35), 0.9))

        // Fish: a body, a tail that beats, a fin and an eye.
        for (const f of scene.current.fish) {
          const span = width + 240
          const go = ((t * f.rate + f.lead) % 1) * span - 120
          const x = (f.back ? width - go : go) + slide(f.depth)
          const y = f.y * floor + Math.sin(t * 0.9 + f.lead * 9) * 9
          const s = 17 * f.size * unit * (0.7 + 0.3 * f.depth)
          const tint = f.bright ? glow : mix(water, ink, 0.35)
          const beat = Math.sin(t * 7 * (0.8 + f.rate * 8) + f.lead * 20)
          ctx.save()
          ctx.translate(x, y)
          ctx.scale(f.back ? -1 : 1, 1)
          ctx.rotate(beat * 0.05)
          const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.6)
          halo.addColorStop(0, rgba(tint, 0.22 * f.depth))
          halo.addColorStop(1, rgba(tint, 0))
          ctx.fillStyle = halo
          ctx.beginPath()
          ctx.arc(0, 0, s * 2.6, 0, TAU)
          ctx.fill()
          ctx.fillStyle = rgba(tint, 0.55 + 0.45 * f.depth)
          ctx.beginPath()
          ctx.moveTo(s, 0)
          ctx.quadraticCurveTo(s * 0.3, -s * 0.62, -s * 0.7, -s * 0.08)
          ctx.lineTo(-s * 1.35, -s * (0.5 + beat * 0.16))
          ctx.quadraticCurveTo(-s * 1.08, 0, -s * 1.35, s * (0.5 - beat * 0.16))
          ctx.lineTo(-s * 0.7, s * 0.08)
          ctx.quadraticCurveTo(s * 0.3, s * 0.62, s, 0)
          ctx.fill()
          ctx.beginPath()
          ctx.moveTo(s * 0.1, -s * 0.36)
          ctx.quadraticCurveTo(-s * 0.2, -s * 0.85, -s * 0.5, -s * 0.2)
          ctx.fill()
          ctx.fillStyle = rgba(page, 0.9)
          ctx.beginPath()
          ctx.arc(s * 0.55, -s * 0.08, s * 0.09, 0, TAU)
          ctx.fill()
          ctx.restore()
        }

        for (const b of scene.current.blades) if (b.depth === 1) blade(b, true)
        dune(floor + 30 * unit, 22 * unit, 7.4, slide(1), rgba(mix(panel, water, 0.16), 1), rgba(mix(line, glow, 0.25), 0.9))

        // Bubbles: a ring, a glint, a slow wobble on the way up.
        {
          for (const b of scene.current.bubbles) {
            const life = (t / b.time + b.lead) % 1
            const y = height + 20 - life * (height + 60)
            const x = b.x * width + Math.sin(life * 9 + b.lead * 30) * 8 + b.drift * life + slide(0.8)
            const r = b.size * unit * (0.6 + life * 0.5)
            const show = Math.min(1, life * 8) * clamp((1 - life) * 3)
            ctx.strokeStyle = rgba(ink, 0.5 * show)
            ctx.lineWidth = 1
            ctx.fillStyle = rgba(glow, 0.07 * show)
            ctx.beginPath()
            ctx.arc(x, y, r, 0, TAU)
            ctx.fill()
            ctx.stroke()
            ctx.strokeStyle = rgba(ink, 0.85 * show)
            ctx.beginPath()
            ctx.arc(x, y, r * 0.62, Math.PI * 1.1, Math.PI * 1.5)
            ctx.stroke()
          }
        }
      },
    },
    [speed, fish, bubbles, weed, sway, light, parallax, color, accentColor]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
