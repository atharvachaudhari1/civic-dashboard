import { type NextRequest, NextResponse } from "next/server"

export async function POST(req: NextRequest) {
  try {
    const { imageUrl } = await req.json()
    if (!imageUrl) {
      return NextResponse.json({ error: "imageUrl is required" }, { status: 400 })
    }

    const endpoint = process.env.AZURE_FACE_ENDPOINT
    const key = process.env.AZURE_FACE_KEY

    if (!endpoint || !key) {
      return NextResponse.json(
        { error: "Face analysis not configured", details: "Set AZURE_FACE_ENDPOINT and AZURE_FACE_KEY" },
        { status: 501 },
      )
    }

    // See: https://learn.microsoft.com/azure/cognitive-services/face/ (Detect API)
    const url = `${endpoint}/face/v1.0/detect?returnFaceId=true&returnFaceAttributes=age,gender,emotion,glasses,facialHair`
    const resp = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": key,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: imageUrl }),
    })

    if (!resp.ok) {
      const t = await resp.text()
      return NextResponse.json({ error: "Azure Face error", details: t }, { status: 502 })
    }

    const data = await resp.json()
    return NextResponse.json({ faces: data })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Unexpected error" }, { status: 500 })
  }
}
