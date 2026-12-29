import { useCallback, useMemo, useRef, useState } from 'react'
import {
  AlertCircle, Camera, Check, ChevronDown, ChevronUp, FlaskConical,
  HandHelping, Keyboard, Loader2, PackageCheck, ScanLine, Search,
  Send, Trash2, User, X,
} from 'lucide-react'
import { toast } from 'sonner'

import type { MuestraEscaneadaDTO } from '../api/biobanco.api'
import type { DestinatarioEntrega, EstadoMuestra } from '@/types/api'
import { useAuthStore } from '@/stores/authStore'
import { useBuscarMuestraPorEtiqueta } from '../hooks/useBiobanco'
import { useGetDestinatariosEntrega, useEntregarMuestras } from '../hooks/useEntregas'
import { useLectorCodigos } from '../hooks/useLectorCodigos'
import { EscanearEtiquetaModal } from './EscanearEtiquetaModal'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const ESTADOS_ENTREGABLES: EstadoMuestra[] = ['SIN_POSICION', 'EN_BIOBANCO']

function labelEstado(e: EstadoMuestra | null | undefined): string {
  switch (e) {
    case 'PRESTADA': return 'en préstamo a otra institución'
    case 'ENTREGADA': return 'ya entregada a un colaborador'
    case 'CONSUMIDA': return 'consumida (ya no existe físicamente)'
    case 'BAJA': return 'dada de baja'
    default: return 'en un estado no válido para entrega'
  }
}

type Phase = 'scanning' | 'confirm'

interface QueueItem {
  dto: MuestraEscaneadaDTO
  error?: string
}

export function EntregaRapidaTab() {
  const user = useAuthStore(s => s.user)
  const buscarMuestra = useBuscarMuestraPorEtiqueta()
  const { data: destinatarios = [], isLoading: loadingDestinatarios } = useGetDestinatariosEntrega()
  const entregarMuestras = useEntregarMuestras()

  const [phase, setPhase] = useState<Phase>('scanning')
  const [queue, setQueue] = useState<QueueItem[]>([])
  const [codigoManual, setCodigoManual] = useState('')
  const [escanerAbierto, setEscanerAbierto] = useState(false)
  const [errorBusqueda, setErrorBusqueda] = useState<string | null>(null)
  const scanRef = useRef<HTMLInputElement>(null)

  // ── Destinatario ──────────────────────────────────────────────────────────
  const [destinatarioId, setDestinatarioId] = useState<number | null>(null)
  const [destinatarioTipo, setDestinatarioTipo] = useState<'COLABORADOR' | 'USUARIO' | null>(null)
  const [buscarDestinatario, setBuscarDestinatario] = useState('')
  const [showDestinatarios, setShowDestinatarios] = useState(false)

  const destinatariosFiltrados = useMemo(() => {
    if (!buscarDestinatario.trim()) return destinatarios
    const q = buscarDestinatario.toLowerCase()
    return destinatarios.filter(d =>
      d.nombreCompleto.toLowerCase().includes(q)
      || (d.detalle && d.detalle.toLowerCase().includes(q)),
    )
  }, [destinatarios, buscarDestinatario])

  const destinatarioSeleccionado = useMemo(
    () => destinatarios.find(d => d.id === destinatarioId && d.tipo === destinatarioTipo) ?? null,
    [destinatarios, destinatarioId, destinatarioTipo],
  )

  function seleccionarDestinatario(d: DestinatarioEntrega) {
    setDestinatarioId(d.id)
    setDestinatarioTipo(d.tipo)
    setShowDestinatarios(false)
    setBuscarDestinatario('')
  }

  // ── Motivo / observaciones ────────────────────────────────────────────────
  const [motivo, setMotivo] = useState('')
  const [observaciones, setObservaciones] = useState('')
  const [showObservaciones, setShowObservaciones] = useState(false)

  // ── Validation helpers ────────────────────────────────────────────────────
  function validarMuestra(dto: MuestraEscaneadaDTO): string | undefined {
    const m = dto.muestra
    if (m.valor <= 0) return 'No tiene volumen (0) — no se puede entregar.'
    const estado = m.estadoMuestra
    if (estado && !ESTADOS_ENTREGABLES.includes(estado)) {
      return `La muestra está ${labelEstado(estado)}.`
    }
    return undefined
  }

  // ── Scanner ───────────────────────────────────────────────────────────────
  const handleCodigo = useCallback(async (codigo: string) => {
    setErrorBusqueda(null)
    try {
      const res = await buscarMuestra.mutateAsync(codigo)
      setQueue(prev => {
        if (prev.some(q => q.dto.muestra.id === res.muestra.id)) {
          toast.info('Esta muestra ya está en la lista.')
          return prev
        }
        const error = validarMuestra(res)
        if (error) {
          toast.warning(`${res.muestra.etiqueta}: ${error}`)
        } else {
          toast.success(`${res.muestra.etiqueta} agregada`)
        }
        return [...prev, { dto: res, error }]
      })
      setCodigoManual('')
    } catch (err: any) {
      setErrorBusqueda(err?.response?.data?.message ?? 'No se encontró la muestra.')
    }
  }, [buscarMuestra]) // eslint-disable-line react-hooks/exhaustive-deps

  useLectorCodigos({ onLectura: handleCodigo, activo: phase === 'scanning' && !escanerAbierto })

  // ── Queue helpers ─────────────────────────────────────────────────────────
  const muestrasValidas = useMemo(() => queue.filter(q => !q.error), [queue])
  const muestrasConError = useMemo(() => queue.filter(q => !!q.error), [queue])

  function quitarDeLista(id: number) {
    setQueue(prev => prev.filter(q => q.dto.muestra.id !== id))
  }

  // ── Submit ────────────────────────────────────────────────────────────────
  const puedeEnviar = muestrasValidas.length > 0
    && destinatarioSeleccionado !== null
    && motivo.trim().length > 0

  async function confirmarEntrega() {
    if (!puedeEnviar || !user?.uuid || !destinatarioSeleccionado) return
    try {
      await entregarMuestras.mutateAsync({
        idsMuestras: muestrasValidas.map(q => q.dto.muestra.id),
        idColaborador: destinatarioSeleccionado.tipo === 'COLABORADOR' ? destinatarioSeleccionado.id : undefined,
        idUsuario: destinatarioSeleccionado.tipo === 'USUARIO' ? destinatarioSeleccionado.id : undefined,
        uuidEntrega: user.uuid,
        motivo: motivo.trim(),
        observaciones: observaciones.trim() || undefined,
      })
      resetAll()
    } catch { /* hook shows toast */ }
  }

  function resetAll() {
    setPhase('scanning')
    setQueue([])
    setDestinatarioId(null)
    setDestinatarioTipo(null)
    setMotivo('')
    setObservaciones('')
    setErrorBusqueda(null)
    setTimeout(() => scanRef.current?.focus(), 200)
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="@container flex flex-col h-full">
      <div className="flex-1 overflow-auto">

        {/* ═══════════ PHASE: SCANNING ═══════════ */}
        {phase === 'scanning' && (
          <div className="mx-auto max-w-2xl space-y-4 p-4 animate-in fade-in duration-300">
            <div className="text-center space-y-1">
              <h2 className="text-xl font-semibold flex items-center justify-center gap-2">
                <HandHelping className="h-5 w-5 text-primary" />
                Entrega rápida
              </h2>
              <p className="text-sm text-muted-foreground">
                Escanee las muestras a entregar, seleccione al destinatario e indique el motivo.
              </p>
            </div>

            {/* Scanner */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <ScanLine className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  ref={scanRef}
                  value={codigoManual}
                  onChange={e => setCodigoManual(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      const v = codigoManual.trim()
                      if (v) handleCodigo(v)
                    }
                  }}
                  placeholder="Escanee o escriba la etiqueta…"
                  className="h-11 pl-9 font-mono text-sm"
                  autoFocus
                  disabled={buscarMuestra.isPending}
                />
                {buscarMuestra.isPending && (
                  <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-muted-foreground" />
                )}
              </div>
              <Button variant="outline" size="icon" className="h-11 w-11" onClick={() => setEscanerAbierto(true)}>
                <Camera className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Keyboard className="h-3.5 w-3.5 shrink-0" />
              <span>Lector USB detectado automáticamente.</span>
            </div>

            {errorBusqueda && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{errorBusqueda}</AlertDescription>
              </Alert>
            )}

            {/* Queue */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  Muestras a entregar ({muestrasValidas.length})
                  {muestrasConError.length > 0 && (
                    <span className="text-destructive ml-1">
                      · {muestrasConError.length} con problema
                    </span>
                  )}
                </p>
                {queue.length > 0 && (
                  <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground"
                    onClick={() => setQueue([])}>
                    <Trash2 className="h-3 w-3 mr-1" /> Vaciar
                  </Button>
                )}
              </div>

              {queue.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-center text-muted-foreground">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted mb-3">
                    <ScanLine className="h-6 w-6" />
                  </div>
                  <p className="text-sm">Escanee muestras para agregarlas a la lista</p>
                  <p className="text-xs mt-1">
                    Puede mezclar muestras de distintos participantes y lotes.
                  </p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {queue.map((item, i) => {
                    const m = item.dto.muestra
                    return (
                      <div
                        key={m.id}
                        className={cn(
                          'flex items-center gap-3 rounded-lg border px-3 py-2 animate-in slide-in-from-left duration-200',
                          item.error
                            ? 'bg-destructive/5 border-destructive/30'
                            : 'bg-card',
                        )}
                        style={{ animationDelay: `${i * 30}ms` }}
                      >
                        <span className="text-xs text-muted-foreground w-5 text-right">{i + 1}</span>
                        <FlaskConical className={cn('h-4 w-4 shrink-0', item.error ? 'text-destructive' : 'text-primary')} />
                        <span className="text-sm font-mono font-medium">{m.etiqueta}</span>
                        <span className="text-xs text-muted-foreground truncate flex-1">
                          {m.paciente.nombreCompleto}
                        </span>
                        {item.error ? (
                          <span className="text-[10px] text-destructive max-w-[200px] truncate" title={item.error}>
                            {item.error}
                          </span>
                        ) : (
                          <span className="text-xs font-medium">{m.valor} {m.unidad}</span>
                        )}
                        <button
                          onClick={() => quitarDeLista(m.id)}
                          className="h-6 w-6 flex items-center justify-center rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Destinatario + Motivo */}
            {queue.length > 0 && (
              <>
                <Separator />

                {/* Destinatario */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Destinatario</Label>
                  {destinatarioSeleccionado ? (
                    <div className="flex items-center gap-3 rounded-lg border bg-primary/5 border-primary/30 px-3 py-2.5">
                      <User className="h-4 w-4 text-primary shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{destinatarioSeleccionado.nombreCompleto}</p>
                        {destinatarioSeleccionado.detalle && (
                          <p className="text-xs text-muted-foreground">{destinatarioSeleccionado.detalle}</p>
                        )}
                      </div>
                      <Badge variant="outline" className="text-[10px] shrink-0">
                        {destinatarioSeleccionado.tipo === 'USUARIO' ? 'Usuario' : 'Colaborador'}
                      </Badge>
                      <button
                        onClick={() => { setDestinatarioId(null); setDestinatarioTipo(null) }}
                        className="h-6 w-6 flex items-center justify-center rounded hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          value={buscarDestinatario}
                          onChange={e => { setBuscarDestinatario(e.target.value); setShowDestinatarios(true) }}
                          onFocus={() => setShowDestinatarios(true)}
                          placeholder="Buscar destinatario…"
                          className="h-10 pl-9 text-sm"
                          disabled={loadingDestinatarios}
                        />
                      </div>
                      {showDestinatarios && (
                        <div className="rounded-lg border bg-card max-h-48 overflow-y-auto shadow-sm">
                          {loadingDestinatarios ? (
                            <div className="flex items-center justify-center py-4">
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            </div>
                          ) : destinatariosFiltrados.length === 0 ? (
                            <p className="text-xs text-muted-foreground text-center py-4">
                              Sin resultados
                            </p>
                          ) : (
                            destinatariosFiltrados.map(d => (
                              <button
                                key={`${d.tipo}-${d.id}`}
                                onClick={() => seleccionarDestinatario(d)}
                                className="flex items-center gap-3 w-full px-3 py-2 text-left hover:bg-muted/50 transition-colors"
                              >
                                <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm">{d.nombreCompleto}</p>
                                  {d.detalle && <p className="text-xs text-muted-foreground">{d.detalle}</p>}
                                </div>
                                <Badge variant="outline" className="text-[10px] shrink-0">
                                  {d.tipo === 'USUARIO' ? 'Usuario' : 'Colaborador'}
                                  {d.esExterno && ' ext.'}
                                </Badge>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Motivo */}
                <div className="space-y-1.5">
                  <Label className="text-sm font-medium">Motivo de la entrega</Label>
                  <Textarea
                    value={motivo}
                    onChange={e => setMotivo(e.target.value)}
                    placeholder="Describa el motivo de la entrega…"
                    rows={2}
                    maxLength={500}
                    className="text-sm"
                  />
                </div>

                {/* Observaciones */}
                <div className="space-y-1.5">
                  <button
                    onClick={() => setShowObservaciones(prev => !prev)}
                    className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {showObservaciones ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                    Observaciones (opcional)
                  </button>
                  {showObservaciones && (
                    <Textarea
                      value={observaciones}
                      onChange={e => setObservaciones(e.target.value)}
                      placeholder="Notas adicionales…"
                      rows={2}
                      maxLength={500}
                      className="text-sm animate-in fade-in slide-in-from-top-2 duration-200"
                    />
                  )}
                </div>

                {/* CTA: go to confirm */}
                <Button
                  onClick={() => setPhase('confirm')}
                  className="w-full gap-2 h-12 text-base"
                  disabled={!puedeEnviar}
                >
                  <PackageCheck className="h-5 w-5" />
                  Revisar y entregar ({muestrasValidas.length} muestra{muestrasValidas.length !== 1 ? 's' : ''})
                </Button>

                {!puedeEnviar && muestrasValidas.length > 0 && (
                  <p className="text-xs text-center text-muted-foreground">
                    {!destinatarioSeleccionado && 'Seleccione un destinatario. '}
                    {!motivo.trim() && 'Indique el motivo de la entrega.'}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {/* ═══════════ PHASE: CONFIRM ═══════════ */}
        {phase === 'confirm' && (
          <div className="mx-auto max-w-2xl p-4 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="text-center space-y-1">
              <h2 className="text-xl font-semibold flex items-center justify-center gap-2">
                <PackageCheck className="h-5 w-5 text-primary" />
                Confirmar entrega
              </h2>
              <p className="text-sm text-muted-foreground">
                Revise los datos antes de registrar la entrega.
              </p>
            </div>

            {/* Destinatario summary */}
            {destinatarioSeleccionado && (
              <div className="rounded-lg border bg-primary/5 border-primary/30 p-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary mb-1">
                  <User className="h-3.5 w-3.5" /> Destinatario
                </div>
                <p className="text-sm font-medium">{destinatarioSeleccionado.nombreCompleto}</p>
                {destinatarioSeleccionado.detalle && (
                  <p className="text-xs text-muted-foreground">{destinatarioSeleccionado.detalle}</p>
                )}
              </div>
            )}

            {/* Motivo summary */}
            <div className="rounded-lg border p-3">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Motivo</p>
              <p className="text-sm">{motivo}</p>
              {observaciones.trim() && (
                <>
                  <p className="text-xs font-semibold text-muted-foreground mt-2 mb-0.5">Observaciones</p>
                  <p className="text-sm text-muted-foreground">{observaciones}</p>
                </>
              )}
            </div>

            {/* Samples list */}
            <div className="rounded-lg border bg-card overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-2.5 bg-muted/30 border-b">
                <FlaskConical className="h-4 w-4 text-primary shrink-0" />
                <span className="text-sm font-semibold">
                  {muestrasValidas.length} muestra{muestrasValidas.length !== 1 ? 's' : ''}
                </span>
              </div>
              <div className="divide-y max-h-64 overflow-y-auto">
                {muestrasValidas.map(item => {
                  const m = item.dto.muestra
                  return (
                    <div key={m.id} className="flex items-center gap-3 px-4 py-2">
                      <Check className="h-3.5 w-3.5 text-green-500 shrink-0" />
                      <span className="text-sm font-mono font-medium">{m.etiqueta}</span>
                      <span className="text-xs text-muted-foreground truncate flex-1">
                        {m.paciente.nombreCompleto}
                      </span>
                      <span className="text-xs font-medium">{m.valor} {m.unidad}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Warning */}
            <div className="rounded-md border bg-amber-50 dark:bg-amber-500/10 border-amber-200 dark:border-amber-500/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
              La posición en el biobanco de cada muestra se liberará al confirmar.
              Las muestras permanecen en su institución y no cambian de volumen.
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => setPhase('scanning')}
                className="gap-2"
                disabled={entregarMuestras.isPending}
              >
                Volver
              </Button>
              <Button
                onClick={confirmarEntrega}
                className="flex-1 gap-2 h-12 text-base"
                disabled={entregarMuestras.isPending}
              >
                {entregarMuestras.isPending
                  ? <><Loader2 className="h-5 w-5 animate-spin" /> Registrando…</>
                  : <><Send className="h-5 w-5" /> Confirmar entrega</>}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Camera modal */}
      <EscanearEtiquetaModal
        open={escanerAbierto}
        onOpenChange={setEscanerAbierto}
        onCodigo={codigo => {
          setEscanerAbierto(false)
          handleCodigo(codigo)
        }}
        errorBusqueda={errorBusqueda}
        buscando={buscarMuestra.isPending}
      />
    </div>
  )
}
