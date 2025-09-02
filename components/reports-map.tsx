"use client"

import "leaflet/dist/leaflet.css"

import { useEffect, useMemo, useState } from "react"
import useSWR from "swr"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import dynamic from "next/dynamic"

// react-leaflet must run client-side
const MapContainer = dynamic(() => import("react-leaflet").then((m) => m.MapContainer), { ssr: false })
const TileLayer = dynamic(() => import("react-leaflet").then((m) => m.TileLayer), { ssr: false })
const CircleMarker = dynamic(() => import("react-leaflet").then((m) => m.CircleMarker), { ssr: false })
const Marker = dynamic(() => import("react-leaflet").then((m) => m.Marker), { ssr: false })
const Tooltip = dynamic(() => import("react-leaflet").then((m) => m.Tooltip), { ssr: false })

// Clustering and Heatmap (optional)
const MarkerClusterGroup = dynamic(() => import("react-leaflet-cluster").then((m) => m.default), { ssr: false })
const HeatmapLayer = dynamic(() => import("react-leaflet-heatmap-layer-v3").then((m) => m.HeatmapLayer), { ssr: false })

// Types
type ReportRow = {
  id: string
  title: string
  description: string | null
  category: string | null
  status: string
  latitude: number | null
  longitude: number | null
  created_at: string
}

const categories = [
  { value: "all", label: "All categories" },
  { value: "safety", label: "Safety" },
  { value: "medical", label: "Medical" },
  { value: "infrastructure", label: "Infrastructure" },
  { value: "other", label: "Other" },
]

async function fetchReports(category: string) {
  const supabase = createClient()
  let query = supabase
    .from("reports")
    .select("id,title,description,category,status,latitude,longitude,created_at")
    .not("latitude", "is", null)
    .not("longitude", "is", null)
    .order("created_at", { ascending: false })
    .limit(1000)

  if (category && category !== "all") {
    query = query.eq("category", category)
  }

  const { data, error } = await query
  if (error) throw error
  return (data || []) as ReportRow[]
}

// Lightweight HTML marker to avoid asset issues with Leaflet default icons
function getDotIcon(color: string) {
  // Use small styled div as marker icon
  const L = require("leaflet") as typeof import("leaflet")
  return L.divIcon({
    className: "marker-dot",
    html: `<div style="width:12px;height:12px;border-radius:9999px;background:${color};border:2px solid white;box-shadow:0 0 0 1px rgba(0,0,0,0.15);"></div>`,
    iconSize: [12, 12],
    iconAnchor: [6, 6],
  })
}

function categoryColor(cat?: string | null) {
  switch (cat) {
    case "medical":
      return "#ef4444" // red-500
    case "infrastructure":
      return "#f59e0b" // amber-500
    case "safety":
      return "#3b82f6" // blue-500
    default:
      return "#10b981" // emerald-500
  }
}

export function ReportsMap() {
  const [category, setCategory] = useState<string>("all")
  const [mode, setMode] = useState<"markers" | "clusters" | "heatmap">("clusters")
  const [center, setCenter] = useState<[number, number]>([37.7749, -122.4194]) // default to SF
  const [zoom, setZoom] = useState<number>(11)

  const { data, error, isLoading, mutate } = useSWR(["reports-map", category], () => fetchReports(category), {
    revalidateOnFocus: true,
  })

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel("reports-map-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, () => {
        mutate()
      })
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [mutate])

  // Try to center on user location once (optional)
  useEffect(() => {
    if (typeof window !== "undefined" && "geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCenter([pos.coords.latitude, pos.coords.longitude])
          setZoom(12)
        },
        () => {
          // ignore
        },
        { enableHighAccuracy: false, timeout: 2000 },
      )
    }
  }, [])

  const heatmapPoints = useMemo(() => {
    const pts: [number, number, number][] = []
    if (!data) return pts
    for (const r of data) {
      if (r.latitude != null && r.longitude != null) {
        // basic uniform weight; could be adjusted by status or recency
        pts.push([r.latitude, r.longitude, 1])
      }
    }
    return pts
  }, [data])

  const clusters = mode === "clusters"
  const markers = mode === "markers"
  const heatmap = mode === "heatmap"

  return (
    <Card>
      <CardContent className="p-4 md:p-6">
        {/* Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="grid gap-1">
              <Label className="text-xs">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1">
              <Label className="text-xs">View</Label>
              <div className="flex items-center gap-1">
                <Button
                  variant={mode === "clusters" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMode("clusters")}
                >
                  Clusters
                </Button>
                <Button
                  variant={mode === "markers" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMode("markers")}
                >
                  Markers
                </Button>
                <Button
                  variant={mode === "heatmap" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setMode("heatmap")}
                >
                  Heatmap
                </Button>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              Refresh
            </Button>
          </div>
        </div>

        {/* Map */}
        <div className="aspect-video w-full overflow-hidden rounded-md border">
          <MapContainer center={center} zoom={zoom} scrollWheelZoom className="h-full w-full">
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/" rel="noreferrer">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {!data && isLoading ? null : null}

            {error ? null : null}

            {/* Heatmap */}
            {heatmap && heatmapPoints.length > 0 ? (
              <HeatmapLayer
                fitBoundsOnLoad
                fitBoundsOnUpdate
                points={heatmapPoints}
                longitudeExtractor={(p: [number, number, number]) => p[1]}
                latitudeExtractor={(p: [number, number, number]) => p[0]}
                intensityExtractor={(p: [number, number, number]) => p[2]}
                max={1}
                radius={25}
                blur={20}
              />
            ) : null}

            {/* Clusters or Markers */}
            {clusters ? (
              <MarkerClusterGroup chunkedLoading>
                {data?.map((r) =>
                  r.latitude != null && r.longitude != null ? (
                    <Marker
                      key={r.id}
                      position={[r.latitude, r.longitude]}
                      icon={getDotIcon(categoryColor(r.category))}
                    >
                      <Tooltip>
                        <div className="text-xs">
                          <div className="font-medium">{r.title}</div>
                          {r.category ? <div>Category: {r.category}</div> : null}
                          {r.status ? <div>Status: {r.status}</div> : null}
                          <div>{new Date(r.created_at).toLocaleString()}</div>
                        </div>
                      </Tooltip>
                    </Marker>
                  ) : null,
                )}
              </MarkerClusterGroup>
            ) : null}

            {markers && !clusters
              ? data?.map((r) =>
                  r.latitude != null && r.longitude != null ? (
                    <CircleMarker
                      key={r.id}
                      center={[r.latitude, r.longitude]}
                      radius={6}
                      pathOptions={{ color: categoryColor(r.category), fillOpacity: 0.9 }}
                    >
                      <Tooltip>
                        <div className="text-xs">
                          <div className="font-medium">{r.title}</div>
                          {r.category ? <div>Category: {r.category}</div> : null}
                          {r.status ? <div>Status: {r.status}</div> : null}
                          <div>{new Date(r.created_at).toLocaleString()}</div>
                        </div>
                      </Tooltip>
                    </CircleMarker>
                  ) : null,
                )
              : null}
          </MapContainer>
        </div>

        {/* Status */}
        <div className="mt-3 text-xs text-muted-foreground">
          {isLoading ? "Loading points…" : error ? "Failed to load points" : `${data?.length ?? 0} points`}
        </div>
      </CardContent>
    </Card>
  )
}
