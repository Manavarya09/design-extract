// A stand-in for react-native-svg in the browser previews: each element is
// the browser's own. Never installed; see react-native.tsx beside it.

import * as React from "react"

const el = (tag: string) =>
  function SvgPart({ accessibilityLabel, accessibilityElementsHidden, importantForAccessibility, accessibilityRole, ...rest }: Record<string, any>) {
    const hidden = accessibilityElementsHidden || importantForAccessibility === "no" || importantForAccessibility === "no-hide-descendants"
    return React.createElement(tag, { ...rest, ...(accessibilityLabel ? { "aria-label": accessibilityLabel, role: "img" } : {}), ...(hidden ? { "aria-hidden": true } : {}) })
  }

export const Svg = el("svg")
export const Path = el("path")
export const Circle = el("circle")
export const Rect = el("rect")
export const Line = el("line")
export const Ellipse = el("ellipse")
export const Polyline = el("polyline")
export const Polygon = el("polygon")
export const G = el("g")
export const Defs = el("defs")
export const LinearGradient = el("linearGradient")
export const Stop = el("stop")
export default Svg
