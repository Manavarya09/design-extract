# Mobile app screens

React Native screens styled with NativeWind class names. Each screen is three files:

- `registry/mobile/<id>.tsx`: the screen, one exported component, props for all content.
- `registry/mobile/demos/<id>.tsx`: a default-exported demo that fills it with made-up content and keeps its state.
- `registry/mobile/meta/<id>.json`: `name`, `component`, `group`, `summary`, `access`.

The previews on the site run in a browser. The build points `react-native`, `react-native-svg` and `nativewind` at small stand-ins (`registry/preview/shims`) that keep React Native's layout rules, and shows the demo inside a phone frame (390 by 844; the screen gets about 372 by 750 under the status bar). The frame is not part of a screen.

Check a screen with `node scripts/check-mobile.mjs <id>` and look at the screenshots it names.

## Rules that keep a screen runnable on a phone

1. Import only from `react`, `react-native`, `react-native-svg`, `nativewind` and `./lib/icons`. From `react-native` use `View`, `Text`, `Pressable`, `ScrollView`, `FlatList`, `TextInput`, `Image` (the stand-in has nothing else: no `Modal`, `Animated`, `Switch`).
2. No browser elements (`<div>`), no `window` or `document`.
3. All text is inside `<Text>`, never straight inside a `View` or `Pressable`. Every `<Text>` sets its own size and colour classes: text does not inherit colour from a View.
4. A `View` is a column. Use `flex-row` for a row. No `grid`; build grids from rows with `flex-1` children or `flex-wrap` with fixed widths.
5. The screen's root is `<View className="flex-1 bg-background">`. Content taller than the screen goes in a `ScrollView` (`className="flex-1"`, padding in `contentContainerClassName`). Bars that stay put (header, tab bar, a bottom button) sit outside it.
6. Colours are theme tokens only: `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`. No hex, no Tailwind palette colours, no opacity suffix on a token (`bg-primary/10` is out; use `bg-muted`, `bg-secondary`, `bg-accent`, or `opacity-*` on a View with no text in it).
7. Colour pairs that stay readable in every theme: `text-foreground` and `text-muted-foreground` on `bg-background`, `bg-card` or `bg-muted`; `text-primary-foreground` on `bg-primary`; `text-secondary-foreground` on `bg-secondary`; `text-accent-foreground` on `bg-accent`. Do not use `text-primary` for words, and do not put `text-muted-foreground` on `bg-primary`. A text link is `text-foreground underline`. An icon may be `text-primary`.
8. A field's edge is `border border-input` on the View around the `TextInput`. Other edges are `border-border`.
9. Corners: `rounded-lg`, `rounded-2xl`, `rounded-3xl`, `rounded-full` or `rounded-[14px]`. Not `rounded-sm`, `rounded-md` or `rounded-xl` (they are computed from the theme and do not resolve on a phone).
10. No `hover:`, `focus:`, breakpoints, `dark:`, `group`, `first:`/`last:`, transitions, animations, gradients, blur, `ring`, `truncate` or `line-clamp`. Pressed feedback is `active:opacity-70` or `active:bg-muted` on the `Pressable`. One line of text is `numberOfLines={1}`. `disabled:opacity-60` is fine.
11. Everything pressable is a `Pressable` at least 44 by 44 (`min-h-11 min-w-11`), with `accessibilityRole` and, when it has no words, an `accessibilityLabel`. Selected, checked, expanded, busy and disabled go in `accessibilityState`. Headings have `accessibilityRole="header"`. Never put a `Pressable` inside a `Pressable`.
12. Icons come from `./lib/icons` (`<Icon name="bell" className="size-6 text-foreground" />`; read the file for the names). Drawings (maps, charts, illustrations) are Views with token colours, or `Svg`, `Path`, `Circle`, `Rect` from `./lib/icons` with classes such as `fill-primary stroke-border`.
13. A photograph is content, so the screen takes its address as a prop (`image?: string`, or a field on a list item) and shows it with `<Image source={{ uri }} accessibilityLabel="..." className="h-48 w-full rounded-2xl" />`; an Image always has a size from its classes. With no address the screen shows a drawn stand-in, so it still works empty. The screen file never names a file or a web address. The demo passes photographs from `../../preview/photos`: `photo("latte")` (or `photo("latte", true)` for the small copy, under about 300 points wide) and `photoAlt("latte")`; the names are in `lib/library/photos.js`. Do not put words straight on a photograph: put them on a panel with a token background (`bg-background`, `bg-card`) laid over or under it. People stay as initials; no photographs of faces.
14. Made-up names, companies and numbers only. Plain English, no hype, no emoji.
