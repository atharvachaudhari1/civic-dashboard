import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { AppShell } from "@/components/app-shell"

export default function Page() {
  return (
    <AppShell>
      <section className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Overview</h1>
          <p className="text-sm text-muted-foreground text-pretty">
            High-level snapshot of incidents, reports, and hospital capacity. Use the map for spatial analysis and the
            reports section for details.
          </p>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Active Incidents</CardTitle>
            </CardHeader>
            <CardContent className="flex items-end justify-between">
              <span className="text-3xl font-semibold">—</span>
              <Link href="/map">
                <Button variant="outline" size="sm">
                  View map
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">New Reports (24h)</CardTitle>
            </CardHeader>
            <CardContent className="flex items-end justify-between">
              <span className="text-3xl font-semibold">—</span>
              <Link href="/reports">
                <Button variant="outline" size="sm">
                  Review
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Hospital Load</CardTitle>
            </CardHeader>
            <CardContent className="flex items-end justify-between">
              <span className="text-3xl font-semibold">—</span>
              <Link href="/hospitals">
                <Button variant="outline" size="sm">
                  Monitor
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>
    </AppShell>
  )
}
