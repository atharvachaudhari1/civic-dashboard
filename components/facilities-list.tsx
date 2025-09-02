"use client"

import { useEffect, useMemo, useState } from "react"
import useSWR from "swr"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

type Row = {
  id: string
  name: string
  address: string | null
  latitude: number | null
  longitude: number | null
  capacity: number | null
  created_at: string
  status: string | null // normal | busy | critical
  available_beds: number | null
  status_updated_at: string | null
}

async function fetchFacilities(filterStatus: string) {
  const supabase = createClient()
  let query = supabase.from("facility_latest_status").select("*").order("name", { ascending: true })

  if (filterStatus !== "all") {
    query = query.eq("status", filterStatus)
  }

  const { data, error } = await query
  if (error) throw error
  return (data || []) as Row[]
}

function statusBadge(status?: string | null) {
  switch (status) {
    case "critical":
      return <Badge className="bg-red-500 hover:bg-red-500">Critical</Badge>
    case "busy":
      return <Badge className="bg-amber-500 hover:bg-amber-500">Busy</Badge>
    case "normal":
      return <Badge className="bg-emerald-500 hover:bg-emerald-500">Normal</Badge>
    default:
      return <Badge variant="secondary">Unknown</Badge>
  }
}

export function FacilitiesList() {
  const [status, setStatus] = useState<"all" | "normal" | "busy" | "critical">("all")
  const [q, setQ] = useState("")

  const { data, error, isLoading, mutate } = useSWR(["facilities", status], () => fetchFacilities(status), {
    revalidateOnFocus: true,
  })

  // Realtime subscription: any change to facility_status triggers a refresh
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("facility-status-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "facility_status" }, () => {
        mutate()
      })
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [mutate])

  const filtered = useMemo(() => {
    if (!data) return []
    if (!q.trim()) return data
    const needle = q.toLowerCase()
    return data.filter(
      (r) => r.name.toLowerCase().includes(needle) || (r.address ? r.address.toLowerCase().includes(needle) : false),
    )
  }, [data, q])

  return (
    <div className="space-y-4">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="grid gap-1">
          <Label className="text-xs">Search</Label>
          <Input placeholder="Search by name or address" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="grid gap-1">
          <Label className="text-xs">Status</Label>
          <Select value={status} onValueChange={(v) => setStatus(v as typeof status)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="normal">Normal</SelectItem>
              <SelectItem value="busy">Busy</SelectItem>
              <SelectItem value="critical">Critical</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading facilities…</p>
      ) : error ? (
        <p className="text-sm text-red-500">Failed to load facilities</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">No facilities found.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((f) => (
            <Card key={f.id}>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">{f.name}</CardTitle>
                {statusBadge(f.status)}
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-2">
                {f.address ? <p className="text-pretty">{f.address}</p> : null}
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <span className="font-medium text-foreground">Capacity:</span> {f.capacity ?? "—"}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">Available beds:</span> {f.available_beds ?? "—"}
                  </div>
                  <div>
                    <span className="font-medium text-foreground">Updated:</span>{" "}
                    {f.status_updated_at ? new Date(f.status_updated_at).toLocaleString() : "—"}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
