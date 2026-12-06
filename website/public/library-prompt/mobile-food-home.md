Build a React Native mobile app screen called `FoodHome`: "Food home".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A food delivery home screen: the delivery address and bag, a search field, category chips, a sideways row of offer cards, each with a photograph beside its words, a list of restaurants with a photograph, rating, time and fee (drawn food stands in where no photograph is given), and a tab bar.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons and the food drawn where there is no photograph.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FoodArtKind = "pizza" | "bowl" | "burger" | "sushi"

export type FoodCategory = { id: string; label: string }

export type FoodOffer = {
  id: string
  /** A short line above the title, such as "This week". */
  kicker: string
  title: string
  /** What pressing the card does, as words: "Order now". */
  action: string
  /** The address of a photograph for the card. With none, the drawing is shown. */
  image?: string
  /** The drawing shown when there is no photograph. A bowl when left out. */
  art?: FoodArtKind
  /** Which pair of theme colours the card wears. */
  look?: "primary" | "secondary" | "accent"
}

export type FoodRestaurant = {
  id: string
  name: string
  /** A short line such as "Wood-fired pizza · $$". */
  detail: string
  /** Already formatted: "4.8". */
  rating: string
  /** Already formatted: "20-30 min". */
  time: string
  /** Already formatted: "$1.99 delivery" or "Free delivery". */
  fee: string
  /** The address of a photograph of the place or its food. With none, the drawing is shown. */
  image?: string
  /** The drawing shown when there is no photograph. A bowl when left out. */
  art?: FoodArtKind
  saved?: boolean
}

export type FoodTab = { id: string; label: string; icon: IconName }

export type FoodHomeProps = {
  addressLabel?: string
  address?: string
  /** How many things are in the bag. Zero hides the count. */
  bagCount?: number
  searchPlaceholder?: string
  /** What is typed in the search field. */
  query?: string
  onQueryChange?: (query: string) => void
  onSearch?: (query: string) => void
  categories?: FoodCategory[]
  /** The id of the picked category. */
  category?: string
  onCategoryChange?: (id: string) => void
  offers?: FoodOffer[]
  onOfferPress?: (id: string) => void
  listTitle?: string
  /** The places to list. The screen shows them as given; filter them before passing. */
  restaurants?: FoodRestaurant[]
  onRestaurantPress?: (id: string) => void
  /** Called with the place's id and whether it is now saved. */
  onSaveChange?: (id: string, saved: boolean) => void
  /** Shown in place of the list when it is empty. */
  emptyText?: string
  tabs?: FoodTab[]
  /** The id of the tab that is open. */
  tab?: string
  onTabChange?: (id: string) => void
  onAddress?: () => void
  onBag?: () => void
}
```

## Screen readers and touch

The search field is labelled and its clear button is named. Each restaurant is read as one line with its rating, time and fee, and its save button says whether it will save or remove. Offer cards read their text as one button; the photographs and the drawn food are marked as decoration, because the words beside them say the same. Category chips and the tab bar mark the picked one as selected, the count of places is announced when the list changes, and every control is at least 44 points.

## Done when

- The file exports `FoodHome` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
