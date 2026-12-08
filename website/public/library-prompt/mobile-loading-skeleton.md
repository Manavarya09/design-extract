Build a React Native mobile app screen called `LoadingSkeleton`: "Loading skeleton".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-loading-skeleton.json
```

It writes `components/mobile/loading-skeleton.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A feed in its loading state, built from muted blocks: a header, a row of stories and two cards. A loaded prop fills the same boxes with the real content, each card with a photograph or a drawing when it has none, so nothing moves when it arrives. Nothing is animated.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `LoadingSkeleton`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `secondary`, `secondary-foreground`, `muted-foreground`, `accent`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LoadingSkeletonStory = { id: string; name: string; initials: string; /** Not opened yet: drawn with a coloured edge. */ fresh?: boolean }

export type LoadingSkeletonPost = {
  id: string
  author: string
  initials: string
  time: string
  title: string
  /** Two lines at most are shown. */
  body: string
  likes: number
  comments: number
  /** The address of the card's photograph. Left out, the card shows its drawing. */
  image?: string
  /** What the photograph shows, for screen readers. Left out, the photograph is treated as decoration. */
  imageLabel?: string
  /** Which drawn picture the card carries when it has no photograph. */
  art?: "hills" | "city"
}

export type LoadingSkeletonProps = {
  /** False shows muted blocks in the places the feed will fill. */
  loaded?: boolean
  /** Read out by screen readers while the blocks are shown. */
  loadingLabel?: string
  dateLine?: string
  title?: string
  /** The reader's initials, for the round picture in the header. */
  initials?: string
  stories?: LoadingSkeletonStory[]
  posts?: LoadingSkeletonPost[]
  onBell?: () => void
  onStoryPress?: (id: string) => void
  onPostPress?: (id: string) => void
  /** Called with the post and whether it is now liked. */
  onLike?: (id: string, liked: boolean) => void
}
```

Defaults, when a prop is left out:

- `LoadingSkeleton`: `loaded = false`, `loadingLabel = "Loading the feed"`, `dateLine = "Sunday 6 December"`, `title = "Today"`, `initials = "MA"`, `stories = STORIES`, `posts = POSTS`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LoadingSkeleton loaded={loaded} posts={POSTS} />
```

## Screen readers and touch

While loading, the screen is marked busy and says that the feed is loading; the blocks themselves carry no words. Once loaded, the title and card titles are headings, each photograph has a description, each story, like, comment and share control has a name, and a like reports whether it is on.

## Done when

- The file exports `LoadingSkeleton` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
