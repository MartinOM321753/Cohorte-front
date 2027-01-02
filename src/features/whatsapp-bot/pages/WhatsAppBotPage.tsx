import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useBotStats } from '../hooks/useBotStats'
import { useBotChat, type ChatSummary, type StoredMessage } from '../hooks/useBotChat'

function formatUptime(startedAt: string): string {
  const diff = Date.now() - new Date(startedAt).getTime()
  const hours = Math.floor(diff / 3_600_000)
  const minutes = Math.floor((diff % 3_600_000) / 60_000)
  if (hours > 24) {
    const days = Math.floor(hours / 24)
    return `${days}d ${hours % 24}h`
  }
  return `${hours}h ${minutes}m`
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })
}

function formatDate(ts: number): string {
  const today = new Date()
  const d = new Date(ts)
  if (d.toDateString() === today.toDateString()) return 'Hoy'
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (d.toDateString() === yesterday.toDateString()) return 'Ayer'
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: '2-digit' })
}

function UserAvatar({ name }: { name: string }) {
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('')
  return (
    <div className="w-10 h-10 rounded-full bg-emerald-700 text-white flex items-center justify-center text-sm font-medium shrink-0">
      {initials || '?'}
    </div>
  )
}

/* ── Chat list (WhatsApp-style sidebar) ─────────────────────────────── */

function ChatList({
  chats,
  selectedJid,
  onSelect,
}: {
  chats: ChatSummary[]
  selectedJid: string | null
  onSelect: (jid: string) => void
}) {
  if (chats.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm p-6 gap-2">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-40">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        Sin conversaciones
      </div>
    )
  }
  return (
    <div className="overflow-y-auto h-full">
      {chats.map((c) => {
        const displayName = c.systemName || c.name || c.phone || c.jid.split('@')[0]
        return (
          <button
            key={c.jid}
            onClick={() => onSelect(c.jid)}
            className={`w-full text-left px-3 py-3 flex gap-3 items-center border-b border-border/40 transition-colors ${
              selectedJid === c.jid
                ? 'bg-muted'
                : 'hover:bg-muted/50'
            }`}
          >
            <UserAvatar name={displayName} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-medium text-sm truncate block">{displayName}</span>
                  <span className="text-[11px] text-muted-foreground truncate block">
                    {c.phone}
                    {c.folio && <span className="ml-1.5 text-emerald-600">#{c.folio}</span>}
                    {c.systemName && c.name && c.name !== c.systemName && (
                      <span className="ml-1.5 italic">({c.name})</span>
                    )}
                  </span>
                </div>
                <span className={`text-[11px] shrink-0 ${c.unread > 0 ? 'text-emerald-600 font-medium' : 'text-muted-foreground'}`}>
                  {formatTime(c.lastTimestamp)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-0.5">
                <span className="text-xs text-muted-foreground truncate">
                  {c.state === 'HUMAN_TAKEOVER' && (
                    <span className="text-blue-500 font-medium">Operador: </span>
                  )}
                  {c.lastMessage}
                </span>
                {c.unread > 0 && (
                  <span className="bg-emerald-600 text-white text-[10px] font-medium rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1 shrink-0">
                    {c.unread}
                  </span>
                )}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}

/* ── Message bubbles (WhatsApp-style) ───────────────────────────────── */

function MessageThread({ messages }: { messages: StoredMessage[] }) {
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  if (messages.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground text-sm gap-2">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="opacity-40">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        Sin mensajes
      </div>
    )
  }

  let lastDate = ''
  return (
    <div
      className="flex flex-col gap-[2px] overflow-y-auto px-4 py-2 h-full"
      style={{
        backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'200\' height=\'200\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cdefs%3E%3Cpattern id=\'p\' width=\'40\' height=\'40\' patternUnits=\'userSpaceOnUse\'%3E%3Ccircle cx=\'20\' cy=\'20\' r=\'1\' fill=\'%23e5e7eb\' opacity=\'.3\'/%3E%3C/pattern%3E%3C/defs%3E%3Crect fill=\'url(%23p)\' width=\'200\' height=\'200\'/%3E%3C/svg%3E")',
        backgroundColor: 'hsl(var(--muted) / 0.3)',
      }}
    >
      {messages.map((m) => {
        const date = formatDate(m.timestamp)
        const showDate = date !== lastDate
        lastDate = date
        const isUser = m.from === 'user'
        const isHuman = m.from === 'human'
        const isOutgoing = !isUser // bot or human operator — both are "us"

        return (
          <div key={m.id}>
            {showDate && (
              <div className="flex justify-center my-2">
                <span className="bg-background/80 backdrop-blur text-muted-foreground text-[11px] px-3 py-1 rounded-md shadow-sm">
                  {date}
                </span>
              </div>
            )}
            <div className={`flex ${isOutgoing ? 'justify-end' : 'justify-start'} mb-[2px]`}>
              <div
                className={`relative max-w-[70%] rounded-lg px-3 py-1.5 text-[13px] leading-relaxed shadow-sm ${
                  isUser
                    ? 'bg-white dark:bg-zinc-800 text-foreground rounded-tl-none'
                    : isHuman
                      ? 'bg-blue-100 dark:bg-blue-900/40 text-foreground rounded-tr-none'
                      : 'bg-emerald-100 dark:bg-emerald-900/30 text-foreground rounded-tr-none'
                }`}
              >
                {isHuman && (
                  <span className="text-[10px] text-blue-600 dark:text-blue-400 font-medium block mb-0.5">
                    Operador
                  </span>
                )}
                <span className="whitespace-pre-wrap">{m.text}</span>
                <span className="text-[10px] text-muted-foreground ml-2 float-right mt-1">
                  {formatTime(m.timestamp)}
                </span>
              </div>
            </div>
          </div>
        )
      })}
      <div ref={endRef} />
    </div>
  )
}

/* ── Reply input (WhatsApp-style) ───────────────────────────────────── */

function ReplyInput({
  jid,
  onSend,
  sending,
}: {
  jid: string
  onSend: (jid: string, text: string) => void
  sending: boolean
}) {
  const [text, setText] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    onSend(jid, text.trim())
    setText('')
    inputRef.current?.focus()
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 px-3 py-2 bg-muted/40 border-t">
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Escriba un mensaje"
        disabled={sending}
        className="flex-1 bg-background rounded-full px-4 py-2 text-sm border border-border/50 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
      />
      <button
        type="submit"
        disabled={!text.trim() || sending}
        className="w-9 h-9 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-colors shrink-0"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
          <path d="M22 2L11 13" />
          <path d="M22 2L15 22L11 13L2 9L22 2Z" />
        </svg>
      </button>
    </form>
  )
}

/* ── Main page ──────────────────────────────────────────────────────── */

export default function WhatsAppBotPage() {
  const { stats, qr, error, loading } = useBotStats()
  const {
    chats,
    selectedJid,
    messages,
    sending,
    selectChat,
    sendMessage,
    releaseChat,
    disconnectWa,
    reconnectWa,
  } = useBotChat()

  const selectedChat = chats.find((c) => c.jid === selectedJid)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bot de WhatsApp</h1>
          <p className="text-muted-foreground text-sm">
            Panel de monitoreo y atencion
          </p>
        </div>
        <div className="flex gap-2">
          {stats?.waConnected ? (
            <Button variant="destructive" size="sm" onClick={disconnectWa}>
              Desconectar
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={reconnectWa}>
              Reconectar
            </Button>
          )}
        </div>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive text-sm">{error}</p>
            <p className="text-muted-foreground text-xs mt-1">
              Verifique que el contenedor del bot este en ejecucion.
            </p>
          </CardContent>
        </Card>
      )}

      {/* QR */}
      {qr?.qr && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Vincular WhatsApp</CardTitle>
            <CardDescription>
              Escanee este codigo QR desde WhatsApp &rarr; Dispositivos vinculados &rarr; Vincular un dispositivo
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <div className="bg-white p-4 rounded-lg">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(qr.qr)}`}
                alt="Codigo QR de WhatsApp"
                className="w-64 h-64"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      {stats && (
        <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-3 rounded-lg border px-4 py-3">
            <div className={`h-2.5 w-2.5 rounded-full ${stats.waConnected ? 'bg-emerald-500' : 'bg-red-500'}`} />
            <div>
              <p className="text-xs text-muted-foreground">Conexion</p>
              <p className="text-sm font-medium">
                {stats.waConnected ? 'En linea' : 'Desconectado'}
                {stats.waPhoneNumber && <span className="text-muted-foreground font-normal ml-1">+{stats.waPhoneNumber}</span>}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground">Recibidos</p>
              <p className="text-sm font-semibold">{stats.messagesReceived}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground">Enviados</p>
              <p className="text-sm font-semibold">{stats.messagesSent}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border px-4 py-3">
            <div>
              <p className="text-xs text-muted-foreground">Activo</p>
              <p className="text-sm font-semibold">{formatUptime(stats.startedAt)}</p>
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp-style chat panel */}
      <div className="rounded-lg border overflow-hidden shadow-sm" style={{ height: 560 }}>
        <div className="flex h-full">
          {/* Sidebar */}
          <div className="w-80 border-r flex flex-col bg-background shrink-0">
            <div className="px-4 py-3 border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm">Chats</h2>
                <span className="text-xs text-muted-foreground">
                  {chats.length}
                </span>
              </div>
            </div>
            <ChatList chats={chats} selectedJid={selectedJid} onSelect={selectChat} />
          </div>

          {/* Chat area */}
          <div className="flex-1 flex flex-col min-w-0 bg-background">
            {selectedJid ? (
              <>
                {/* Chat header */}
                <div className="flex items-center justify-between px-4 py-2.5 border-b bg-muted/30">
                  <div className="flex items-center gap-3">
                    <UserAvatar name={selectedChat?.systemName || selectedChat?.name || selectedJid.split('@')[0]} />
                    <div>
                      <p className="font-medium text-sm">
                        {selectedChat?.systemName || selectedChat?.name || selectedChat?.phone || selectedJid.split('@')[0]}
                        {selectedChat?.folio && (
                          <span className="text-emerald-600 font-normal text-xs ml-2">#{selectedChat.folio}</span>
                        )}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {selectedChat?.phone}
                        {selectedChat?.systemName && selectedChat?.name && selectedChat.name !== selectedChat.systemName && (
                          <span className="ml-1.5">· WA: {selectedChat.name}</span>
                        )}
                        <span className="ml-1.5">· {selectedChat?.state === 'HUMAN_TAKEOVER'
                          ? 'Atendido por operador'
                          : 'Atendido por bot'}</span>
                      </p>
                    </div>
                  </div>
                  {selectedChat?.state === 'HUMAN_TAKEOVER' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => releaseChat(selectedJid)}
                      className="text-xs"
                    >
                      Devolver al bot
                    </Button>
                  )}
                </div>

                {/* Messages */}
                <div className="flex-1 min-h-0">
                  <MessageThread messages={messages} />
                </div>

                {/* Reply */}
                <ReplyInput jid={selectedJid} onSend={sendMessage} sending={sending} />
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground gap-3">
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="opacity-30">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <p className="text-sm">Seleccione una conversacion para comenzar</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {loading && !stats && (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            Conectando con el bot...
          </CardContent>
        </Card>
      )}
    </div>
  )
}
