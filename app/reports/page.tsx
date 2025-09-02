import { AppShell } from "@/components/app-shell"
import { ReportForm } from "@/components/report-form"
import { ReportsList } from "@/components/reports-list"

export default function ReportsPage() {
  return (
    <AppShell>
      <section className="space-y-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-balance">Reports</h1>
          <p className="text-sm text-muted-foreground text-pretty">
            Browse and triage incoming reports. Classification and attachments appear here.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-base font-medium">Create a Report</h2>
            <ReportForm />
          </div>
          <div className="space-y-3">
            <h2 className="text-base font-medium">Latest Reports</h2>
            <ReportsList />
          </div>
        </div>
      </section>
    </AppShell>
  )
}
