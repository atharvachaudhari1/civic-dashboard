import { AppShell } from "@/components/app-shell"
import { ReportsMap } from "@/components/reports-map"

export default function MapPage() {
  return (
    <AppShell>
      <section className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Map & Heatmap</h1>
          <p className="text-sm text-muted-foreground text-pretty">
            Interactive map for spatial analysis of citizen reports and incident density.
          </p>
        </header>

        {/* Replace placeholder with functional map */}
        <ReportsMap />
      </section>
    </AppShell>
  )
}
