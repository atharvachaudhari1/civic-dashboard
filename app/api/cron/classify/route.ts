import { type NextRequest, NextResponse } from "next/server"
import { classifyHeuristic, classifyWithAI } from "@/lib/classifier"
import { createAdminClient } from "@/lib/supabase/admin"

function isAuthorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const auth = req.headers.get("authorization") || ""
  // Support "Bearer <token>" or "x-cron-secret" header
  if (auth.startsWith("Bearer ") && auth.slice(7) === secret) return true
  const alt = req.headers.get("x-cron-secret")
  return alt === secret
}

function createAdminClientLocal() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")
  }
  // Admin client to bypass RLS for background jobs
  return createAdminClient()
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const supabase = createAdminClientLocal()

  // Fetch a batch of recent uncategorized reports
  const { data: reports, error } = await supabase
    .from("reports")
    .select("id, description, category")
    .is("category", null)
    .order("created_at", { ascending: false })
    .limit(50)

  if (error) {
    return NextResponse.json({ error: "DB error", details: error.message }, { status: 500 })
  }

  const updates: Array<{ id: string; category: string; confidence: number; method: string }> = []

  for (const r of reports || []) {
    const text = (r.description as string) || ""
    // Heuristic first
    let cls = classifyHeuristic(text)
    // Optional AI fallback if heuristics failed
    if (!cls) {
      cls = await classifyWithAI(text)
    }
    if (!cls) continue
    updates.push({ id: r.id as string, category: cls.category, confidence: cls.confidence, method: cls.method })
  }

  // Apply updates
  let updated = 0
  for (const u of updates) {
    const { error: upErr } = await supabase.from("reports").update({ category: u.category }).eq("id", u.id)
    if (!upErr) updated += 1
  }

  return NextResponse.json({ scanned: (reports || []).length, updated, details: updates })
}

export async function GET(req: NextRequest) {
  // Optional GET for manual trigger/testing
  return POST(req)
}
