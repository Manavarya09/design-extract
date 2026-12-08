Build a React Native mobile app screen called `Profile`: "Profile".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-profile.json
```

It writes `components/mobile/profile.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A profile page: an accent cover with share and settings buttons, a large initials avatar that overlaps it, the name set large with the handle and bio, three figures in columns, Posts and Saved tabs with an underline, a mosaic of pictures that opens with one large tile beside two small ones, and a bottom bar with a raised new-post button.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons and drawn tiles in ./lib/icons. A tile shows a photograph when it is given one, and a drawing when not.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `Profile`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `muted`, `muted-foreground`, `accent`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ProfileArt = "sun" | "hills" | "arch" | "bands" | "dots" | "waves" | "rings" | "steps"

export type ProfileTile = {
  id: string
  /** The address of the post's photograph. Left out, the tile shows its drawing. */
  image?: string
  /** The drawing shown when there is no photograph. */
  art?: ProfileArt
  /** What the tile shows, for screen readers. */
  label: string
}

export type ProfileStat = { label: string; value: string }

export type ProfileNavItem = { id: string; label: string; icon: IconName }

export type ProfileProps = {
  name?: string
  handle?: string
  bio?: string
  /** Three read best: they share one row. */
  stats?: ProfileStat[]
  posts?: ProfileTile[]
  saved?: ProfileTile[]
  /** The bottom bar's items, and which one is current. */
  navItems?: ProfileNavItem[]
  activeNav?: string
  onNavigate?: (id: string) => void
  onEdit?: () => void
  onShare?: () => void
  onSettings?: () => void
  onOpenTile?: (tile: ProfileTile) => void
}
```

Defaults, when a prop is left out:

- `Profile`: `name = "Noor Hale"`, `handle = "@noor.hale"`, `bio = "Walks, small buildings and the sea. Posting one picture a day from Port Avery."`, `posts = POSTS`, `saved = SAVED`, `navItems = NAV`, `activeNav = "profile"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Profile posts={POSTS} saved={SAVED} activeNav={nav} onNavigate={setNav} />
```

## Screen readers and touch

The name is a heading, each stat is read as one phrase, and the icon buttons have spoken names. The Posts and Saved switch and the bottom bar are tabs that report which one is selected. Every tile is a button that reads out a description of its photograph, and every control is at least 44 points on a side.

## Done when

- The file exports `Profile` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
