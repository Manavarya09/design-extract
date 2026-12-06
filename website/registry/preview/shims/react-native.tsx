// A stand-in for the parts of React Native the mobile screens use, so their
// previews can run in a browser. This file is never installed: in an app the
// screens import the real "react-native". It keeps React Native's layout
// rules (every View is a column flex box, text is 14px and does not inherit
// colour from a View), so a screen that looks right here is laid out the same
// way on a phone. The base rules are in scripts/library-shared.mjs.

import * as React from "react"

type Any = Record<string, any>

const ROLES: Record<string, string | undefined> = {
  header: "heading", image: "img", none: "presentation", text: undefined, adjustable: "slider", imagebutton: "button", summary: "region",
}

const flat = (style: any): React.CSSProperties | undefined =>
  Array.isArray(style) ? Object.assign({}, ...style.map(flat).filter(Boolean)) : style || undefined

// The accessibility props, as the browser's.
function a11y(p: Any): Any {
  const out: Any = {}
  const role = p.role ?? p.accessibilityRole
  if (role) out.role = role in ROLES ? ROLES[role] : role
  if (out.role === "heading") out["aria-level"] = p["aria-level"] ?? 2
  if (p.accessibilityLabel ?? p["aria-label"]) out["aria-label"] = p.accessibilityLabel ?? p["aria-label"]
  if (p.accessibilityHint) out["aria-description"] = p.accessibilityHint
  if (p.accessibilityLiveRegion && p.accessibilityLiveRegion !== "none") out["aria-live"] = p.accessibilityLiveRegion
  if (p.accessibilityElementsHidden || p.importantForAccessibility === "no-hide-descendants" || p["aria-hidden"]) out["aria-hidden"] = true
  const s = p.accessibilityState || {}
  if (s.selected !== undefined) out[out.role === "tab" ? "aria-selected" : "aria-current"] = s.selected
  if (s.checked !== undefined) out["aria-checked"] = s.checked
  if (s.expanded !== undefined) out["aria-expanded"] = s.expanded
  if (s.busy !== undefined) out["aria-busy"] = s.busy
  if (s.disabled) out["aria-disabled"] = true
  const v = p.accessibilityValue
  if (v) {
    if (v.now !== undefined) out["aria-valuenow"] = v.now
    if (v.min !== undefined) out["aria-valuemin"] = v.min
    if (v.max !== undefined) out["aria-valuemax"] = v.max
    if (v.text !== undefined) out["aria-valuetext"] = v.text
  }
  if (p.testID) out["data-testid"] = p.testID
  if (p.nativeID ?? p.id) out.id = p.nativeID ?? p.id
  return out
}

const join = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(" ")

export function View(p: Any) {
  return <div {...a11y(p)} className={join("rn-view", p.className)} style={flat(p.style)}>{p.children}</div>
}
export const SafeAreaView = View

const InText = React.createContext(false)

export function Text(p: Any) {
  const inside = React.useContext(InText)
  const clamp: React.CSSProperties = p.numberOfLines
    ? p.numberOfLines === 1
      ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
      : { display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: p.numberOfLines, overflow: "hidden" }
    : {}
  const Tag = inside ? "span" : "div"
  return (
    <Tag {...a11y(p)} className={join("rn-text", p.className)} style={{ ...clamp, ...flat(p.style) }} onClick={p.onPress}>
      <InText.Provider value={true}>{p.children}</InText.Provider>
    </Tag>
  )
}

// source={{ uri }} only. The picture covers its box unless resizeMode says otherwise.
export function Image(p: Any) {
  const label = p.accessibilityLabel ?? p.alt
  return (
    <img
      {...a11y(p)}
      src={p.source?.uri ?? p.src}
      alt={label ?? ""}
      aria-label={undefined}
      className={join("rn-image", p.className)}
      style={{ objectFit: p.resizeMode === "contain" ? "contain" : "cover", ...flat(p.style) }}
      draggable={false}
    />
  )
}

export function Pressable(p: Any) {
  const [pressed, setPressed] = React.useState(false)
  const disabled = Boolean(p.disabled || p.accessibilityState?.disabled)
  const children = typeof p.children === "function" ? p.children({ pressed }) : p.children
  const style = typeof p.style === "function" ? p.style({ pressed }) : p.style
  const extra = a11y(p)
  return (
    <button
      type="button"
      {...extra}
      role={extra.role === "button" ? undefined : extra.role}
      disabled={disabled}
      className={join("rn-view rn-press", p.className)}
      style={flat(style)}
      onClick={p.onPress}
      onPointerDown={() => { setPressed(true); p.onPressIn?.() }}
      onPointerUp={() => { setPressed(false); p.onPressOut?.() }}
      onPointerLeave={() => setPressed(false)}
    >
      {children}
    </button>
  )
}
export const TouchableOpacity = Pressable

export function ScrollView(p: Any) {
  return (
    <div {...a11y(p)} className={join("rn-view rn-scroll", p.horizontal ? "rn-scroll-x" : "rn-scroll-y", p.className)} style={flat(p.style)}>
      <div className={join("rn-view", p.horizontal && "rn-row", p.contentContainerClassName)} style={flat(p.contentContainerStyle)}>{p.children}</div>
    </div>
  )
}

export function FlatList(p: Any) {
  const { data = [], renderItem, keyExtractor, ItemSeparatorComponent: Sep, ListHeaderComponent: Head, ListFooterComponent: Foot, ListEmptyComponent: Empty } = p
  const part = (C: any) => (C ? (React.isValidElement(C) ? C : <C />) : null)
  return (
    <ScrollView {...p}>
      {part(Head)}
      {data.length === 0 ? part(Empty) : null}
      {data.map((item: any, index: number) => (
        <React.Fragment key={keyExtractor ? keyExtractor(item, index) : item.key ?? item.id ?? index}>
          {index > 0 && Sep ? <Sep /> : null}
          {renderItem({ item, index })}
        </React.Fragment>
      ))}
      {part(Foot)}
    </ScrollView>
  )
}

const MODES: Record<string, string> = { "email-address": "email", "number-pad": "numeric", numeric: "numeric", "decimal-pad": "decimal", "phone-pad": "tel", url: "url" }

export const TextInput = React.forwardRef<any, Any>(function TextInput(p, ref) {
  const shared: Any = {
    ...a11y(p),
    ref,
    className: join("rn-input", p.className),
    style: flat(p.style),
    value: p.value,
    defaultValue: p.defaultValue,
    placeholder: p.placeholder,
    readOnly: p.editable === false,
    maxLength: p.maxLength,
    autoComplete: p.autoComplete === "off" ? "off" : p.autoComplete,
    autoCapitalize: p.autoCapitalize,
    inputMode: MODES[p.keyboardType] as any,
    enterKeyHint: p.returnKeyType === "go" || p.returnKeyType === "search" || p.returnKeyType === "send" || p.returnKeyType === "next" || p.returnKeyType === "done" ? p.returnKeyType : undefined,
    onChange: (e: any) => { p.onChangeText?.(e.target.value) },
    onFocus: p.onFocus,
    onBlur: p.onBlur,
    onKeyDown: (e: any) => {
      if (e.key === "Enter" && !p.multiline) p.onSubmitEditing?.()
      p.onKeyPress?.({ nativeEvent: { key: e.key } })
    },
  }
  return p.multiline ? <textarea rows={p.numberOfLines || 3} {...shared} /> : <input type={p.secureTextEntry ? "password" : "text"} {...shared} />
})

export const StyleSheet = { create: <T,>(styles: T) => styles, hairlineWidth: 1, flatten: flat }
export const Platform = { OS: "ios", select: (o: Any) => o.ios ?? o.native ?? o.default }
export const useWindowDimensions = () => ({ width: 390, height: 844, scale: 3, fontScale: 1 })
export const Keyboard = { dismiss() {} }
