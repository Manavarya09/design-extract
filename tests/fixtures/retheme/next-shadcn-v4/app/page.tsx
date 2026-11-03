import { SiteHeader } from "@/components/site-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

const projects = [
  { name: "Website redesign", status: "In progress", updated: "2 hours ago" },
  { name: "Mobile onboarding", status: "Review", updated: "Yesterday" },
  { name: "Billing migration", status: "Planned", updated: "3 days ago" },
]

export default function Home() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto flex max-w-5xl flex-col gap-8 px-8 py-12">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">Everything your team is shipping this quarter.</p>
        </div>
        <div className="flex gap-3">
          <Input placeholder="Search projects" className="max-w-sm" />
          <Button variant="outline">Filter</Button>
          <Button>Create</Button>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {projects.map((p) => (
            <Card key={p.name}>
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                <CardDescription>Updated {p.updated}</CardDescription>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <Badge variant="secondary">{p.status}</Badge>
                <Button variant="ghost" size="sm">Open</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
