import { isIP } from "node:net"

const LOCAL_API = "http://127.0.0.1:8000"
const BODY_LIMIT = 24 * 1024

async function boundedBody(request: Request) {
  const reader = request.body?.getReader()
  if (!reader) return ""
  const decoder = new TextDecoder()
  let bytes = 0
  let text = ""
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    bytes += value.byteLength
    if (bytes > BODY_LIMIT) {
      await reader.cancel()
      return null
    }
    text += decoder.decode(value, { stream: true })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ action: string }> },
) {
  const { action } = await params
  if (process.env.XANDERLM_WEB_CHAT !== "1" || !["wake", "stream"].includes(action)) {
    return Response.json({ detail: "XanderLM is offline right now." }, { status: 404 })
  }

  const origin = request.headers.get("origin")
  const host = request.headers.get("host")
  if (!origin || !host || !["https://" + host, "http://" + host].includes(origin)) {
    return Response.json({ detail: "Please open the chat from the portfolio." }, { status: 403 })
  }

  // In production, Nginx overwrites this header and Next must only listen on loopback.
  const visitor = request.headers.get("x-real-ip") ||
    (process.env.NODE_ENV === "development" ? "127.0.0.1" : "")
  if (!isIP(visitor)) {
    return Response.json({ detail: "XanderLM is unavailable right now." }, { status: 503 })
  }

  const body = action === "stream" ? await boundedBody(request) : undefined
  if (body === null) {
    return Response.json({ detail: "This conversation is too long." }, { status: 413 })
  }
  try {
    const upstream = await fetch(LOCAL_API + "/api/portfolio-chat/" + action, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-XanderLM-Visitor": visitor },
      body,
      cache: "no-store",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(210_000)]),
    })
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "no-store, no-transform",
        "X-Accel-Buffering": "no",
      },
    })
  } catch {
    return Response.json({ detail: "XanderLM is unavailable right now." }, { status: 503 })
  }
}
