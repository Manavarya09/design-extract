"use client"

// designlang Website pack: navigation bar with a product menu and a mobile menu.
// Written for the pack; no third-party code. The product menu is a disclosure
// (a button that shows a panel of links), not an ARIA menu, so Tab moves
// through it like any other links.

import * as React from "react"

import { cn } from "@/lib/utils"

export type NavbarLink = { label: string; href: string }
export type NavbarProduct = NavbarLink & {
  description: string
  /** One of the drawn glyphs, or your own icon. */
  icon?: "calendar" | "bell" | "list" | "form" | React.ReactNode
}

export type NavbarProps = {
  brand?: string
  homeHref?: string
  /** Shown in the product menu. Pass an empty array to leave the menu out. */
  products?: NavbarProduct[]
  productLabel?: string
  /** A short note beside the product links, such as what shipped last. */
  feature?: { label: string; title: string; description: string; href: string }
  links?: NavbarLink[]
  signIn?: NavbarLink
  cta?: NavbarLink
  /** Keeps the bar at the top of the window while the page scrolls. */
  sticky?: boolean
  className?: string
}

const defaultProducts: NavbarProduct[] = [
  { label: "Online booking", description: "A page where patients pick their own time.", href: "#booking", icon: "calendar" },
  { label: "Reminders", description: "A text the day before, with one-tap rebooking.", href: "#reminders", icon: "bell" },
  { label: "Waiting list", description: "Cancelled slots offered to the next person.", href: "#waiting-list", icon: "list" },
  { label: "Intake forms", description: "Questions answered before the visit.", href: "#intake", icon: "form" },
]

const defaultLinks: NavbarLink[] = [
  { label: "Customers", href: "#customers" },
  { label: "Pricing", href: "#pricing" },
  { label: "Help", href: "#help" },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const glyphs: Record<string, React.ReactNode> = {
  calendar: <path d="M3 6.5h14M6.5 2.5v3M13.5 2.5v3M4.5 4h11a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 15.5 17h-11A1.5 1.5 0 0 1 3 15.5v-10A1.5 1.5 0 0 1 4.5 4ZM7 10.5h2.5v2.5H7z" />,
  bell: <path d="M5 8a5 5 0 0 1 10 0c0 4 1.5 5 1.5 5h-13S5 12 5 8ZM8.200 16a2 2 0 0 0 3.600 0" />,
  list: <path d="M7.5 5.5H17M7.5 10H17M7.5 14.5H17M3.5 5.5h.01M3.5 10h.01M3.5 14.5h.01" />,
  form: <path d="M5.5 2.5h9A1.5 1.5 0 0 1 16 4v12a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 16V4a1.5 1.5 0 0 1 1.5-1.5ZM7 7h6M7 10.5h6M7 14h3" />,
}

function Glyph({ icon }: { icon: NavbarProduct["icon"] }) {
  if (typeof icon !== "string") return <>{icon}</>
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {glyphs[icon]}
    </svg>
  )
}

export function Navbar({
  brand = "Harbor",
  homeHref = "/",
  products = defaultProducts,
  productLabel = "Product",
  feature = {
    label: "New",
    title: "Shared calendars",
    description: "One view for every room and every clinician.",
    href: "#shared-calendars",
  },
  links = defaultLinks,
  signIn = { label: "Sign in", href: "#sign-in" },
  cta = { label: "Start free", href: "#start" },
  sticky = false,
  className,
}: NavbarProps) {
  const [menu, setMenu] = React.useState(false)
  const [panel, setPanel] = React.useState(false)
  const menuId = React.useId()
  const panelId = React.useId()
  const menuButton = React.useRef<HTMLButtonElement>(null)
  const panelButton = React.useRef<HTMLButtonElement>(null)
  const panelWrap = React.useRef<HTMLLIElement>(null)

  // Escape closes whichever is open and hands focus back to its button. A
  // press outside the product panel closes it too.
  React.useEffect(() => {
    if (!menu && !panel) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      if (panel) {
        setPanel(false)
        panelButton.current?.focus()
      } else {
        setMenu(false)
        menuButton.current?.focus()
      }
    }
    const onPress = (event: PointerEvent) => {
      if (panel && !panelWrap.current?.contains(event.target as Node)) {
        setPanel(false)
      }
    }
    document.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", onPress)
    return () => {
      document.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", onPress)
    }
  }, [menu, panel])

  const hasProducts = products.length > 0

  return (
    <header
      className={cn(
        "relative z-40 border-b border-border bg-background text-foreground",
        sticky && "sticky top-0",
        className
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-6 px-5 sm:px-8">
        <a
          href={homeHref}
          className={cn(
            "flex items-center gap-2.5 rounded-button text-lg font-pack-heading tracking-tight",
            focus
          )}
        >
          <svg aria-hidden="true" viewBox="0 0 28 28" className="size-7">
            <rect width="28" height="28" rx="7" className="fill-primary" />
            <path
              d="M8 19.5c3 0 3-4 6-4s3 4 6 4M8 13.5c3 0 3-4 6-4s3 4 6 4"
              className="fill-none stroke-primary-foreground"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          {brand}
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1 text-sm">
            {hasProducts ? (
              <li
                ref={panelWrap}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setPanel(false)
                  }
                }}
              >
                <button
                  ref={panelButton}
                  type="button"
                  aria-expanded={panel}
                  aria-controls={panelId}
                  onClick={() => setPanel((value) => !value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-button px-3 text-muted-foreground transition-colors hover:bg-card hover:text-foreground aria-expanded:bg-card aria-expanded:text-foreground motion-reduce:transition-none",
                    focus
                  )}
                >
                  {productLabel}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 12 12"
                    className={cn(
                      "size-3 transition-transform duration-200 motion-reduce:transition-none",
                      panel && "rotate-180"
                    )}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2.5 4.5 6 8l3.5-3.5" />
                  </svg>
                </button>
                <div
                  id={panelId}
                  hidden={!panel}
                  className="absolute left-0 right-0 top-full px-5 pt-2 sm:px-8"
                >
                  <div className="mx-auto grid max-w-6xl">
                    <div className="grid w-full max-w-3xl grid-cols-[1fr_15rem] overflow-hidden rounded-card border border-border bg-background shadow-xl motion-safe:animate-pack-rise motion-safe:[animation-duration:0.25s]">
                      <ul className="grid grid-cols-2 gap-1 p-3">
                        {products.map((product) => (
                          <li key={product.href}>
                            <a
                              href={product.href}
                              onClick={() => setPanel(false)}
                              className={cn(
                                "group flex gap-3 rounded-button p-3 transition-colors hover:bg-card motion-reduce:transition-none",
                                focus
                              )}
                            >
                              <span className="grid size-9 shrink-0 place-items-center rounded-button border border-border bg-background transition-colors group-hover:border-foreground motion-reduce:transition-none">
                                <Glyph icon={product.icon} />
                              </span>
                              <span>
                                <span className="block font-medium">
                                  {product.label}
                                </span>
                                <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">
                                  {product.description}
                                </span>
                              </span>
                            </a>
                          </li>
                        ))}
                      </ul>
                      {feature ? (
                        <a
                          href={feature.href}
                          onClick={() => setPanel(false)}
                          className={cn(
                            "group flex flex-col justify-between gap-6 border-l border-border bg-card p-5 text-card-foreground -outline-offset-2",
                            focus
                          )}
                        >
                          <span>
                            <span className="inline-flex h-5 items-center rounded-button bg-primary px-1.5 text-[0.6875rem] font-medium text-primary-foreground">
                              {feature.label}
                            </span>
                            <span className="mt-3 block font-pack-heading tracking-tight">
                              {feature.title}
                            </span>
                            <span className="mt-1 block text-[0.8125rem] leading-snug text-muted-foreground">
                              {feature.description}
                            </span>
                          </span>
                          <span aria-hidden="true" className="grid grid-cols-3 gap-1">
                            {[3, 5, 2, 4, 1, 5].map((height, index) => (
                              <span
                                key={index}
                                style={{ height: `${height * 0.3}rem` }}
                                className={cn(
                                  "self-end rounded-[3px] border border-border bg-background transition-colors motion-reduce:transition-none",
                                  index === 3 &&
                                    "border-transparent bg-primary"
                                )}
                              />
                            ))}
                          </span>
                        </a>
                      ) : null}
                    </div>
                  </div>
                </div>
              </li>
            ) : null}
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={cn(
                    "inline-flex h-9 items-center rounded-button px-3 text-muted-foreground transition-colors hover:bg-card hover:text-foreground motion-reduce:transition-none",
                    focus
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          <a
            href={signIn.href}
            className={cn(
              "inline-flex h-9 items-center rounded-button px-3 text-sm font-medium transition-colors hover:bg-card motion-reduce:transition-none",
              focus
            )}
          >
            {signIn.label}
          </a>
          <a
            href={cta.href}
            className={cn(
              "group inline-flex h-9 items-center gap-1.5 rounded-button bg-primary pl-4 pr-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none",
              focus
            )}
          >
            {cta.label}
            <svg
              aria-hidden="true"
              viewBox="0 0 12 12"
              className="size-3 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4.5 2.5 8 6l-3.5 3.5" />
            </svg>
          </a>
        </div>

        <button
          ref={menuButton}
          type="button"
          aria-expanded={menu}
          aria-controls={menuId}
          onClick={() => setMenu((value) => !value)}
          className={cn(
            "ml-auto inline-flex h-10 items-center gap-2 rounded-button border border-input px-3 text-sm font-medium md:hidden",
            focus
          )}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          >
            {menu ? (
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            ) : (
              <path d="M2 4.5h12M2 8h12M2 11.5h12" />
            )}
          </svg>
          {menu ? "Close" : "Menu"}
        </button>
      </div>

      <div id={menuId} hidden={!menu} className="border-t border-border md:hidden">
        <nav
          aria-label="Main, mobile"
          className="mx-auto max-w-6xl px-5 pb-6 pt-2 sm:px-8"
        >
          {hasProducts ? (
            <>
              <p className="pb-1 pt-4 text-sm text-muted-foreground">
                {productLabel}
              </p>
              <ul className="grid gap-1 sm:grid-cols-2">
                {products.map((product) => (
                  <li key={product.href}>
                    <a
                      href={product.href}
                      onClick={() => setMenu(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-button py-2.5",
                        focus
                      )}
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-button border border-border">
                        <Glyph icon={product.icon} />
                      </span>
                      <span className="font-medium">{product.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          <ul className="mt-3 divide-y divide-border border-t border-border">
            {[...links, signIn].map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setMenu(false)}
                  className={cn(
                    "flex items-center justify-between py-4 text-lg font-pack-heading tracking-tight",
                    focus
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href={cta.href}
            onClick={() => setMenu(false)}
            className={cn(
              "mt-4 flex h-12 items-center justify-center rounded-button bg-primary text-base font-medium text-primary-foreground",
              focus
            )}
          >
            {cta.label}
          </a>
        </nav>
      </div>
    </header>
  )
}
