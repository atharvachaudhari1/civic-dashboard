"use client"

import useSWR from "swr"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useEffect } from "react"

async function fetchReports() {
  const supabase = createClient()
  const { data, error } = await supabase
    .from("reports")
    .select("id, title, description, category, status, latitude, longitude, created_at")
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) throw error
  return data || []
}

export function ReportsList() {
  const { data, error, isLoading } = useSWR("reports", fetchReports, {
    revalidateOnFocus: true,
  })

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("reports-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, () => {
        // revalidate the list when reports change
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        import("swr").then(({ mutate }) => mutate("reports"))
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading reports…</p>
  }
  if (error) {
    return <p className="text-sm text-red-500">Failed to load reports</p>
  }
  if (!data || data.length === 0) {
    return <p className="text-sm text-muted-foreground">No reports yet.</p>
  }

  return (
    <div className="grid gap-4">
      {data.map((r: any) => (
        <Card key={r.id}>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="text-base">{r.title}</CardTitle>
            <div className="flex items-center gap-2">
              {r.category ? <Badge variant="secondary">{r.category}</Badge> : null}
              <Badge>{r.status}</Badge>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            {r.description ? <p className="text-pretty">{r.description}</p> : null}
            {r.latitude != null && r.longitude != null ? (
              <p className="text-xs">
                Location: {r.latitude}, {r.longitude}
              </p>
            ) : null}
            <p className="text-xs">Created: {new Date(r.created_at).toLocaleString()}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
