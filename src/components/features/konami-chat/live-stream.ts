import { z } from "zod"

export type HistoryMessage = { speaker: "visitor" | "xander"; content: string }

const Source = z.object({
  id: z.string(),
  title: z.string(),
  heading: z.string().nullable(),
  url: z.string().nullish(),
  case_study_url: z.string().nullish(),
  repository_url: z.string().nullish(),
})

const Dialogue = z.object({ speaker: z.literal("xander"), content: z.string() })
const Reply = z.object({
  messages: z.tuple([Dialogue]),
  sources: z.array(Source),
  conversation_id: z.string().nullable(),
})

export type ChatSource = z.infer<typeof Source>

export async function requireChatResponse(response: Response) {
  if (response.ok) return
  const result = await response.json().catch(() => null)
  throw new Error(typeof result?.detail === "string" ? result.detail : "XanderLM is unavailable right now.")
}

export async function streamDialogue(response: Response, onDelta: (text: string) => void) {
  await requireChatResponse(response)
  if (!response.body) throw new Error("The reply stream could not be opened.")
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let pending = ""
  let streamed = ""
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      pending += decoder.decode(value, { stream: true })
      if (pending.length > 64 * 1024) throw new Error("The reply event was too large.")
      let end: RegExpExecArray | null
      while ((end = /\r?\n\r?\n/.exec(pending)) !== null) {
        const lines = pending.slice(0, end.index).split(/\r?\n/)
        pending = pending.slice(end.index + end[0].length)
        const event = lines.find(line => line.startsWith("event:"))?.slice(6).trim()
        const data = lines.filter(line => line.startsWith("data:")).map(line => line.slice(5).trimStart()).join("\n")
        if (event === "delta") {
          streamed += Dialogue.parse(JSON.parse(data)).content
          onDelta(streamed)
        } else if (event === "error") {
          const error = z.object({ detail: z.string() }).parse(JSON.parse(data))
          throw new Error(error.detail)
        } else if (event === "done") {
          const reply = Reply.parse(JSON.parse(data))
          if (!reply.messages[0].content.startsWith(streamed)) {
            throw new Error("The streamed reply differed from the final reply.")
          }
          return reply
        }
      }
    }
    throw new Error("The reply was interrupted. Try sending your message again.")
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
