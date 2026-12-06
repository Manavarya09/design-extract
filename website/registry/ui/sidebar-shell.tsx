"use client"

// designlang UI: sidebar app shell.
// Built on Radix Dialog (MIT); styling and composition written for the library.
// A whole app frame: a sidebar (brand, grouped links with icons and counts, a
// user block at the foot), a top bar (title or breadcrumb, search, actions)
// and a scrolling content area. The sidebar folds to icons on a toggle; under
// 768px it becomes an off-canvas panel, which is the Radix Dialog.

import * as React from "react"
import { Dialog } from "radix-ui"

import { cn } from "@/lib/utils"

export type ShellNavItem = {
  label: string
  href: string
  icon?: React.ReactNode
  /** A number after the label: unread messages, people waiting. */
  count?: number | string
  /** `accent` fills the count, for the one that needs attention. */
  countTone?: "quiet" | "accent"
  /** The page being shown. */
  active?: boolean
}

export type ShellNavGroup = {
  /** A small heading over the group. Leave out for the first group. */
  label?: string
  items: ShellNavItem[]
}

export type ShellBrand = {
  name: string
  /** A second line: the workspace, clinic or plan. */
  detail?: string
  /** A drawn mark for the tile. Without one, the first letter of the name. */
  mark?: React.ReactNode
  href?: string
}

export type ShellUser = {
  name: string
  detail?: string
  initials?: string
}

export type ShellSearch = {
  placeholder?: string
  /** A key that moves focus to the field from anywhere on the page. */
  shortcut?: string
  onSearch?: (query: string) => void
}

export type SidebarShellProps = Omit<React.ComponentProps<"div">, "title"> & {
  brand: ShellBrand
  nav: ShellNavGroup[]
  user?: ShellUser
  /** Makes the user block a button, to open an account menu of your own. */
  onUserClick?: () => void
  /** Sits above the user block; hidden while the sidebar is folded. */
  sidebarFooter?: React.ReactNode
  /** The top bar's left side: a title or a breadcrumb. */
  title?: React.ReactNode
  /** The search field's settings, or `false` for no field. */
  search?: ShellSearch | false
  /** The top bar's right side: a button or two. */
  actions?: React.ReactNode
  /** Folded to icons. Leave out to let the shell keep the state. */
  collapsed?: boolean
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** The id of the content area, which the skip link points at. */
  contentId?: string
}

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"

const iconButton = cn(
  "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-button text-foreground hover:bg-card [&_svg]:size-[1.125rem]",
  focus
)

const stroke = {
  "aria-hidden": true,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
}

export function SidebarShell({
  brand,
  nav,
  user,
  onUserClick,
  sidebarFooter,
  title,
  search = {},
  actions,
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  contentId = "shell-content",
  className,
  children,
  ...props
}: SidebarShellProps) {
  const [own, setOwn] = React.useState(defaultCollapsed)
  const collapsed = collapsedProp ?? own
  const setCollapsed = (next: boolean) => {
    setOwn(next)
    onCollapsedChange?.(next)
  }
  const [panelOpen, setPanelOpen] = React.useState(false)
  const sidebarId = React.useId()

  // The panel only exists under 768px; if the window grows past that while
  // it is open, close it so the page is not left locked behind it.
  React.useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)")
    const close = () => {
      if (wide.matches) setPanelOpen(false)
    }
    wide.addEventListener("change", close)
    return () => wide.removeEventListener("change", close)
  }, [])

  const body = { brand, nav, user, onUserClick, sidebarFooter }

  return (
    <Dialog.Root open={panelOpen} onOpenChange={setPanelOpen}>
      <div
        data-slot="sidebar-shell"
        className={cn(
          "relative flex h-dvh w-full overflow-hidden bg-background text-foreground",
          className
        )}
        {...props}
      >
        <a
          href={`#${contentId}`}
          className={cn(
            "sr-only z-20 rounded-button bg-foreground px-3 text-sm font-medium text-background focus:not-sr-only focus:absolute focus:top-2.5 focus:left-2.5 focus:inline-flex focus:h-9 focus:items-center",
            focus
          )}
        >
          Skip to content
        </a>

        {/* The sidebar from 768px up. Folded, it clips to the icon column. */}
        <div
          id={sidebarId}
          data-slot="sidebar"
          className={cn(
            "hidden shrink-0 overflow-hidden border-r border-border bg-card text-card-foreground transition-[width] duration-200 ease-out motion-reduce:transition-none md:block",
            collapsed ? "w-[3.75rem]" : "w-60"
          )}
        >
          <SidebarBody {...body} collapsed={collapsed} />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <header
            data-slot="shell-topbar"
            className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-3 sm:px-4"
          >
            <Dialog.Trigger aria-label="Open navigation" className={cn(iconButton, "-ml-1 md:hidden")}>
              <svg {...stroke}>
                <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" />
              </svg>
            </Dialog.Trigger>
            <button
              type="button"
              aria-label="Sidebar"
              aria-expanded={!collapsed}
              aria-controls={sidebarId}
              onClick={() => setCollapsed(!collapsed)}
              className={cn(iconButton, "-ml-1 hidden md:inline-flex")}
            >
              <svg {...stroke}>
                <rect x="2" y="2.75" width="12" height="10.5" rx="2" />
                <path d="M6.25 2.75v10.5" />
                {collapsed ? null : <path d="M4 5.5h.5M4 7.5h.5" />}
              </svg>
            </button>
            <span aria-hidden="true" className="mr-1 h-5 w-px shrink-0 bg-border" />
            <div data-slot="shell-title" className="min-w-0 flex-1 text-sm font-medium">
              {title}
            </div>
            {search ? <SearchField {...search} className="hidden w-52 md:block lg:w-60" /> : null}
            {actions ? (
              <div data-slot="shell-actions" className="flex shrink-0 items-center gap-2">
                {actions}
              </div>
            ) : null}
          </header>
          <main
            id={contentId}
            tabIndex={-1}
            data-slot="shell-content"
            className="min-h-0 flex-1 overflow-y-auto outline-none"
          >
            {children}
          </main>
        </div>
      </div>

      {/* The same sidebar as an off-canvas panel under 768px. Radix keeps
          focus inside it, closes it on Escape and hands focus back to the
          menu button. */}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-background/75 backdrop-blur-[2px] md:hidden" />
        <Dialog.Content
          aria-describedby={undefined}
          data-slot="sidebar-panel"
          className="fixed inset-y-0 left-0 z-50 w-72 max-w-[calc(100vw-3rem)] border-r border-border bg-card text-card-foreground shadow-xl outline-none transition-transform duration-200 ease-out motion-reduce:transition-none md:hidden starting:-translate-x-full"
        >
          <Dialog.Title className="sr-only">Navigation</Dialog.Title>
          <SidebarBody
            {...body}
            collapsed={false}
            onNavigate={() => setPanelOpen(false)}
            search={search}
            close={
              <Dialog.Close aria-label="Close navigation" className={cn(iconButton, "hover:bg-background")}>
                <svg {...stroke}>
                  <path d="m4 4 8 8M12 4l-8 8" />
                </svg>
              </Dialog.Close>
            }
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type SidebarBodyProps = Pick<
  SidebarShellProps,
  "brand" | "nav" | "user" | "onUserClick" | "sidebarFooter"
> & {
  collapsed: boolean
  onNavigate?: () => void
  search?: ShellSearch | false
  close?: React.ReactNode
}

// Everything is laid out at full width and the folded sidebar simply clips
// it, so labels stay in the page for screen readers and the fold animates as
// one movement. Each link shrinks to its icon so its highlight stays square.
function SidebarBody({
  brand,
  nav,
  user,
  onUserClick,
  sidebarFooter,
  collapsed,
  onNavigate,
  search,
  close,
}: SidebarBodyProps) {
  const Brand = brand.href ? "a" : "div"
  const userInner = user ? (
    <>
      <span
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full border border-input bg-background text-xs font-medium text-foreground"
      >
        {user.initials ?? user.name.slice(0, 1)}
      </span>
      <span className="min-w-0 flex-1 text-left leading-tight">
        <span className="block truncate text-sm font-medium text-card-foreground">{user.name}</span>
        {user.detail ? (
          <span className="block truncate text-xs text-muted-foreground">{user.detail}</span>
        ) : null}
      </span>
      {onUserClick ? (
        <svg {...stroke} className="mr-1.5 size-4 shrink-0 text-muted-foreground">
          <path d="m5 6 3-3 3 3M5 10l3 3 3-3" />
        </svg>
      ) : null}
    </>
  ) : null

  return (
    <div
      data-collapsed={collapsed}
      className="group/sidebar flex h-full flex-col whitespace-nowrap"
    >
      <div className="flex h-14 shrink-0 items-center gap-2 border-b border-border px-3">
        <Brand
          {...(brand.href ? { href: brand.href } : {})}
          className={cn("flex min-w-0 flex-1 items-center gap-2.5 rounded-button", brand.href && focus)}
        >
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-button bg-foreground text-sm font-pack-heading text-background [&_svg]:size-5"
          >
            {brand.mark ?? brand.name.slice(0, 1)}
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-pack-heading tracking-tight text-card-foreground">
              {brand.name}
            </span>
            {brand.detail ? (
              <span className="block truncate text-xs text-muted-foreground">{brand.detail}</span>
            ) : null}
          </span>
        </Brand>
        {close}
      </div>

      {search ? (
        <div className="shrink-0 px-3 pt-3">
          <SearchField {...search} shortcut={undefined} />
        </div>
      ) : null}

      <nav aria-label="Main" className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 py-3">
        {nav.map((group, index) => (
          <div key={group.label ?? index} className={index ? "mt-4" : undefined}>
            {group.label ? (
              <div className="relative flex h-7 items-center overflow-hidden px-2.5">
                <span className="text-xs font-medium text-muted-foreground group-data-[collapsed=true]/sidebar:invisible">
                  {group.label}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 top-1/2 hidden h-px bg-border group-data-[collapsed=true]/sidebar:block"
                />
              </div>
            ) : null}
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-current={item.active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex h-9 items-center overflow-hidden rounded-button text-sm group-data-[collapsed=true]/sidebar:w-9",
                      item.active
                        ? "bg-background font-medium text-foreground shadow-sm ring-1 ring-border"
                        : "text-muted-foreground hover:bg-background hover:text-foreground",
                      focus
                    )}
                  >
                    <span className="relative grid size-9 shrink-0 place-items-center [&_svg]:size-[1.125rem]">
                      {item.icon ?? (
                        <span aria-hidden="true" className="text-xs font-medium">
                          {item.label.slice(0, 1)}
                        </span>
                      )}
                      {item.count !== undefined && item.countTone === "accent" ? (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 right-1.5 hidden size-2 rounded-full bg-primary ring-2 ring-card group-data-[collapsed=true]/sidebar:block"
                        />
                      ) : null}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                    {item.count !== undefined ? (
                      <span
                        className={cn(
                          "mr-2 ml-2 inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full text-xs font-medium tabular-nums",
                          item.countTone === "accent"
                            ? "bg-primary px-1.5 text-primary-foreground"
                            : item.active
                              ? "text-foreground"
                              : "text-muted-foreground"
                        )}
                      >
                        {item.count}
                      </span>
                    ) : null}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {sidebarFooter ? (
        <div className="shrink-0 px-3 pb-3 whitespace-normal group-data-[collapsed=true]/sidebar:hidden">
          {sidebarFooter}
        </div>
      ) : null}

      {user ? (
        <div className="shrink-0 border-t border-border p-3">
          {onUserClick ? (
            <button
              type="button"
              onClick={onUserClick}
              aria-label={`Account: ${user.name}`}
              className={cn(
                "flex w-full cursor-pointer items-center gap-2.5 overflow-hidden rounded-button hover:bg-background group-data-[collapsed=true]/sidebar:w-9",
                focus
              )}
            >
              {userInner}
            </button>
          ) : (
            <div className="flex items-center gap-2.5 overflow-hidden">{userInner}</div>
          )}
        </div>
      ) : null}
    </div>
  )
}

function SearchField({
  placeholder = "Search",
  shortcut,
  onSearch,
  className,
}: ShellSearch & { className?: string }) {
  const id = React.useId()
  const ref = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (!shortcut) return
    const onKey = (event: KeyboardEvent) => {
      const on = event.target as HTMLElement | null
      const typing = on?.closest?.("input, textarea, select, [contenteditable=true]")
      if (event.key !== shortcut || typing || event.metaKey || event.ctrlKey || event.altKey) return
      event.preventDefault()
      ref.current?.focus()
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [shortcut])

  return (
    <form
      role="search"
      data-slot="shell-search"
      className={cn("relative", className)}
      onSubmit={(event) => {
        event.preventDefault()
        onSearch?.(ref.current?.value ?? "")
      }}
    >
      <label htmlFor={id} className="sr-only">
        {placeholder}
      </label>
      <svg
        {...stroke}
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
      >
        <circle cx="7" cy="7" r="4.25" />
        <path d="m10.25 10.25 3.25 3.25" />
      </svg>
      <input
        ref={ref}
        id={id}
        type="search"
        name="q"
        placeholder={placeholder}
        aria-keyshortcuts={shortcut}
        className={cn(
          "h-9 w-full rounded-button border border-input bg-background pr-9 pl-8 text-sm text-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none",
          focus
        )}
      />
      {shortcut ? (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-2 grid h-5 min-w-5 -translate-y-1/2 place-items-center rounded-[5px] border border-border bg-card px-1 font-sans text-[0.6875rem] text-muted-foreground"
        >
          {shortcut}
        </kbd>
      ) : null}
    </form>
  )
}
