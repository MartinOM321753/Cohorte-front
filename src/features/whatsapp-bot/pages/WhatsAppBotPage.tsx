import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
  return new Date(ts).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}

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
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm p-4">
        Sin conversaciones aun
      </div>
    )
  }
  return (
    <div className="divide-y overflow-y-auto h-full">
      {chats.map((c) => (
        <button
          key={c.jid}
          onClick={() => onSelect(c.jid)}
          className={`w-full text-left px-3 py-2.5 hover:bg-muted/50 transition-colors ${
            selectedJid === c.jid ? 'bg-muted' : ''
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-sm truncate">
              {c.name || c.jid.split('@')[0]}
            </span>
            <span className="text-xs text-muted-foreground shrink-0">
              {formatTime(c.lastTimestamp)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 mt-0.5">
            <span className="text-xs text-muted-foreground truncate">
              {c.lastMessage}
            </span>
            {c.unread > 0 && (
              <Badge variant="default" className="text-[10px] px-1.5 py-0 h-4 shrink-0">
                {c.unread}
              </Badge>
            )}
          </div>
          {c.state === 'HUMAN_TAKEOVER' && (
            <Badge variant="secondary" className="text-[10px] mt-1">
              Operador
            </Badge>
          )}
        </button>
      ))}
    </div>
  )
}

function MessageThread({
  messages,
}: {
  messages: StoredMessage[]
}) {
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  if (messages.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Sin mensajes
      </div>
    )
  }

  let lastDate = ''
  return (
    <div className="flex flex-col gap-1 overflow-y-auto p-3 h-full">
      {messages.map((m) => {
        const date = formatDate(m.timestamp)
        const showDate = date !== lastDate
        lastDate = date
        const isUser = m.from === 'user'
        const isHuman = m.from === 'human'
        return (
          <div key={m.id}>
            {showDate && (
              <div className="text-center text-xs text-muted-foreground my-2">{date}</div>
            )}
            <div className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-[75%] rounded-lg px-3 py-1.5 text-sm whitespace-pre-wrap ${
                  isUser
                    ? 'bg-muted text-foreground'
                    : isHuman
                      ? 'bg-blue-600 text-white'
                      : 'bg-primary text-primary-foreground'
                }`}
              >
                {isHuman && (
                  <span className="text-[10px] opacity-75 block mb-0.5">Operador</span>
                )}
                {m.text}
                <span className="text-[10px] opacity-60 ml-2">{formatTime(m.timestamp)}</span>
              </div>
            </div>
          </div>
        )
      })}
      <div ref={endRef} />
    </div>
  )
}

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
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    onSend(jid, text.trim())
    setText('')
  }
  return (
    <form onSubmit={handleSubmit} className="flex gap-2 p-2 border-t">
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Escriba un mensaje..."
        disabled={sending}
        className="flex-1"
      />
      <Button type="submit" disabled={!text.trim() || sending} size="sm">
        Enviar
      </Button>
    </form>
  )
}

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Bot de WhatsApp</h1>
          <p className="text-muted-foreground">
            Monitoreo, conversaciones y control del bot de atencion
          </p>
        </div>
        <div className="flex gap-2">
          {stats?.waConnected ? (
            <Button variant="destructive" size="sm" onClick={disconnectWa}>
              Desconectar WhatsApp
            </Button>
          ) : (
            <Button variant="outline" size="sm" onClick={reconnectWa}>
              Reconectar WhatsApp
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

      {stats && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Estado de conexion</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <div
                  className={`h-3 w-3 rounded-full ${
                    stats.waConnected ? 'bg-green-500' : 'bg-red-500'
                  }`}
                />
                <span className="text-lg font-semibold">
                  {stats.waConnected ? 'Conectado' : 'Desconectado'}
                </span>
              </div>
              {stats.waPhoneNumber && (
                <p className="text-sm text-muted-foreground mt-1">+{stats.waPhoneNumber}</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Mensajes recibidos</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-bold">{stats.messagesReceived}</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Mensajes enviados</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-bold">{stats.messagesSent}</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Tiempo activo</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-bold">{formatUptime(stats.startedAt)}</span>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Chat Panel */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Conversaciones</CardTitle>
          <CardDescription>
            Vea y responda mensajes de WhatsApp. Al responder, el bot se pausa automaticamente.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="flex border-t" style={{ height: 480 }}>
            <div className="w-72 border-r shrink-0 flex flex-col">
              <div className="px-3 py-2 border-b text-xs font-medium text-muted-foreground">
                {chats.length} conversacion{chats.length !== 1 ? 'es' : ''}
              </div>
              <ChatList chats={chats} selectedJid={selectedJid} onSelect={selectChat} />
            </div>
            <div className="flex-1 flex flex-col min-w-0">
              {selectedJid ? (
                <>
                  <div className="flex items-center justify-between px-3 py-2 border-b">
                    <div>
                      <span className="font-medium text-sm">
                        {selectedChat?.name || selectedJid.split('@')[0]}
                      </span>
                      {selectedChat?.state === 'HUMAN_TAKEOVER' && (
                        <Badge variant="secondary" className="ml-2 text-[10px]">
                          Operador activo
                        </Badge>
                      )}
                    </div>
                    {selectedChat?.state === 'HUMAN_TAKEOVER' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => releaseChat(selectedJid)}
                      >
                        Devolver al bot
                      </Button>
                    )}
                  </div>
                  <div className="flex-1 min-h-0">
                    <MessageThread messages={messages} />
                  </div>
                  <ReplyInput jid={selectedJid} onSend={sendMessage} sending={sending} />
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  Seleccione una conversacion
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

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
