Build a React Native mobile app screen called `SocialFeed`: "Social feed".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-social-feed.json
```

It writes `components/mobile/social-feed.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A home feed: a row of stories as rings around initials, bold for new and thin once seen, with your own first and a plus; then posts with an author row, a photograph, a drawn weekly chart or a quote card set large, a row of like, comment, share and save with their counts, the caption and the top comment; and a tab bar with a raised button for a new post.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the drawn chart.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `SocialFeed`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FeedStory = {
  id: string
  name: string
  /** Shown in the round mark. Made from the name when left out. */
  initials?: string
  seen?: boolean
}

export type FeedComment = { name: string; text: string }

export type FeedPost = {
  id: string
  author: string
  initials?: string
  /** Under the name, such as a place or a job. */
  byline?: string
  time: string
  media: FeedMedia
  caption?: string
  likes: number
  comments: number
  /** The comment shown under the post. */
  topComment?: FeedComment
}

export type FeedTab = { id: string; label: string; icon: IconName }

export type SocialFeedProps = {
  title?: string
  stories?: FeedStory[]
  /** Your own story, first in the row with a plus. */
  you?: { name: string; initials?: string }
  posts?: FeedPost[]
  /** Ids of the posts you like. */
  liked?: string[]
  /** Ids of the posts you saved. */
  saved?: string[]
  onLike?: (id: string) => void
  onSave?: (id: string) => void
  onComment?: (id: string) => void
  onShare?: (id: string) => void
  onMore?: (id: string) => void
  onOpenStory?: (id: string) => void
  onAddStory?: () => void
  /** A dot on the bell when there is something new. */
  unread?: boolean
  onNotifications?: () => void
  onMessages?: () => void
  tabs?: FeedTab[]
  activeTab?: string
  onTabPress?: (id: string) => void
  onCreate?: () => void
}
```

Defaults, when a prop is left out:

- `SocialFeed`: `title = "Commons"`, `stories = STORIES`, `you = { name: "Mira Castellan" }`, `posts = POSTS`, `liked = []`, `saved = []`, `unread = true`, `tabs = TABS`, `activeTab = "home"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SocialFeed stories={stories} posts={POSTS} liked={liked} saved={saved} onLike={…} onSave={…} onOpenStory={…} unread={unread} onNotifications={…} activeTab={tab} onTabPress={setTab} />
```

## Screen readers and touch

The title is a heading. Each story says whose it is and whether it is new or seen. Like and save report whether they are on and say what pressing will do; the like and comment buttons read their counts. The chart is read as its figure and change, and the photograph is described. The bell says when there is something new. The tab bar is a tab list that reports the open tab, and the new-post button is labelled. Every control is at least 44 points.

## Done when

- The file exports `SocialFeed` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
