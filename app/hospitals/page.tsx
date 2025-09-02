import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { AppShell } from "@/components/app-shell"

export default function HospitalsPage() {
  return (
    <AppShell>
      <section className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Hospital Monitoring</h1>
          <p className="text-sm text-muted-foreground text-pretty">
            Track facility capacity, bed availability, and statuses in real-time.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Facilities</CardTitle>
              <CardDescription>No facilities connected yet.</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">Add your data source to begin.</div>
              <Button size="sm" variant="outline">
                Connect
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Realtime Updates</CardTitle>
              <CardDescription>Supabase Realtime or Pusher</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">Choose your provider in the next step.</CardContent>
          </Card>
        </div>
      </section>
    </AppShell>
  )
}
