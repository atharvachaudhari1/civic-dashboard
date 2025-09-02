import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"
import twilio from "twilio"
import { createAdminClient } from "@/lib/supabase/admin"

// Utility to read form-urlencoded into a plain object
async function readFormParams(req: NextRequest): Promise<Record<string, string>> {
  const form = await req.formData()
  const params: Record<string, string> = {}
  for (const [k, v] of form.entries()) {
    if (typeof v === "string") params[k] = v
  }
  return params
}

export async function POST(req: NextRequest) {
  const authToken = process.env.TWILIO_AUTH_TOKEN
  if (!authToken) {
    return NextResponse.json({ error: "TWILIO_AUTH_TOKEN is not configured" }, { status: 500 })
  }

  const signature = req.headers.get("x-twilio-signature") || req.headers.get("X-Twilio-Signature") || ""
  const url = req.url

  // Parse form-encoded body
  const params = await readFormParams(req)

  // Verify signature (reject if invalid)
  const valid = twilio.validateRequest(authToken, signature, url, params)
  if (!valid) {
    return NextResponse.json({ error: "Invalid Twilio signature" }, { status: 403 })
  }

  // Extract fields commonly sent by Twilio
  const from = params.From || ""
  const body = params.Body || ""
  // Optional geolocation if you parse or enrich; Twilio doesn't include lat/lng by default
  const latitude = params.Latitude ? Number(params.Latitude) : null
  const longitude = params.Longitude ? Number(params.Longitude) : null

  // Create a report using service role (bypasses RLS)
  const supabase = createAdminClient()
  const title = body ? body.slice(0, 80) : `SMS from ${from}`
  const description = body || null

  const { error } = await supabase.from("reports").insert([
    {
      user_id: null, // anonymous inbound SMS
      title,
      description,
      category: "other",
      latitude,
      longitude,
      status: "open",
    },
  ])

  if (error) {
    // Return TwiML with a friendly error message to the sender (optional)
    const errorXml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>We could not record your report at this time.</Message></Response>`
    return new NextResponse(errorXml, { status: 200, headers: { "Content-Type": "text/xml" } })
  }

  // Respond with a simple TwiML acknowledgement
  const responseXml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>Thanks! Your report has been received.</Message></Response>`
  return new NextResponse(responseXml, { status: 200, headers: { "Content-Type": "text/xml" } })
}

export async function GET() {
  // Twilio will POST here. Provide a health response for manual checks.
  return NextResponse.json({ ok: true, message: "Twilio SMS endpoint ready" })
}
