import { useCallback, useMemo, useRef, useState } from 'react'
import {
  AlertCircle, CheckCircle2, Loader2, Upload, X,
  Bone, User, FileWarning, Activity,
} from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import {
  confirmarDexa, previsualizarDexa,
  type ArchivoPrevisualizado, type PrevisualizacionDexa, type ResultadoCargaDexa,
} from '../api/cargaDexa.api'

const EXTENSIONES_VALIDAS = new Set(['.nts', '.ntf', '.ntb'])

const ETIQUETA_SCAN: Record<string, string> = {
  COLUMNA: 'Columna',
  FEMUR: 'Fémur',
  CUERPO: 'Cuerpo completo',
}

const COLOR_SCAN: Record<string, string> = {
  COLUMNA: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300',
  FEMUR: 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300',
  CUERPO: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
}

export function CargaDexaTab() {
  const inputArchivos = useRef<HTMLInputElement>(null)
  const [arrastrando, setArrastrando] = useState(false)
  const [archivos, setArchivos] = useState<File[]>([])
  const [cargando, setCargando] = useState(false)
  const [previa, setPrevia] = useState<PrevisualizacionDexa | null>(null)
  const [resultado, setResultado] = useState<ResultadoCargaDexa | null>(null)
  const [procesoAsync, setProcesoAsync] = useState(false)

  function elegirArchivos(lista: FileList | null) {
    if (!lista) return
    const validos: File[] = []
    let rechazados = 0
    for (const f of Array.from(lista)) {
      const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase()
      if (EXTENSIONES_VALIDAS.has(ext)) {
        validos.push(f)
      } else {
        rechazados++
      }
    }
    if (rechazados > 0) {
      toast.warning(`${rechazados} archivo(s) ignorados (solo .nts, .ntf, .ntb)`)
    }
    if (validos.length === 0) return
    setArchivos((prev) => [...prev, ...validos])
    setPrevia(null)
    setResultado(null)
    setProcesoAsync(false)
  }

  const soltarArchivos = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setArrastrando(false)
    elegirArchivos(e.dataTransfer.files)
  }, [])

  function quitarArchivo(idx: number) {
    setArchivos((prev) => prev.filter((_, i) => i !== idx))
    setPrevia(null)
    setResultado(null)
  }

  function reiniciar() {
    setArchivos([])
    setPrevia(null)
    setResultado(null)
    setProcesoAsync(false)
    if (inputArchivos.current) inputArchivos.current.value = ''
  }

  async function previsualizar() {
    if (archivos.length === 0) return
    setCargando(true)
    try {
      const r = await previsualizarDexa(archivos)
      setPrevia(r)
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'No se pudieron leer los archivos')
    } finally {
      setCargando(false)
    }
  }

  async function confirmar() {
    if (archivos.length === 0) return
    setCargando(true)
    try {
      const r = await confirmarDexa(archivos)
      if (r) {
        setResultado(r)
        toast.success(
          `${r.estudiosCreados} estudio(s) creados con ${r.resultadosGuardados} mediciones`,
        )
      } else {
        setProcesoAsync(true)
        toast.info('La carga se está procesando. Se le notificará por correo al terminar.')
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'No se pudo confirmar la carga')
    } finally {
      setCargando(false)
    }
  }

  const resumen = useMemo(() => {
    if (!previa) return null
    const porTipo: Record<string, number> = {}
    previa.archivos.forEach((a) => {
      porTipo[a.tipoScan] = (porTipo[a.tipoScan] || 0) + 1
    })
    return porTipo
  }, [previa])

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Cargar archivos DEXA</CardTitle>
          <p className="text-[13px] text-muted-foreground">
            Suba los archivos binarios del densitómetro GE Lunar enCORE (.nts, .ntf, .ntb).
            Puede seleccionar múltiples archivos o arrastrar una carpeta completa.
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {archivos.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium">
                  {archivos.length} archivo(s) seleccionados
                </span>
                <Button
                  type="button" variant="ghost" size="sm"
                  className="h-7 text-[12px] text-muted-foreground"
                  onClick={() => inputArchivos.current?.click()}
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" />Agregar más
                </Button>
              </div>
              <div className="max-h-48 space-y-1 overflow-auto rounded border p-2">
                {archivos.map((f, i) => {
                  const ext = f.name.slice(f.name.lastIndexOf('.')).toLowerCase()
                  const tipo = ext === '.nts' ? 'COLUMNA' : ext === '.ntf' ? 'FEMUR' : 'CUERPO'
                  return (
                    <div key={`${f.name}-${i}`}
                         className="flex items-center gap-2 rounded px-2 py-1 text-[12px] hover:bg-muted/40">
                      <Bone className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate">{f.name}</span>
                      <Badge variant="outline" className={cn('shrink-0 text-[10px]', COLOR_SCAN[tipo])}>
                        {ETIQUETA_SCAN[tipo]}
                      </Badge>
                      <button
                        onClick={() => quitarArchivo(i)}
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            <div
              role="button" tabIndex={0}
              onClick={() => inputArchivos.current?.click()}
              onKeyDown={(e) => e.key === 'Enter' && inputArchivos.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setArrastrando(true) }}
              onDragLeave={() => setArrastrando(false)}
              onDrop={soltarArchivos}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 transition-colors',
                arrastrando
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border text-muted-foreground hover:border-primary/60 hover:bg-muted/30',
              )}
            >
              <Upload className="h-8 w-8 opacity-50" />
              <div className="text-center text-[13px]">
                <span className="font-medium text-foreground">Haga clic</span> o arrastre archivos aquí
              </div>
              <p className="text-[11px] opacity-60">Archivos DEXA: .nts (columna), .ntf (fémur), .ntb (cuerpo)</p>
            </div>
          )}

          <input
            ref={inputArchivos}
            type="file"
            multiple
            accept=".nts,.ntf,.ntb"
            className="hidden"
            onChange={(e) => { elegirArchivos(e.target.files); if (e.target) e.target.value = '' }}
          />

          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={previsualizar} disabled={archivos.length === 0 || cargando}>
              {cargando
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : <Activity className="mr-2 h-4 w-4" />}
              Leer archivos
            </Button>
            {(previa || archivos.length > 0) && (
              <Button variant="ghost" onClick={reiniciar}>
                <X className="mr-2 h-4 w-4" />Empezar de nuevo
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Previsualización */}
      {previa && !resultado && !procesoAsync && (
        <>
          <Card className={previa.archivosConError === 0 && previa.participantesIdentificados > 0
            ? 'border-emerald-500/40' : 'border-amber-500/40'}>
            <CardContent className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4 text-[13px]">
              <span className="flex items-center gap-2 font-medium">
                {previa.archivosConError === 0 && previa.participantesIdentificados > 0
                  ? <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  : <AlertCircle className="h-4 w-4 text-amber-600" />}
                {previa.archivosReconocidos} de {previa.totalArchivos} archivo(s) reconocidos
              </span>
              <span className="text-muted-foreground">
                {previa.participantesIdentificados} participante(s) identificados
              </span>
              {resumen && Object.entries(resumen).map(([tipo, n]) => (
                <Badge key={tipo} variant="outline" className={cn('text-[11px]', COLOR_SCAN[tipo])}>
                  {ETIQUETA_SCAN[tipo] ?? tipo}: {n}
                </Badge>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Detalle por archivo</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-[50vh] overflow-auto">
                <table className="w-full border-collapse text-[12px]">
                  <thead className="sticky top-0 z-10 bg-muted">
                    <tr>
                      <th className="border-b px-3 py-2 text-left font-medium">Archivo</th>
                      <th className="border-b px-3 py-2 text-left font-medium">Tipo</th>
                      <th className="border-b px-3 py-2 text-left font-medium">Código</th>
                      <th className="border-b px-3 py-2 text-left font-medium">Participante</th>
                      <th className="border-b px-3 py-2 text-right font-medium">Mediciones</th>
                      <th className="border-b px-3 py-2 text-left font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previa.archivos.map((a, i) => (
                      <FilaArchivo key={i} archivo={a} />
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button
              onClick={confirmar}
              disabled={cargando || previa.participantesIdentificados === 0}
              title={previa.participantesIdentificados === 0
                ? 'Ningún participante fue identificado' : undefined}
            >
              {cargando
                ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                : <CheckCircle2 className="mr-2 h-4 w-4" />}
              Confirmar carga ({previa.participantesIdentificados} participante(s))
            </Button>
          </div>
        </>
      )}

      {/* Resultado sincrónico */}
      {resultado && (
        <Card className="border-emerald-500/40">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Carga completada
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-[13px]">
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded border p-3 text-center">
                <div className="text-2xl font-semibold text-emerald-700 dark:text-emerald-400">
                  {resultado.estudiosCreados}
                </div>
                <div className="text-[11px] text-muted-foreground">Estudios creados</div>
              </div>
              <div className="rounded border p-3 text-center">
                <div className="text-2xl font-semibold">
                  {resultado.resultadosGuardados}
                </div>
                <div className="text-[11px] text-muted-foreground">Mediciones registradas</div>
              </div>
              <div className="rounded border p-3 text-center">
                <div className={cn('text-2xl font-semibold',
                  resultado.archivosOmitidos > 0 ? 'text-amber-600' : 'text-muted-foreground')}>
                  {resultado.archivosOmitidos}
                </div>
                <div className="text-[11px] text-muted-foreground">Archivos omitidos</div>
              </div>
            </div>
            {resultado.avisos.length > 0 && (
              <div className="mt-3 max-h-32 overflow-auto rounded border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                {resultado.avisos.map((a, i) => <p key={i}>{a}</p>)}
              </div>
            )}
            <Button variant="outline" size="sm" onClick={reiniciar}>Cargar más archivos</Button>
          </CardContent>
        </Card>
      )}

      {/* Proceso asíncrono */}
      {procesoAsync && (
        <Card className="border-blue-500/40">
          <CardContent className="flex items-center gap-3 py-4 text-[13px]">
            <Loader2 className="h-5 w-5 animate-spin text-blue-600" />
            <div>
              <p className="font-medium">La carga se está procesando en segundo plano</p>
              <p className="text-muted-foreground">
                Se le enviará un correo electrónico cuando termine. Puede cerrar esta página.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

function FilaArchivo({ archivo }: { archivo: ArchivoPrevisualizado }) {
  const identificado = archivo.idPaciente != null
  const tieneAvisos = archivo.avisos.length > 0

  return (
    <tr className="hover:bg-muted/40">
      <td className="border-b px-3 py-1.5">
        <span className="font-mono text-[11px]">{archivo.nombreArchivo}</span>
      </td>
      <td className="border-b px-3 py-1.5">
        <Badge variant="outline"
               className={cn('text-[10px]', COLOR_SCAN[archivo.tipoScan])}>
          {ETIQUETA_SCAN[archivo.tipoScan] ?? archivo.tipoScan}
        </Badge>
      </td>
      <td className="border-b px-3 py-1.5 font-mono text-[11px]">
        {archivo.codigoPaciente ?? '—'}
      </td>
      <td className="border-b px-3 py-1.5">
        {identificado ? (
          <span className="flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-emerald-600" />
            <span>{archivo.folioParticipante}</span>
            {archivo.nombrePaciente && (
              <span className="text-muted-foreground">— {archivo.nombrePaciente}</span>
            )}
          </span>
        ) : (
          <span className="text-muted-foreground">No identificado</span>
        )}
      </td>
      <td className="border-b px-3 py-1.5 text-right tabular-nums">
        {archivo.totalMediciones}
      </td>
      <td className="border-b px-3 py-1.5">
        {tieneAvisos ? (
          <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400"
                title={archivo.avisos.join('\n')}>
            <FileWarning className="h-3.5 w-3.5" />
            {archivo.avisos.length} aviso(s)
          </span>
        ) : identificado ? (
          <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />Listo
          </span>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  )
}
