import { useState, useEffect, useCallback } from 'react'

interface BotStats {
  startedAt: string
  messagesReceived: number
  messagesSent: number
  activeConversations: number
  waConnected: boolean
  waPhoneNumber?: string
  qrPending?: boolean
}

interface QRData {
  qr: string | null
  connected: boolean
  phone?: string
}

const BOT_BASE = import.meta.env.VITE_BOT_URL || '/bot-api'

export function useBotStats(pollInterval = 5000) {
  const [stats, setStats] = useState<BotStats | null>(null)
  const [qr, setQr] = useState<QRData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${BOT_BASE}/api/bot/stats`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: BotStats = await res.json()
      setStats(data)
      setError(null)
    } catch (err: any) {
      setError('No se pudo conectar con el bot de WhatsApp')
      setStats(null)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchQR = useCallback(async () => {
    try {
      const res = await fetch(`${BOT_BASE}/api/bot/qr`)
      if (!res.ok) return
      const data: QRData = await res.json()
      setQr(data)
    } catch {
      // silently ignore
    }
  }, [])

  useEffect(() => {
    fetchStats()
    fetchQR()
    const interval = setInterval(() => {
      fetchStats()
      fetchQR()
    }, pollInterval)
    return () => clearInterval(interval)
  }, [fetchStats, fetchQR, pollInterval])

  return { stats, qr, error, loading, refetch: fetchStats }
}
