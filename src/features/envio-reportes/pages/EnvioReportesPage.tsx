import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Check, ChevronDown, ChevronRight, Clock, FileText, Loader2, Mail, Paperclip,
  Plus, Search, Send, User, Users, X,
} from 'lucide-react'

import { cn } from '@/lib/utils'
import { useDebounce } from '@/hooks/useDebounce'
import { buscarPacientes } from '@/features/pacientes/api/pacientes.api'
import { usePlantillasReporte } from '@/features/reportes/hooks/useReportes'
import { getUsuariosActivos } from '@/features/usuarios/api/usuarios.api'
import type { Usuario } from '@/features/usuarios/types/usuario.types'
import {
  useIniciarEnvio, useProgreso, useHistorialEnvios,
  useDocumentosDisponibles,
} from '../hooks/useEnvioReportes'
import type { DocumentoItem } from '../api/envio.api'
import type { Paciente } from '@/types/api'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'

// ---------- helpers ----------

function nombreCompleto(p: Paciente): string {
  return [p.persona?.nombre, p.persona?.apellidoPaterno, p.persona?.apellidoMaterno]
    .filter(Boolean)
    .join(' ')
}

function tieneEmail(p: Paciente): boolean {
  return !!p.persona?.email
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function iconForMime(mime: string) {
  if (mime?.startsWith('image/')) return '🖼️'
  if (mime === 'application/pdf') return '📄'
  return '📎'
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function nombreUsuario(u: Usuario): string {
  return [u.persona.nombre, u.persona.apellidoPaterno, u.persona.apellidoMaterno]
    .filter(Boolean)
    .join(' ')
}

const ESTADO_BADGE: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  PENDIENTE:              { label: 'Pendiente',      variant: 'secondary' },
  EN_PROCESO:             { label: 'En proceso',     variant: 'default' },
  COMPLETADO:             { label: 'Completado',     variant: 'outline' },
  COMPLETADO_CON_ERRORES: { label: 'Con errores',    variant: 'destructive' },
  CANCELADO:              { label: 'Cancelado',      variant: 'destructive' },
  ENVIADO:                { label: 'Enviado',        variant: 'outline' },
  SIN_EMAIL:              { label: 'Sin correo',     variant: 'secondary' },
  ERROR:                  { label: 'Error',          variant: 'destructive' },
}

function EstadoBadge({ estado }: { estado: string }) {
  const info = ESTADO_BADGE[estado] ?? { label: estado, variant: 'secondary' as const }
  return <Badge variant={info.variant}>{info.label}</Badge>
}

function StepHeader({ step, title, subtitle }: { step: number; title: string; subtitle?: string }) {
  return (
    <div className="flex items-start gap-3 mb-4">
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-medium">
        {step}
      </div>
      <div>
        <h2 className="text-sm font-semibold leading-7">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>
    </div>
  )
}

// ---------- types ----------

interface OrigenGroup {
  origen: string
  refs: string[]
  participanteCount: number
  totalBytes: number
  docs: Array<DocumentoItem & { participanteNombre: string; participanteFolio: string }>
}

interface CopiaEntry {
  email: string
  nombre: string | null
  tipo: 'cc' | 'bcc'
}

// ---------- Document group by origin ----------

function DocumentoOrigenSection({
  group,
  seleccionados,
  onToggleGroup,
  onToggleDoc,
}: {
  group: OrigenGroup
  seleccionados: Set<string>
  onToggleGroup: (refs: string[], checked: boolean) => void
  onToggleDoc: (ref: string) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const selCount = group.refs.filter((r) => seleccionados.has(r)).length
  const allChecked = selCount === group.refs.length && group.refs.length > 0

  return (
    <Collapsible open={abierto} onOpenChange={setAbierto}>
      <div className="rounded-lg border">
        <div className="flex w-full items-center gap-3 px-3 py-2.5">
          <Checkbox
            checked={allChecked}
            onCheckedChange={(checked) => onToggleGroup(group.refs, !!checked)}
          />
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className="flex flex-1 items-center gap-2 text-left hover:text-foreground transition-colors"
            >
              <div className="flex h-4 w-4 shrink-0 items-center justify-center text-muted-foreground">
                {abierto ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </div>
              <span className="text-sm font-medium flex-1">{group.origen}</span>
              <Badge variant="secondary" className="text-xs tabular-nums shrink-0">
                {group.participanteCount} participante{group.participanteCount !== 1 && 's'}
              </Badge>
              <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                {selCount}/{group.refs.length}
              </span>
            </button>
          </CollapsibleTrigger>
        </div>

        <CollapsibleContent>
          <Separator />
          <div className="px-3 py-2 space-y-0.5">
            {group.docs.map((doc) => (
              <label
                key={doc.ref}
                className="flex items-center gap-2.5 rounded-md px-2 py-1.5 cursor-pointer hover:bg-accent/40 transition-colors"
              >
                <Checkbox
                  checked={seleccionados.has(doc.ref)}
                  onCheckedChange={() => onToggleDoc(doc.ref)}
                />
                <span className="text-sm shrink-0">{iconForMime(doc.mimeType)}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-sm truncate block">{doc.nombre}</span>
                  <span className="text-xs text-muted-foreground">
                    {doc.participanteFolio} — {doc.participanteNombre}
                  </span>
                </div>
                {doc.tamanioBytes > 0 && (
                  <span className="text-xs text-muted-foreground tabular-nums shrink-0">
                    {formatBytes(doc.tamanioBytes)}
                  </span>
                )}
              </label>
            ))}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  )
}

// ---------- page ----------

export default function EnvioReportesPage() {
  // --- participantes ---
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)
  const [results, setResults] = useState<Paciente[]>([])
  const [loadingSearch, setLoadingSearch] = useState(false)
  const [seleccionados, setSeleccionados] = useState<Paciente[]>([])

  useEffect(() => {
    let cancelled = false
    setLoadingSearch(true)
    buscarPacientes({ q: debouncedSearch || undefined, incluirJerarquia: true })
      .then((res) => {
        if (!cancelled) setResults('content' in res ? res.content : (res as any) ?? [])
      })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingSearch(false) })
    return () => { cancelled = true }
  }, [debouncedSearch])

  const toggleParticipante = useCallback((p: Paciente) => {
    setSeleccionados((prev) => {
      const yaEsta = prev.some((s) => s.uuid === p.uuid)
      return yaEsta ? prev.filter((s) => s.uuid !== p.uuid) : [...prev, p]
    })
  }, [])

  const quitarParticipante = useCallback((uuid: string) => {
    setSeleccionados((prev) => prev.filter((s) => s.uuid !== uuid))
  }, [])

  // --- plantillas ---
  const { data: plantillas = [], isLoading: loadingPlantillas } = usePlantillasReporte()
  const [plantillasSeleccionadas, setPlantillasSeleccionadas] = useState<number[]>([])

  const togglePlantilla = useCallback((id: number) => {
    setPlantillasSeleccionadas((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
  }, [])

  // --- documentos (lazy) ---
  const [incluirDocumentos, setIncluirDocumentos] = useState(false)
  const participanteUuids = useMemo(() => seleccionados.map((p) => p.uuid), [seleccionados])
  const { data: docsDisponibles = [], isLoading: loadingDocs } = useDocumentosDisponibles(
    participanteUuids,
    incluirDocumentos,
  )
  const [docsSeleccionados, setDocsSeleccionados] = useState<Set<string>>(new Set())

  const origenGroups = useMemo<OrigenGroup[]>(() => {
    const map = new Map<string, OrigenGroup>()
    const participantesPorOrigen = new Map<string, Set<string>>()

    for (const dp of docsDisponibles) {
      for (const doc of dp.documentos) {
        if (!map.has(doc.origen)) {
          map.set(doc.origen, { origen: doc.origen, refs: [], participanteCount: 0, totalBytes: 0, docs: [] })
          participantesPorOrigen.set(doc.origen, new Set())
        }
        const group = map.get(doc.origen)!
        group.refs.push(doc.ref)
        group.totalBytes += doc.tamanioBytes
        group.docs.push({
          ...doc,
          participanteNombre: dp.participanteNombre,
          participanteFolio: dp.participanteFolio,
        })
        participantesPorOrigen.get(doc.origen)!.add(dp.participanteUuid)
      }
    }

    for (const [origen, pSet] of participantesPorOrigen) {
      map.get(origen)!.participanteCount = pSet.size
    }

    return [...map.values()].sort((a, b) => a.origen.localeCompare(b.origen))
  }, [docsDisponibles])

  const totalDocsDisponibles = useMemo(
    () => docsDisponibles.reduce((sum, dp) => sum + dp.documentos.length, 0),
    [docsDisponibles],
  )

  const toggleDoc = useCallback((ref: string) => {
    setDocsSeleccionados((prev) => {
      const next = new Set(prev)
      if (next.has(ref)) next.delete(ref)
      else next.add(ref)
      return next
    })
  }, [])

  const toggleGroupDocs = useCallback((refs: string[], checked: boolean) => {
    setDocsSeleccionados((prev) => {
      const next = new Set(prev)
      for (const ref of refs) {
        if (checked) next.add(ref)
        else next.delete(ref)
      }
      return next
    })
  }, [])

  useEffect(() => {
    if (!incluirDocumentos) setDocsSeleccionados(new Set())
  }, [incluirDocumentos])

  // --- CC/CCO ---
  const [incluirCopias, setIncluirCopias] = useState(false)
  const [copias, setCopias] = useState<CopiaEntry[]>([])
  const [tipoCopia, setTipoCopia] = useState<'cc' | 'bcc'>('cc')
  const [searchUsuarios, setSearchUsuarios] = useState('')
  const debouncedSearchUsuarios = useDebounce(searchUsuarios, 250)
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [loadingUsuarios, setLoadingUsuarios] = useState(false)
  const [emailManual, setEmailManual] = useState('')
  const emailInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!incluirCopias) return
    let cancelled = false
    setLoadingUsuarios(true)
    getUsuariosActivos()
      .then((data) => { if (!cancelled) setUsuarios(data) })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingUsuarios(false) })
    return () => { cancelled = true }
  }, [incluirCopias])

  const usuariosFiltrados = useMemo(() => {
    if (!debouncedSearchUsuarios) return []
    const q = debouncedSearchUsuarios.toLowerCase()
    const emailsYaAgregados = new Set(copias.map((c) => c.email.toLowerCase()))
    return usuarios
      .filter((u) => {
        if (!u.persona.email) return false
        if (emailsYaAgregados.has(u.persona.email.toLowerCase())) return false
        const full = `${nombreUsuario(u)} ${u.username} ${u.persona.email}`.toLowerCase()
        return full.includes(q)
      })
      .slice(0, 8)
  }, [usuarios, debouncedSearchUsuarios, copias])

  const agregarCopiaUsuario = useCallback((u: Usuario) => {
    if (!u.persona.email) return
    setCopias((prev) => {
      if (prev.some((c) => c.email.toLowerCase() === u.persona.email!.toLowerCase())) return prev
      return [...prev, { email: u.persona.email!, nombre: nombreUsuario(u), tipo: tipoCopia }]
    })
    setSearchUsuarios('')
  }, [tipoCopia])

  const agregarCopiaManual = useCallback(() => {
    const email = emailManual.trim()
    if (!EMAIL_RE.test(email)) return
    setCopias((prev) => {
      if (prev.some((c) => c.email.toLowerCase() === email.toLowerCase())) return prev
      return [...prev, { email, nombre: null, tipo: tipoCopia }]
    })
    setEmailManual('')
    emailInputRef.current?.focus()
  }, [emailManual, tipoCopia])

  const quitarCopia = useCallback((email: string) => {
    setCopias((prev) => prev.filter((c) => c.email !== email))
  }, [])

  const cambiarTipoCopia = useCallback((email: string) => {
    setCopias((prev) =>
      prev.map((c) => c.email === email ? { ...c, tipo: c.tipo === 'cc' ? 'bcc' : 'cc' } : c),
    )
  }, [])

  const correosCC = useMemo(() => copias.filter((c) => c.tipo === 'cc'), [copias])
  const correosBCC = useMemo(() => copias.filter((c) => c.tipo === 'bcc'), [copias])

  useEffect(() => {
    if (!incluirCopias) setCopias([])
  }, [incluirCopias])

  // --- opciones ---
  const [incluirMensaje, setIncluirMensaje] = useState(false)
  const [mensaje, setMensaje] = useState('')

  // --- envío ---
  const envioMutation = useIniciarEnvio()
  const [envioUuid, setEnvioUuid] = useState<string | null>(null)
  const { data: progreso } = useProgreso(envioUuid)

  const sinEmail = seleccionados.filter((p) => !tieneEmail(p)).length
  const conEmail = seleccionados.length - sinEmail
  const puedeEnviar =
    seleccionados.length > 0 &&
    plantillasSeleccionadas.length > 0 &&
    conEmail > 0 &&
    !envioMutation.isPending

  const handleEnviar = () => {
    if (!puedeEnviar) return
    envioMutation.mutate(
      {
        participanteUuids: seleccionados.map((p) => p.uuid),
        plantillaIds: plantillasSeleccionadas,
        documentoRefs: incluirDocumentos ? [...docsSeleccionados] : [],
        mensajePersonalizado: incluirMensaje ? mensaje : null,
        incluirMensaje,
        correosCC: correosCC.map((c) => c.email),
        correosBCC: correosBCC.map((c) => c.email),
      },
      { onSuccess: (resp) => setEnvioUuid(resp.uuid) },
    )
  }

  // --- historial (lazy) ---
  const [historialAbierto, setHistorialAbierto] = useState(false)
  const { data: historial = [], isLoading: loadingHistorial } = useHistorialEnvios(historialAbierto)

  // ---------- render ----------

  const porcentaje = progreso
    ? Math.round(((progreso.enviados + progreso.fallidos) / Math.max(progreso.total, 1)) * 100)
    : 0

  return (
    <div className="mx-auto max-w-5xl p-4 pb-16 @container">
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
            <Mail className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h1 className="text-lg font-semibold leading-tight">Envío masivo de reportes</h1>
            <p className="text-xs text-muted-foreground">
              Genere reportes en PDF y envíelos por correo electrónico
            </p>
          </div>
        </div>

        <Dialog open={historialAbierto} onOpenChange={setHistorialAbierto}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Clock className="h-4 w-4 mr-1.5" />
              Historial de envíos
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Historial de envíos</DialogTitle>
            </DialogHeader>
            {loadingHistorial ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Cargando historial…
              </div>
            ) : historial.length === 0 ? (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No se han realizado envíos aún.
              </p>
            ) : (
              <ScrollArea className="max-h-[60vh]">
                <div className="space-y-1.5 pr-3">
                  {historial.map((h) => (
                    <div
                      key={h.uuid}
                      className="flex items-center justify-between rounded-lg border px-3 py-2.5 text-sm"
                    >
                      <div className="space-y-0.5">
                        <span className="text-muted-foreground">
                          {new Date(h.fechaCreacion).toLocaleString('es-MX', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </span>
                        <div className="text-xs text-muted-foreground">
                          {h.totalDestinatarios} destinatario{h.totalDestinatarios !== 1 && 's'}
                          {' · '}{h.enviados} enviado{h.enviados !== 1 && 's'}
                          {h.fallidos > 0 && (
                            <span className="text-destructive"> · {h.fallidos} fallido{h.fallidos !== 1 && 's'}</span>
                          )}
                        </div>
                      </div>
                      <EstadoBadge estado={h.estado} />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* ── Layout de dos columnas ── */}
      <div className="grid gap-5 @3xl:grid-cols-[1fr_340px]">
        {/* ── Columna izquierda ── */}
        <div className="space-y-5">
          {/* 1. Plantillas */}
          <Card>
            <CardContent className="pt-5">
              <StepHeader step={1} title="Reporte a enviar" subtitle="Seleccione la plantilla que se generará como PDF" />

              {loadingPlantillas ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                  <Loader2 className="h-4 w-4 animate-spin" /> Cargando plantillas…
                </div>
              ) : plantillas.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4">No hay plantillas configuradas.</p>
              ) : (
                <div className="grid gap-2 @sm:grid-cols-2">
                  {plantillas
                    .filter((p) => p.activo)
                    .map((p) => {
                      const checked = plantillasSeleccionadas.includes(p.id)
                      return (
                        <label
                          key={p.id}
                          className={cn(
                            'flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors',
                            checked ? 'border-primary/50 bg-primary/5' : 'hover:bg-accent/50',
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => togglePlantilla(p.id)}
                          />
                          <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                          <span className="text-sm flex-1">{p.nombre}</span>
                          {p.predeterminada && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                              Predeterminada
                            </Badge>
                          )}
                        </label>
                      )
                    })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. Participantes */}
          <Card>
            <CardContent className="pt-5">
              <StepHeader step={2} title="Destinatarios" subtitle="Busque y seleccione los participantes que recibirán el correo" />

              <div className="relative mb-3">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por folio o nombre…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <ScrollArea className="h-48 rounded-lg border mb-3">
                {loadingSearch ? (
                  <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Buscando…
                  </div>
                ) : results.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">Sin resultados</p>
                ) : (
                  <div className="p-1">
                    {results.map((p: Paciente) => {
                      const sel = seleccionados.some((s) => s.uuid === p.uuid)
                      return (
                        <button
                          key={p.uuid}
                          type="button"
                          className={cn(
                            'flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors',
                            sel ? 'bg-primary/10' : 'hover:bg-accent/50',
                          )}
                          onClick={() => toggleParticipante(p)}
                        >
                          <div className={cn(
                            'flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors',
                            sel && 'border-primary bg-primary text-primary-foreground',
                          )}>
                            {sel && <Check className="h-3 w-3" />}
                          </div>
                          <span className="flex-1 truncate">
                            <span className="font-medium">{p.folio}</span>
                            <span className="text-muted-foreground"> — {nombreCompleto(p)}</span>
                          </span>
                          {!tieneEmail(p) && (
                            <Badge variant="destructive" className="text-[10px] px-1.5 py-0">Sin correo</Badge>
                          )}
                          {tieneEmail(p) && (
                            <span className="text-xs text-muted-foreground truncate max-w-[180px]">{p.persona?.email}</span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </ScrollArea>

              {seleccionados.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">
                      {seleccionados.length} seleccionado{seleccionados.length !== 1 && 's'}
                      {sinEmail > 0 && (
                        <span className="text-destructive">
                          {' '}({sinEmail} sin correo — serán omitidos)
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                      onClick={() => setSeleccionados([])}
                    >
                      Limpiar
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {seleccionados.map((p) => (
                      <Badge
                        key={p.uuid}
                        variant={tieneEmail(p) ? 'secondary' : 'destructive'}
                        className="gap-1 pr-1 font-normal"
                      >
                        {p.folio}
                        <button
                          type="button"
                          className="ml-0.5 rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                          onClick={() => quitarParticipante(p.uuid)}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Documentos adjuntos */}
          <Card>
            <CardContent className="pt-5">
              <StepHeader
                step={3}
                title="Documentos adjuntos"
                subtitle="Opcional: adjunte archivos de estudios, exámenes o del participante"
              />

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Switch
                    id="incluir-docs"
                    checked={incluirDocumentos}
                    onCheckedChange={setIncluirDocumentos}
                  />
                  <Label htmlFor="incluir-docs" className="text-sm cursor-pointer">
                    Incluir documentos adjuntos
                  </Label>
                </div>

                {incluirDocumentos && (
                  <>
                    {seleccionados.length === 0 ? (
                      <div className="flex items-center gap-2 py-4 justify-center text-sm text-muted-foreground">
                        <Paperclip className="h-4 w-4" />
                        Seleccione participantes para ver sus documentos disponibles
                      </div>
                    ) : loadingDocs ? (
                      <div className="flex items-center gap-2 py-4 justify-center text-sm text-muted-foreground">
                        <Loader2 className="h-4 w-4 animate-spin" /> Cargando documentos…
                      </div>
                    ) : origenGroups.length === 0 ? (
                      <div className="flex items-center gap-2 py-4 justify-center text-sm text-muted-foreground">
                        <Paperclip className="h-4 w-4" />
                        Los participantes seleccionados no tienen documentos disponibles
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-xs text-muted-foreground">
                            {docsSeleccionados.size} de {totalDocsDisponibles} documento{totalDocsDisponibles !== 1 && 's'} seleccionado{docsSeleccionados.size !== 1 && 's'}
                          </p>
                          {docsSeleccionados.size > 0 && (
                            <button
                              type="button"
                              className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                              onClick={() => setDocsSeleccionados(new Set())}
                            >
                              Quitar todos
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Seleccione un tipo para adjuntar todos los documentos de ese tipo, o expanda para elegir individualmente.
                        </p>
                        {origenGroups.map((group) => (
                          <DocumentoOrigenSection
                            key={group.origen}
                            group={group}
                            seleccionados={docsSeleccionados}
                            onToggleGroup={toggleGroupDocs}
                            onToggleDoc={toggleDoc}
                          />
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ── Columna derecha ── */}
        <div className="space-y-5">
          {/* 4. Opciones del correo (CC/CCO) */}
          <Card>
            <CardContent className="pt-5">
              <StepHeader
                step={4}
                title="Opciones del correo"
                subtitle="Incluya destinatarios en copia (CC/CCO)"
              />

              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Switch
                    id="incluir-copias"
                    checked={incluirCopias}
                    onCheckedChange={setIncluirCopias}
                  />
                  <Label htmlFor="incluir-copias" className="text-sm cursor-pointer">
                    Incluir destinatarios en copia (CC/CCO)
                  </Label>
                </div>

                {incluirCopias && (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">Agregar como:</span>
                      <div className="flex rounded-md border">
                        <button
                          type="button"
                          className={cn(
                            'px-3 py-1 text-xs font-medium transition-colors rounded-l-md',
                            tipoCopia === 'cc'
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-accent/50',
                          )}
                          onClick={() => setTipoCopia('cc')}
                        >
                          CC
                        </button>
                        <button
                          type="button"
                          className={cn(
                            'px-3 py-1 text-xs font-medium transition-colors rounded-r-md border-l',
                            tipoCopia === 'bcc'
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-accent/50',
                          )}
                          onClick={() => setTipoCopia('bcc')}
                        >
                          CCO
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Usuarios del sistema</Label>
                      <div className="relative">
                        <Users className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Buscar por nombre o correo…"
                          value={searchUsuarios}
                          onChange={(e) => setSearchUsuarios(e.target.value)}
                          className="pl-9"
                        />
                      </div>
                      {loadingUsuarios && searchUsuarios && (
                        <div className="flex items-center gap-2 py-2 text-xs text-muted-foreground">
                          <Loader2 className="h-3 w-3 animate-spin" /> Cargando usuarios…
                        </div>
                      )}
                      {usuariosFiltrados.length > 0 && (
                        <ScrollArea className="max-h-32 rounded-md border">
                          <div className="p-1">
                            {usuariosFiltrados.map((u) => (
                              <button
                                key={u.uuid}
                                type="button"
                                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/50 transition-colors"
                                onClick={() => agregarCopiaUsuario(u)}
                              >
                                <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                                <span className="flex-1 truncate">
                                  <span className="font-medium">{nombreUsuario(u)}</span>
                                  <span className="text-muted-foreground text-xs ml-1">({u.persona.email})</span>
                                </span>
                                <Plus className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                              </button>
                            ))}
                          </div>
                        </ScrollArea>
                      )}
                    </div>

                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Correo externo</Label>
                      <div className="flex gap-2">
                        <Input
                          ref={emailInputRef}
                          type="email"
                          placeholder="correo@ejemplo.com"
                          value={emailManual}
                          onChange={(e) => setEmailManual(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              agregarCopiaManual()
                            }
                          }}
                          className="flex-1"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={!EMAIL_RE.test(emailManual.trim())}
                          onClick={agregarCopiaManual}
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Agregar
                        </Button>
                      </div>
                    </div>

                    {correosCC.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">CC ({correosCC.length})</p>
                        <div className="flex flex-wrap gap-1.5">
                          {correosCC.map((c) => (
                            <Badge key={c.email} variant="secondary" className="gap-1 pr-1 font-normal">
                              {c.nombre ? `${c.nombre}` : c.email}
                              <button
                                type="button"
                                title="Cambiar a CCO"
                                className="ml-0.5 rounded px-1 text-[10px] font-medium hover:bg-black/10 dark:hover:bg-white/10"
                                onClick={() => cambiarTipoCopia(c.email)}
                              >
                                CCO
                              </button>
                              <button
                                type="button"
                                className="rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                                onClick={() => quitarCopia(c.email)}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    {correosBCC.length > 0 && (
                      <div className="space-y-1">
                        <p className="text-xs font-medium text-muted-foreground">CCO ({correosBCC.length})</p>
                        <div className="flex flex-wrap gap-1.5">
                          {correosBCC.map((c) => (
                            <Badge key={c.email} variant="outline" className="gap-1 pr-1 font-normal">
                              {c.nombre ? `${c.nombre}` : c.email}
                              <button
                                type="button"
                                title="Cambiar a CC"
                                className="ml-0.5 rounded px-1 text-[10px] font-medium hover:bg-black/10 dark:hover:bg-white/10"
                                onClick={() => cambiarTipoCopia(c.email)}
                              >
                                CC
                              </button>
                              <button
                                type="button"
                                className="rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
                                onClick={() => quitarCopia(c.email)}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* 5. Mensaje personalizado */}
          <Card>
            <CardContent className="pt-5">
              <StepHeader step={5} title="Mensaje personalizado" />
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Switch
                    id="incluir-msg"
                    checked={incluirMensaje}
                    onCheckedChange={setIncluirMensaje}
                  />
                  <Label htmlFor="incluir-msg" className="text-sm cursor-pointer">
                    Incluir un mensaje personalizado
                  </Label>
                </div>
                {incluirMensaje && (
                  <Textarea
                    placeholder="Escriba el mensaje que recibirán todos los participantes…"
                    value={mensaje}
                    onChange={(e) => setMensaje(e.target.value)}
                    rows={4}
                    className="resize-none"
                  />
                )}
              </div>
            </CardContent>
          </Card>

          {/* Resumen + botón */}
          <Card className="border-primary/20">
            <CardContent className="pt-5">
              <StepHeader step={6} title="Resumen del envío" />
              <div className="space-y-3">
                <div className={cn(
                  'grid gap-3 text-center',
                  copias.length > 0 ? 'grid-cols-4' : 'grid-cols-3',
                )}>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-2xl font-semibold tabular-nums">{plantillasSeleccionadas.length}</p>
                    <p className="text-xs text-muted-foreground">Reporte{plantillasSeleccionadas.length !== 1 && 's'}</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-2xl font-semibold tabular-nums">{conEmail}</p>
                    <p className="text-xs text-muted-foreground">Destinatario{conEmail !== 1 && 's'}</p>
                  </div>
                  {copias.length > 0 && (
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="text-2xl font-semibold tabular-nums">{copias.length}</p>
                      <p className="text-xs text-muted-foreground">
                        Copia{copias.length !== 1 && 's'}
                      </p>
                    </div>
                  )}
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-2xl font-semibold tabular-nums">
                      {incluirDocumentos ? docsSeleccionados.size : 0}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Adjunto{(incluirDocumentos ? docsSeleccionados.size : 0) !== 1 && 's'}
                    </p>
                  </div>
                </div>

                {!puedeEnviar && (
                  <p className="text-sm text-muted-foreground text-center">
                    {plantillasSeleccionadas.length === 0
                      ? 'Seleccione al menos una plantilla de reporte'
                      : seleccionados.length === 0
                        ? 'Seleccione al menos un participante'
                        : conEmail === 0
                          ? 'Ningún participante tiene correo electrónico registrado'
                          : ''}
                  </p>
                )}

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button className="w-full" size="lg" disabled={!puedeEnviar}>
                      {envioMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="mr-2 h-4 w-4" />
                      )}
                      Revisar y enviar reportes
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirmar envío masivo</AlertDialogTitle>
                      <AlertDialogDescription asChild>
                        <div className="space-y-2">
                          <p>
                            Se generarán <strong>{plantillasSeleccionadas.length}</strong> reporte(s) en PDF y se enviarán
                            por correo a <strong>{conEmail}</strong> participante(s).
                          </p>
                          {sinEmail > 0 && (
                            <p className="text-destructive">
                              {sinEmail} participante(s) sin correo serán omitidos.
                            </p>
                          )}
                          {incluirDocumentos && docsSeleccionados.size > 0 && (
                            <p>Se adjuntarán {docsSeleccionados.size} documento(s) seleccionado(s).</p>
                          )}
                          {correosCC.length > 0 && (
                            <p>CC: {correosCC.map((c) => c.nombre || c.email).join(', ')}</p>
                          )}
                          {correosBCC.length > 0 && (
                            <p>CCO: {correosBCC.length} destinatario(s) oculto(s)</p>
                          )}
                          <p className="text-muted-foreground">Este proceso se ejecutará en segundo plano.</p>
                        </div>
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={handleEnviar}>
                        Confirmar envío
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ── Progreso del envío actual (full width) ── */}
      {progreso && (
        <Card className="mt-5">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold">Progreso del envío</h2>
              <EstadoBadge estado={progreso.estado} />
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
                  <span>{progreso.enviados + progreso.fallidos} de {progreso.total}</span>
                  <span>{porcentaje}%</span>
                </div>
                <Progress value={porcentaje} />
              </div>

              <ScrollArea className="h-48 rounded-lg border">
                <div className="p-1">
                  {progreso.destinatarios.map((d) => (
                    <div
                      key={d.participanteUuid}
                      className="flex flex-col gap-0.5 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center justify-between">
                        <div className="min-w-0 flex-1">
                          <span className="font-medium">{d.nombreParticipante}</span>
                          {d.email && (
                            <span className="ml-2 text-xs text-muted-foreground">{d.email}</span>
                          )}
                        </div>
                        <div className="ml-2 flex items-center gap-2">
                          {d.adjuntosSolicitados > 0 && (
                            <span className={`text-xs tabular-nums ${d.adjuntosCantidad < d.adjuntosSolicitados ? 'text-amber-600 font-medium' : 'text-muted-foreground'}`}>
                              {d.adjuntosCantidad}/{d.adjuntosSolicitados} adj.
                            </span>
                          )}
                          <EstadoBadge estado={d.estado} />
                        </div>
                      </div>
                      {d.observaciones && (
                        <p className="text-xs text-amber-600 pl-1">{d.observaciones}</p>
                      )}
                      {d.error && (
                        <p className="text-xs text-destructive pl-1">{d.error}</p>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
