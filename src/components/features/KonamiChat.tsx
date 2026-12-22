"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { emitAchievementEvent } from "@/lib/achievements"
import {
  requireChatResponse,
  streamDialogue,
  type ChatSource,
  type HistoryMessage,
} from "./konami-chat/live-stream"

const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
]
const EXAMPLES = [
  "What got Xander into programming?",
  "What’s something you’re proud of building?",
  "Tell me about the SSH portfolio.",
  "What did Xander work on during his internship?",
]
const API = "/api/xanderlm"
const MAX_MESSAGE_LENGTH = 800

type Message = HistoryMessage & { sources?: ChatSource[] }

function sourceLink(source: ChatSource) {
  return [source.case_study_url, source.url, source.repository_url]
    .find(url => url && /^https?:\/\//i.test(url))
}

export function KonamiChat() {
  const [active, setActive] = useState(false)
  const [warming, setWarming] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState("")
  const [pending, setPending] = useState<string | null>(null)
  const [partial, setPartial] = useState("")
  const [error, setError] = useState("")
  const bufferRef = useRef<string[]>([])
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const conversationRef = useRef<string | null>(null)
  const wakeRef = useRef<Promise<void> | null>(null)
  const sendRef = useRef<AbortController | null>(null)

  function close() {
    sendRef.current?.abort()
    sendRef.current = null
    conversationRef.current = null
    setActive(false)
    setMessages([])
    setDraft("")
    setPending(null)
    setPartial("")
    setError("")
    setWarming(true)
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (active) {
        if (event.key === "Escape") close()
        return
      }
      bufferRef.current = [...bufferRef.current, event.key.toLowerCase()].slice(-KONAMI.length)
      if (bufferRef.current.join(",") === KONAMI.join(",").toLowerCase()) {
        event.preventDefault()
        bufferRef.current = []
        setActive(true)
        emitAchievementEvent("konami_activated")
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [active])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    wakeRef.current = fetch(API + "/wake", { method: "POST", signal: controller.signal })
      .then(requireChatResponse)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted && !sendRef.current) {
          setError(cause instanceof Error ? cause.message : "XanderLM could not wake up.")
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setWarming(false)
      })
    return () => {
      controller.abort()
      wakeRef.current = null
      sendRef.current?.abort()
    }
  }, [active])

  useEffect(() => {
    if (!active) return
    const previousFocus = document.activeElement
    const { body, documentElement } = document
    const previousBodyOverflow = body.style.overflow
    const previousHtmlOverflow = documentElement.style.overflow
    const previousBodyOverscroll = body.style.overscrollBehavior
    const previousHtmlOverscroll = documentElement.style.overscrollBehavior
    body.style.overflow = documentElement.style.overflow = "hidden"
    body.style.overscrollBehavior = documentElement.style.overscrollBehavior = "none"
    inputRef.current?.focus()
    window.dispatchEvent(new CustomEvent("konami-chat-toggle", { detail: { active: true } }))
    return () => {
      body.style.overflow = previousBodyOverflow
      documentElement.style.overflow = previousHtmlOverflow
      body.style.overscrollBehavior = previousBodyOverscroll
      documentElement.style.overscrollBehavior = previousHtmlOverscroll
      window.dispatchEvent(new CustomEvent("konami-chat-toggle", { detail: { active: false } }))
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [active])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" })
  }, [messages, pending, partial])

  async function send(event: FormEvent) {
    event.preventDefault()
    const question = draft.trim()
    if (!question || sendRef.current) return

    const controller = new AbortController()
    sendRef.current = controller
    setError("")
    setDraft("")
    setPending(question)
    try {
      await wakeRef.current
      if (controller.signal.aborted) return
      const conversationId = conversationRef.current ?? crypto.randomUUID()
      const response = await fetch(API + "/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: question,
          history: messages.slice(-6).map(({ speaker, content }) => ({ speaker, content })),
          conversation_id: conversationId,
        }),
      })
      const reply = await streamDialogue(response, text => {
        if (!controller.signal.aborted) setPartial(text)
      })
      if (controller.signal.aborted) return
      conversationRef.current = reply.conversation_id ?? conversationId
      setMessages(previous => [
        ...previous,
        { speaker: "visitor", content: question },
        { ...reply.messages[0], sources: reply.sources },
      ])
    } catch (cause) {
      if (!controller.signal.aborted) {
        setDraft(draft)
        setError(cause instanceof Error ? cause.message : "XanderLM could not reply.")
      }
    } finally {
      if (sendRef.current === controller) {
        sendRef.current = null
        setPending(null)
        setPartial("")
      }
    }
  }

  if (!active) return null

  const shownMessages: Message[] = pending === null ? messages : [
    ...messages,
    { speaker: "visitor", content: pending },
    ...(partial ? [{ speaker: "xander" as const, content: partial }] : []),
  ]

  return (
    <div className="konami-chat-overlay fixed inset-0 z-[9999] grid place-items-center bg-[var(--chat-overlay)] p-3 backdrop-blur-md sm:p-8">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="xanderlm-title"
        aria-describedby="xanderlm-disclaimer"
        onKeyDown={event => {
          if (event.key !== "Tab") return
          const controls = event.currentTarget.querySelectorAll<HTMLElement>(
            "a[href], button:not([disabled]), textarea",
          )
          const first = controls[0]
          const last = controls[controls.length - 1]
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault()
            first?.focus()
          }
        }}
        className="konami-chat-panel flex h-[min(760px,90dvh)] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-border bg-background text-foreground"
      >
        <header className="flex items-center justify-between gap-4 border-b border-border px-5 py-4 sm:px-7">
          <div className="flex items-center gap-3">
            <span aria-hidden="true" className="grid size-10 place-items-center rounded-full border border-border font-serif">X</span>
            <h2 id="xanderlm-title" className="text-sm font-semibold">XanderLM</h2>
          </div>
          <button type="button" onClick={close} className="px-2 text-2xl leading-none" aria-label="Close chat">×</button>
        </header>

        <div data-lenis-prevent className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
          {messages.length === 0 && pending === null && (
            <div className="m-auto w-full max-w-xl">
              <p className="font-serif text-3xl sm:text-4xl">oh… you found me.</p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                I’m XanderLM, Xander’s AI counterpart. Ask me about his projects, how he got into tech, or whatever you’re curious about.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {EXAMPLES.map(question => (
                  <button
                    key={question}
                    type="button"
                    className="rounded-sm border border-border px-3 py-2.5 text-left text-sm hover:border-primary"
                    onClick={() => {
                      setDraft(question)
                      inputRef.current?.focus()
                    }}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          )}

          {shownMessages.map((message, index) => (
            <div key={index} className={message.speaker === "visitor" ? "self-end" : "self-start"}>
              <p className={
                "max-w-xl whitespace-pre-wrap break-words rounded-sm border border-border px-4 py-3 text-sm leading-relaxed " +
                (message.speaker === "visitor" ? "bg-muted" : "bg-card")
              }>
                {message.content}
              </p>
              {!!message.sources?.length && (
                <ul aria-label="Sources" className="mt-2 space-y-1 px-1 text-xs text-muted-foreground">
                  {message.sources.map(source => {
                    const href = sourceLink(source)
                    const label = source.heading && source.heading !== source.title
                      ? source.title + " · " + source.heading
                      : source.title
                    return (
                      <li key={source.id}>
                        {href ? <a href={href} target="_blank" rel="noopener noreferrer" className="underline">{label}</a> : label}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          ))}
          {pending !== null && !partial && (
            <div role="status" className="flex min-h-11 items-center gap-1 self-start rounded-sm rounded-tl-none border border-border bg-card px-4">
              <span className="sr-only">XanderLM is replying</span>
              <span aria-hidden="true" className="konami-chat-dot" />
              <span aria-hidden="true" className="konami-chat-dot" />
              <span aria-hidden="true" className="konami-chat-dot" />
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={send} className="border-t border-border px-5 py-3 sm:px-7">
          {error ? (
            <p role="alert" className="mb-2 text-sm text-muted-foreground">{error}</p>
          ) : warming && (
            <p role="status" className="mb-2 text-xs text-muted-foreground">
              Waking up XanderLM…
            </p>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={draft}
              onChange={event => setDraft(event.target.value)}
              onKeyDown={event => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              readOnly={pending !== null}
              maxLength={MAX_MESSAGE_LENGTH}
              rows={2}
              aria-label="Message to XanderLM"
              placeholder="Ask me something…"
              className="min-w-0 flex-1 resize-none rounded-sm border border-border bg-background px-3 py-2 text-sm"
            />
            <button type="submit" disabled={!draft.trim() || pending !== null} className="rounded-sm border border-border px-4 py-2 text-sm disabled:opacity-50">
              Send
            </button>
          </div>
          <p id="xanderlm-disclaimer" className="mt-2 text-xs leading-relaxed text-muted-foreground">
            XanderLM can get things wrong. It runs on a Raspberry Pi 5, so replies can take a while. Please be patient :)
          </p>
        </form>
      </section>
      <style>{`
        @keyframes konami-chat-fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes konami-chat-slide-up {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes konami-chat-typing {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.4; }
          30% { transform: translateY(-4px); opacity: 1; }
        }
        .konami-chat-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--muted-foreground);
        }
        @media (prefers-reduced-motion: no-preference) {
          .konami-chat-overlay { animation: konami-chat-fade-in 200ms ease both; }
          .konami-chat-panel { animation: konami-chat-slide-up 300ms cubic-bezier(0.22, 1, 0.36, 1) both; }
          .konami-chat-dot { animation: konami-chat-typing 1.2s ease-in-out infinite; }
          .konami-chat-dot:nth-of-type(3) { animation-delay: 180ms; }
          .konami-chat-dot:nth-of-type(4) { animation-delay: 360ms; }
        }
      `}</style>
    </div>
  )
}
