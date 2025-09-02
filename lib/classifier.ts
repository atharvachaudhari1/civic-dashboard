// Simple report classifier with heuristic rules and optional AI SDK fallback.
// Uses 3-5 categories; adjust as needed.

export type Classification = {
  category: string
  confidence: number // 0..1
  method: "heuristic" | "ai"
}

const RULES: Array<{ category: string; keywords: string[] }> = [
  {
    category: "medical",
    keywords: ["injury", "injured", "ambulance", "doctor", "hospital", "bleeding", "unconscious"],
  },
  { category: "fire", keywords: ["fire", "smoke", "flames", "burning", "wildfire"] },
  { category: "crime", keywords: ["theft", "robbery", "assault", "gunshot", "vandalism", "crime"] },
  {
    category: "infrastructure",
    keywords: ["road", "bridge", "power", "water", "electricity", "downed", "pipe", "sewer"],
  },
  { category: "weather", keywords: ["flood", "storm", "hurricane", "tornado", "rain", "hail", "snow"] },
]

export function classifyHeuristic(text: string): Classification | null {
  const t = (text || "").toLowerCase()
  if (!t.trim()) return null

  let best: { category: string; score: number } | null = null
  for (const rule of RULES) {
    let score = 0
    for (const kw of rule.keywords) {
      if (t.includes(kw)) score += 1
    }
    if (!best || score > best.score) best = { category: rule.category, score }
  }
  if (!best || best.score === 0) return null
  // Normalize confidence: min 0.3, up to 0.9 by match count
  const conf = Math.min(0.3 + best.score * 0.2, 0.9)
  return { category: best.category, confidence: conf, method: "heuristic" }
}

// Optional AI fallback via Vercel AI SDK if a supported key is present.
// We keep this optional so the app runs without AI integrations.
export async function classifyWithAI(text: string): Promise<Classification | null> {
  try {
    // Lazy import to avoid bundling when not used
    const { generateText } = await import("ai")
    // Try xAI first (Grok), then Groq; skip if no keys present.
    let provider: any = null
    let model: any = null

    if (process.env.XAI_API_KEY) {
      const { xai } = await import("@ai-sdk/xai")
      provider = xai
      model = xai("grok-4")
    } else if (process.env.GROQ_API_KEY) {
      const { groq } = await import("@ai-sdk/groq")
      provider = groq
      model = groq("llama-3.1-8b-instant")
    } else {
      return null
    }

    const prompt = `
You are a classifier for emergency/civic incident reports.
Return a JSON object with fields: category (one of: medical, fire, crime, infrastructure, weather, other) and confidence (0..1).
Text: """${text}"""
Output JSON only.`.trim()

    const { text: out } = await generateText({ model, prompt })
    const parsed = safeParseJSON(out)
    if (!parsed || !parsed.category) return null

    const category = String(parsed.category).toLowerCase()
    const confidence = Math.max(0, Math.min(Number(parsed.confidence ?? 0.6), 1))
    const allowed = new Set(["medical", "fire", "crime", "infrastructure", "weather", "other"])
    return {
      category: allowed.has(category) ? category : "other",
      confidence,
      method: "ai",
    }
  } catch {
    return null
  }
}

function safeParseJSON(s: string): any | null {
  try {
    return JSON.parse(s)
  } catch {
    // Try to extract JSON object if model wrapped it
    const m = s.match(/\{[\s\S]*\}/)
    if (!m) return null
    try {
      return JSON.parse(m[0])
    } catch {
      return null
    }
  }
}
