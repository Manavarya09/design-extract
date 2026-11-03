import Link from "next/link"
import { Button } from "@/components/ui/button"

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between border-b px-8 py-4">
      <Link href="/" className="font-semibold">Acme</Link>
      <nav className="flex items-center gap-6 text-sm text-[#6b7280]">
        <Link href="/">Projects</Link>
        <Link href="/pricing">Pricing</Link>
        <Link href="/settings">Settings</Link>
      </nav>
      <Button size="sm">New project</Button>
    </header>
  )
}
