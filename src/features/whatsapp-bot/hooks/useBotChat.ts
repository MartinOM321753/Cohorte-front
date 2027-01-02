import { useState, useEffect, useCallback, useRef } from 'react'

const BOT_BASE = import.meta.env.VITE_BOT_URL || '/bot-api'

export interface ChatSummary {
  jid: string
  phone: string
  name: string
  systemName?: string
  folio?: string
  lastMessage: string
  lastTimestamp: number
  unread: number
  state: string
}

export interface StoredMessage {
  id: string
  jid: string
  from: 'user' | 'bot' | 'human'
  text: string
  timestamp: number
  senderName?: string
}

export function useBotChat() {
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [selectedJid, setSelectedJid] = useState<string | null>(null)
  const [messages, setMessages] = useState<StoredMessage[]>([])
  const [sending, setSending] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  const fetchChats = useCallback(async () => {
    try {
      const res = await fetch(`${BOT_BASE}/api/bot/chats`)
      if (res.ok) setChats(await res.json())
    } catch {}
  }, [])

  const fetchMessages = useCallback(async (jid: string) => {
    try {
      const res = await fetch(`${BOT_BASE}/api/bot/chats/${encodeURIComponent(jid)}?limit=100`)
      if (res.ok) setMessages(await res.json())
    } catch {}
  }, [])

  const selectChat = useCallback((jid: string) => {
    setSelectedJid(jid)
    fetchMessages(jid)
  }, [fetchMessages])

  const sendMessage = useCallback(async (jid: string, text: string) => {
    setSending(true)
    try {
      await fetch(`${BOT_BASE}/api/bot/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jid, text }),
      })
      await fetchMessages(jid)
      await fetchChats()
    } finally {
      setSending(false)
    }
  }, [fetchMessages, fetchChats])

  const releaseChat = useCallback(async (jid: string) => {
    await fetch(`${BOT_BASE}/api/bot/release`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jid }),
    })
    await fetchChats()
  }, [fetchChats])

  const disconnectWa = useCallback(async () => {
    await fetch(`${BOT_BASE}/api/bot/wa-disconnect`, { method: 'POST' })
  }, [])

  const reconnectWa = useCallback(async () => {
    await fetch(`${BOT_BASE}/api/bot/wa-reconnect`, { method: 'POST' })
  }, [])

  // Poll chats every 3 seconds, messages of selected chat every 2 seconds
  useEffect(() => {
    fetchChats()
    pollRef.current = setInterval(() => {
      fetchChats()
      if (selectedJid) fetchMessages(selectedJid)
    }, 3000)
    return () => clearInterval(pollRef.current)
  }, [fetchChats, fetchMessages, selectedJid])

  return {
    chats,
    selectedJid,
    messages,
    sending,
    selectChat,
    sendMessage,
    releaseChat,
    disconnectWa,
    reconnectWa,
    refetchChats: fetchChats,
  }
}
