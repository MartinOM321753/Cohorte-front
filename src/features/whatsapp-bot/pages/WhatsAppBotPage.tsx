import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useBotStats } from '../hooks/useBotStats'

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

export default function WhatsAppBotPage() {
  const { stats, qr, error, loading } = useBotStats()

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Bot de WhatsApp</h1>
        <p className="text-muted-foreground">
          Monitoreo y estado del bot de atención por WhatsApp
        </p>
      </div>

      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-destructive text-sm">{error}</p>
            <p className="text-muted-foreground text-xs mt-1">
              Verifique que el contenedor del bot esté en ejecución.
            </p>
          </CardContent>
        </Card>
      )}

      {/* QR Code Section */}
      {qr?.qr && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Vincular WhatsApp</CardTitle>
            <CardDescription>
              Escanee este código QR desde WhatsApp → Dispositivos vinculados → Vincular un dispositivo
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <div className="bg-white p-4 rounded-lg">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=256x256&data=${encodeURIComponent(qr.qr)}`}
                alt="Código QR de WhatsApp"
                className="w-64 h-64"
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      {stats && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Estado de conexión</CardDescription>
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
                <p className="text-sm text-muted-foreground mt-1">
                  +{stats.waPhoneNumber}
                </p>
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
              <CardDescription>Conversaciones activas</CardDescription>
            </CardHeader>
            <CardContent>
              <span className="text-2xl font-bold">{stats.activeConversations}</span>
            </CardContent>
          </Card>
        </div>
      )}

      {stats && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Información del bot</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Tiempo activo</dt>
                <dd className="font-medium">{formatUptime(stats.startedAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Iniciado</dt>
                <dd className="font-medium">
                  {new Date(stats.startedAt).toLocaleString('es-MX')}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">WhatsApp</dt>
                <dd>
                  <Badge variant={stats.waConnected ? 'default' : 'destructive'}>
                    {stats.waConnected ? 'En línea' : 'Fuera de línea'}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Número</dt>
                <dd className="font-medium">
                  {stats.waPhoneNumber ? `+${stats.waPhoneNumber}` : 'Sin vincular'}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}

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
