import { SiteHeader } from "@/components/site-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"

export default function Settings() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto flex max-w-2xl flex-col gap-6 px-8 py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>How your teammates see you.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <label className="flex flex-col gap-2 text-sm font-medium">Name<Input defaultValue="Ada Lovelace" /></label>
            <label className="flex flex-col gap-2 text-sm font-medium">Email<Input defaultValue="ada@acme.dev" /></label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary">Cancel</Button>
              <Button>Save changes</Button>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Danger zone</CardTitle>
            <CardDescription>Deleting the workspace removes every project.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive">Delete workspace</Button>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
