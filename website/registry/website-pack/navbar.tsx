"use client"

// designlang Website pack: navigation bar with mobile menu.
// Written for the pack; no third-party code.

import * as React from "react"

import { cn } from "@/lib/utils"

export type NavbarLink = { label: string; href: string }

export type NavbarProps = {
  brand?: string
  homeHref?: string
  links?: NavbarLink[]
  signIn?: NavbarLink
  cta?: NavbarLink
  className?: string
}

const defaultLinks: NavbarLink[] = [
  { label: "Product", href: "#product" },
  { label: "Customers", href: "#customers" },
  { label: "Pricing", href: "#pricing" },
  { label: "Help", href: "#help" },
]

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

export function Navbar({
  brand = "Harbor",
  homeHref = "/",
  links = defaultLinks,
  signIn = { label: "Sign in", href: "#sign-in" },
  cta = { label: "Start free", href: "#start" },
  className,
}: NavbarProps) {
  const [open, setOpen] = React.useState(false)
  const menuId = React.useId()
  const toggleRef = React.useRef<HTMLButtonElement>(null)

  // Escape closes the menu and hands focus back to the button that opened it.
  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header
      className={cn(
        "border-b border-border bg-background text-foreground",
        className
      )}
    >
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-8 px-5 sm:px-8">
        <a
          href={homeHref}
          className={cn(
            "flex items-center gap-2.5 rounded-button text-lg font-pack-heading tracking-tight",
            focus
          )}
        >
          <span
            aria-hidden="true"
            className="grid size-7 place-items-center rounded-button bg-primary"
          >
            <span className="size-2.5 rounded-full bg-primary-foreground" />
          </span>
          {brand}
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-7 text-sm text-muted-foreground">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className={cn(
                    "rounded-button py-2 transition-colors hover:text-foreground motion-reduce:transition-none",
                    focus
                  )}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto hidden items-center gap-5 md:flex">
          <a
            href={signIn.href}
            className={cn("rounded-button text-sm font-medium", focus)}
          >
            {signIn.label}
          </a>
          <a
            href={cta.href}
            className={cn(
              "inline-flex h-9 items-center rounded-button bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 motion-reduce:transition-none",
              focus
            )}
          >
            {cta.label}
          </a>
        </div>

        <button
          ref={toggleRef}
          type="button"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen((value) => !value)}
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
            {open ? (
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            ) : (
              <path d="M2 4.5h12M2 8h12M2 11.5h12" />
            )}
          </svg>
          {open ? "Close" : "Menu"}
        </button>
      </div>

      <div id={menuId} hidden={!open} className="border-t border-border md:hidden">
        <nav aria-label="Main, mobile" className="mx-auto max-w-6xl px-5 pb-6 sm:px-8">
          <ul className="divide-y divide-border">
            {[...links, signIn].map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={() => setOpen(false)}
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
            onClick={() => setOpen(false)}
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
