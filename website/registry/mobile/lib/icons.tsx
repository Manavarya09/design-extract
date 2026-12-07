// designlang mobile: the icons the screens share, and Svg parts that accept
// class names. Drawn for this library on a 24 by 24 grid.
//
// Needs react-native-svg and nativewind.

import * as React from "react"
import { cssInterop } from "nativewind"
import RNSvg, { Circle as RNCircle, Path as RNPath, Rect as RNRect } from "react-native-svg"

// With these, `className="size-6 text-primary"` sizes and colours an Svg, and
// `className="stroke-primary fill-card"` paints one part of it.
export const Svg = cssInterop(RNSvg, { className: { target: "style", nativeStyleToProp: { width: true, height: true, color: true } } })
// The parts take no style prop in react-native-svg: their classes only set stroke and fill.
const part = { className: { target: false, nativeStyleToProp: { stroke: true, fill: true } } } as const
export const Path = cssInterop(RNPath, part)
export const Circle = cssInterop(RNCircle, part)
export const Rect = cssInterop(RNRect, part)

const PATHS = {
  home: ["M4 11l8-7 8 7", "M6 10v9h12v-9", "M10 19v-5h4v5"],
  search: ["M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z", "M16 16l4.5 4.5"],
  bell: ["M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z", "M10 20.5a2.2 2.2 0 0 0 4 0"],
  user: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4.5 20a7.5 7.5 0 0 1 15 0"],
  users: ["M9 12a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z", "M2.5 19.5a6.5 6.5 0 0 1 13 0", "M16 5.3a3.5 3.5 0 0 1 0 6.4", "M18 15a6 6 0 0 1 3.5 4.5"],
  settings: ["M4 7h9", "M17 7h3", "M4 17h3", "M11 17h9", "M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"],
  plus: ["M12 5v14", "M5 12h14"],
  minus: ["M5 12h14"],
  check: ["M5 12.5l4.5 4.5L19 7.5"],
  x: ["M6 6l12 12", "M18 6L6 18"],
  "chevron-left": ["M14.5 5.5L8 12l6.5 6.5"],
  "chevron-right": ["M9.5 5.5L16 12l-6.5 6.5"],
  "chevron-down": ["M5.5 9.5L12 16l6.5-6.5"],
  "chevron-up": ["M5.5 14.5L12 8l6.5 6.5"],
  "arrow-left": ["M19 12H5", "M11 6l-6 6 6 6"],
  "arrow-right": ["M5 12h14", "M13 6l6 6-6 6"],
  "arrow-up-right": ["M7 17L17 7", "M9 7h8v8"],
  "arrow-down-left": ["M17 7L7 17", "M15 17H7V9"],
  heart: ["M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"],
  star: ["M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.05 5.9L12 16.9l-5.25 2.8 1.05-5.9-4.3-4.1 5.9-.8z"],
  bookmark: ["M6.5 4h11v16.5L12 16.5 6.5 20.5z"],
  bag: ["M5 8h14l-1 12H6z", "M9 8V7a3 3 0 0 1 6 0v1"],
  card: ["M3 6.5h18v11H3z", "M3 10.5h18", "M6.5 14.5h4"],
  wallet: ["M4 7.5V18a1.5 1.5 0 0 0 1.5 1.5H20v-10H5.5A1.5 1.5 0 0 1 4 8V7a2 2 0 0 1 2-2h11v4.5", "M16 14.5h.5"],
  lock: ["M6 10.5h12V20H6z", "M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"],
  mail: ["M3.5 6h17v12h-17z", "M3.5 7l8.5 6.5L20.5 7"],
  eye: ["M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z", "M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"],
  "eye-off": ["M4 4l16 16", "M9.5 5.9A8.6 8.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7", "M6.3 7.8A16.5 16.5 0 0 0 2.5 12S6 18.5 12 18.5a8.7 8.7 0 0 0 3.6-.8"],
  send: ["M20.5 3.5L10 14", "M20.5 3.5L14 20.5 10 14 3.5 10z"],
  mic: ["M12 14.5a3 3 0 0 0 3-3V6.5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3z", "M6 11.5a6 6 0 0 0 12 0", "M12 17.5v3"],
  camera: ["M3.5 8h3.5l1.5-2.5h7L17 8h3.5v11h-17z", "M12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z"],
  image: ["M3.5 5h17v14h-17z", "M3.5 16l5-5 4.5 4.5 2.5-2.5 5 5", "M15.5 9.5h.01"],
  pin: ["M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z", "M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"],
  calendar: ["M4 6h16v14H4z", "M4 10.5h16", "M8.5 3.5v4", "M15.5 3.5v4"],
  clock: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", "M12 7.5V12l3 2"],
  filter: ["M4 6h16", "M7 12h10", "M10 18h4"],
  more: ["M5.5 12h.01", "M12 12h.01", "M18.5 12h.01"],
  menu: ["M4 7h16", "M4 12h16", "M4 17h16"],
  play: ["M7.5 4.5v15l12-7.5z"],
  pause: ["M8 5v14", "M16 5v14"],
  share: ["M12 15V3.5", "M8 7l4-3.5L16 7", "M5.5 12v8h13v-8"],
  trash: ["M4.5 7h15", "M9.5 7V4.5h5V7", "M6.5 7l1 13h9l1-13"],
  edit: ["M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z", "M13.5 7l3.5 3.5"],
  phone: ["M5 4h4l1.5 4.5-2.5 1.5a11 11 0 0 0 6 6l1.5-2.5L20 15v4a1.5 1.5 0 0 1-1.5 1.5C10.5 20.5 3.5 13.5 3.5 5.5A1.5 1.5 0 0 1 5 4z"],
  chat: ["M4 5h16v11.5H10.5L6 20v-3.5H4z"],
  "wifi-off": ["M4 4l16 16", "M2.5 9.5a14 14 0 0 1 4.5-2.9", "M10.5 5.6a14 14 0 0 1 11 3.9", "M6 13a9 9 0 0 1 3.5-2", "M14.5 11a9 9 0 0 1 3.5 2", "M9.5 16.5a4 4 0 0 1 5 0", "M12 19.5h.01"],
  download: ["M12 4v11", "M7.5 11l4.5 4.5L16.5 11", "M5 19.5h14"],
  flame: ["M12 21a6 6 0 0 0 6-6c0-4-3-5.5-3.5-9.5C11 7 10.5 10 10.5 11.5 9.5 11 9 10 9 9c-1.5 1.5-3 3.5-3 6a6 6 0 0 0 6 6z"],
  bolt: ["M13 3L5 13.5h6L10 21l8.5-11h-6z"],
  shield: ["M12 3.5l7 2.5v5.5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z", "M9 12l2.3 2.3L15.5 10"],
  globe: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", "M3.5 12h17", "M12 3.5c2.5 2.5 3.5 5.5 3.5 8.5s-1 6-3.5 8.5c-2.5-2.5-3.5-5.5-3.5-8.5s1-6 3.5-8.5z"],
  moon: ["M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z"],
  help: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", "M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7", "M12 16.5h.01"],
  logout: ["M10 4.5H5v15h5", "M14.5 8l4 4-4 4", "M18.5 12H9.5"],
  scan: ["M4 8.5V5h3.5", "M16.5 5H20v3.5", "M20 15.5V19h-3.5", "M7.5 19H4v-3.5", "M4 12h16"],
  truck: ["M2.5 6.5h11v9.5h-11z", "M13.5 10h4l3 3v3h-7", "M7 18.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z", "M17 18.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z"],
  chart: ["M4 20V4", "M4 20h16", "M8 16v-4", "M12 16V8", "M16 16v-6"],
  tag: ["M3.5 12.5V4.5h8l9 9-8 8z", "M8 8.5h.01"],
  gift: ["M4 10h16v10H4z", "M3 6.5h18V10H3z", "M12 6.5V20", "M12 6.5C10.5 3 7 3.5 7.5 5.5S12 6.5 12 6.5zm0 0c1.5-3.5 5-3 4.5-1S12 6.5 12 6.5z"],
  compass: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", "M15.5 8.5l-2 5-5 2 2-5z"],
  music: ["M9 18V5.5l10-2V16", "M6.5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z", "M16.5 18.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"],
  "skip-forward": ["M5.5 5v14l10-7z", "M18.5 5v14"],
  "skip-back": ["M18.5 5v14l-10-7z", "M5.5 5v14"],
  repeat: ["M4 11V9.5a3 3 0 0 1 3-3h12", "M16 3.5l3 3-3 3", "M20 13v1.5a3 3 0 0 1-3 3H5", "M8 20.5l-3-3 3-3"],
  copy: ["M8.5 8.5h11v11h-11z", "M5.5 15.5h-1v-11h11v1"],
  info: ["M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17z", "M12 11v5.5", "M12 7.5h.01"],
  alert: ["M12 4l9 16H3z", "M12 10v4.5", "M12 17.5h.01"],
  faceid: ["M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8", "M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8", "M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16", "M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16", "M9 9.5v1.5", "M15 9.5v1.5", "M12 9.5v3.5h-1", "M9 15.5a4.5 4.5 0 0 0 6 0"],
} as const

export type IconName = keyof typeof PATHS

export type IconProps = {
  name: IconName
  /** Size and colour, as classes: "size-6 text-foreground". */
  className?: string
  /** Fill the shape with the same colour (a full heart, a full star). */
  filled?: boolean
  strokeWidth?: number
}

// Decoration by default: screen readers skip it. Name the control it sits in.
export function Icon({ name, className = "size-6 text-foreground", filled = false, strokeWidth = 1.75 }: IconProps) {
  return (
    <Svg viewBox="0 0 24 24" fill="none" className={className} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {PATHS[name].map((d) => (
        <Path key={d} d={d} stroke="currentColor" fill={filled ? "currentColor" : "none"} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  )
}
