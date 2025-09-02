"use client"
import { useMemo, useState } from "react"
import useSWR from "swr"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

type Report = {
  id: string
  category: string | null
  description: string | null
  created_at: string
}

type MediaRow = {
  id: string
  report_id: string
  url: string
  storage_path: string
  mime_type: string | null
  created_at: string
}

type FaceAttributes = {
  age?: number
  gender?: string
  emotion?: Record<string, number>
  glasses?: string
  facialHair?: { moustache: number; beard: number; sideburns: number }
}
type FaceRectangle = { top: number; left: number; width: number; height: number }
type Face = { faceId: string; faceRectangle: FaceRectangle; faceAttributes?: FaceAttributes }

function useSupabaseBrowser() {
  // singleton client for browser
  const client = useMemo(() => {
    return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)
  }, [])
  return client
}

export function MediaUploader({ className }: { className?: string }) {
  const supabase = useSupabaseBrowser()
  const [selectedReport, setSelectedReport] = useState<string>("")
  const [files, setFiles] = useState<FileList | null>(null)
  const [uploading, setUploading] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const [analyzing, setAnalyzing] = useState<Record<string, boolean>>({})
  const [analysis, setAnalysis] = useState<Record<string, { faces: Face[] } | null>>({})
  const [analysisError, setAnalysisError] = useState<Record<string, string | null>>({})

  // Load current user and their reports
  const { data: sessionData } = useSWR("session", async () => {
    const { data, error } = await supabase.auth.getUser()
    if (error) throw error
    return data.user
  })

  const userId = sessionData?.id

  const { data: reports, mutate: refreshReports } = useSWR<Report[]>(
    userId ? ["reports-by-user", userId] : null,
    async () => {
      const { data, error } = await supabase
        .from("reports")
        .select("id, category, description, created_at")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50)
      if (error) throw error
      return data || []
    },
  )

  const { data: media, mutate: refreshMedia } = useSWR<MediaRow[]>(
    selectedReport ? ["report-media", selectedReport] : null,
    async () => {
      const { data, error } = await supabase
        .from("report_media")
        .select("*")
        .eq("report_id", selectedReport)
        .order("created_at", { ascending: false })
        .limit(20)
      if (error) throw error
      return data || []
    },
  )

  async function handleUpload() {
    if (!userId) {
      setStatus("You must be signed in.")
      return
    }
    if (!selectedReport) {
      setStatus("Please select a report first.")
      return
    }
    if (!files || files.length === 0) {
      setStatus("Choose one or more files to upload.")
      return
    }

    setUploading(true)
    setStatus(null)
    try {
      for (const file of Array.from(files)) {
        const isImageOrVideo = file.type.startsWith("image/") || file.type.startsWith("video/")
        if (!isImageOrVideo) {
          // skip non-supported types
          continue
        }

        const path = `${userId}/${selectedReport}/${Date.now()}-${file.name}`
        const { error: upErr } = await supabase.storage
          .from("report-media")
          .upload(path, file, { upsert: false, contentType: file.type })
        if (upErr) throw upErr

        // Get public URL for display (bucket is public)
        const { data: pub } = supabase.storage.from("report-media").getPublicUrl(path)
        const publicUrl = pub?.publicUrl ?? ""

        const { error: insErr } = await supabase.from("report_media").insert({
          report_id: selectedReport,
          url: publicUrl,
          storage_path: path,
          mime_type: file.type,
        })
        if (insErr) throw insErr
      }

      setStatus("Upload complete.")
      setFiles(null)
      await refreshMedia()
    } catch (e: any) {
      setStatus(`Upload failed: ${e?.message || "Unknown error"}`)
    } finally {
      setUploading(false)
    }
  }

  function topEmotion(emotions?: Record<string, number>) {
    if (!emotions) return null
    let maxKey = ""
    let maxVal = Number.NEGATIVE_INFINITY
    for (const [k, v] of Object.entries(emotions)) {
      if (v > maxVal) {
        maxVal = v
        maxKey = k
      }
    }
    return maxKey ? { name: maxKey, score: maxVal } : null
  }

  async function handleAnalyze(m: MediaRow) {
    if (!m?.url) return
    setAnalyzing((s) => ({ ...s, [m.id]: true }))
    setAnalysisError((s) => ({ ...s, [m.id]: null }))
    try {
      const res = await fetch("/api/face/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: m.url }),
      })
      const data = await res.json()
      if (!res.ok) {
        setAnalysis((s) => ({ ...s, [m.id]: null }))
        setAnalysisError((s) => ({
          ...s,
          [m.id]: data?.error || "Face analysis failed",
        }))
      } else {
        // data = { faces: Face[] }
        setAnalysis((s) => ({ ...s, [m.id]: { faces: data?.faces || [] } }))
      }
    } catch (e: any) {
      setAnalysis((s) => ({ ...s, [m.id]: null }))
      setAnalysisError((s) => ({
        ...s,
        [m.id]: e?.message || "Unexpected error",
      }))
    } finally {
      setAnalyzing((s) => ({ ...s, [m.id]: false }))
    }
  }

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader>
        <CardTitle className="text-pretty">Attach Media to a Report</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="report">Report</Label>
          <Select onValueChange={setSelectedReport} value={selectedReport}>
            <SelectTrigger id="report" className="w-full">
              <SelectValue placeholder={reports?.length ? "Select one of your reports" : "No reports yet"} />
            </SelectTrigger>
            <SelectContent>
              {reports?.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.category || "Uncategorized"} — {new Date(r.created_at).toLocaleString()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="files">Media files (images/videos)</Label>
          <Input id="files" type="file" multiple accept="image/*,video/*" onChange={(e) => setFiles(e.target.files)} />
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleUpload} disabled={uploading || !selectedReport}>
            {uploading ? "Uploading..." : "Upload"}
          </Button>
          {status && <p className="text-sm text-muted-foreground">{status}</p>}
        </div>

        {media && media.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {media.map((m) => (
              <figure key={m.id} className="flex flex-col gap-2">
                {m.mime_type?.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.url || "/placeholder.svg?height=112&width=200&query=uploaded%20image%20preview"}
                    alt="Report media"
                    className="h-28 w-full object-cover rounded border"
                  />
                ) : (
                  <video
                    src={m.url}
                    className="h-28 w-full object-cover rounded border"
                    controls
                    aria-label="Report media video"
                  />
                )}
                <figcaption className="text-xs text-muted-foreground truncate">{m.mime_type}</figcaption>

                {m.mime_type?.startsWith("image/") && (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleAnalyze(m)}
                        disabled={!!analyzing[m.id]}
                        aria-disabled={!!analyzing[m.id]}
                      >
                        {analyzing[m.id] ? "Analyzing…" : "Analyze faces"}
                      </Button>
                      {analysisError[m.id] && <span className="text-xs text-red-600">{analysisError[m.id]}</span>}
                    </div>

                    {analysis[m.id]?.faces && (
                      <ul className="text-xs leading-5 text-muted-foreground border rounded p-2">
                        <li className="font-medium text-foreground">Detected faces: {analysis[m.id]!.faces.length}</li>
                        {analysis[m.id]!.faces.slice(0, 3).map((f, idx) => {
                          const top = topEmotion(f.faceAttributes?.emotion)
                          return (
                            <li key={f.faceId || idx} className="mt-1">
                              • Age: {f.faceAttributes?.age ?? "—"}; Gender: {f.faceAttributes?.gender ?? "—"}; Glasses:{" "}
                              {f.faceAttributes?.glasses ?? "—"}
                              {top ? `; Emotion: ${top.name}` : ""}
                            </li>
                          )
                        })}
                        {analysis[m.id]!.faces.length > 3 && <li className="mt-1 italic">(+ more)</li>}
                      </ul>
                    )}
                  </div>
                )}
              </figure>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export default MediaUploader
