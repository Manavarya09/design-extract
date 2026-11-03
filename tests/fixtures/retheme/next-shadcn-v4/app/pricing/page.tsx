import { SiteHeader } from "@/components/site-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const plans = [
  { name: "Starter", price: "$0", blurb: "For trying things out." },
  { name: "Team", price: "$12", blurb: "For small teams that ship weekly.", featured: true },
  { name: "Scale", price: "$40", blurb: "For companies with many teams." },
]

export default function Pricing() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto flex max-w-5xl flex-col items-center gap-10 px-8 py-16">
        <div className="flex flex-col items-center gap-3 text-center">
          <Badge>Pricing</Badge>
          <h1 className="text-4xl font-semibold tracking-tight">Simple plans for every team</h1>
          <p className="text-muted-foreground max-w-lg">Start free, upgrade when your team grows.</p>
        </div>
        <div className="grid w-full gap-4 md:grid-cols-3">
          {plans.map((p) => (
            <Card key={p.name} className={p.featured ? "border-primary" : ""}>
              <CardHeader>
                <CardTitle>{p.name}</CardTitle>
                <CardDescription>{p.blurb}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <span className="text-3xl font-semibold">{p.price}<span className="text-sm font-normal text-[#6b7280]"> / month</span></span>
                <Button variant={p.featured ? "default" : "outline"}>Choose {p.name}</Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
