import { useCallback, useMemo, useRef, useState } from 'react'
import {
  Beaker,
  ClipboardList,
  FileSpreadsheet,
  History,
  Loader2,
  Microscope,
  ShieldAlert,
  Upload,
  Users,
  X,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/layout/PageHeader'
import { cn } from '@/lib/utils'
import { FaseSelector } from '../components/FaseSelector'
import { FaseBadge } from '../components/FaseBadge'
import { useGetFases } from '../hooks/useFases'
import { useImportarHistorico } from '../hooks/useImportarHistorico'
import type { EntidadImportable } from '../api/importarHistorico.api'
import type { Fase } from '@/types/api'

interface EntidadDef {
  valor: EntidadImportable
  label: string
  descripcion: string
  icon: typeof Users
}

const ENTIDADES: EntidadDef[] = [
  {
    valor: 'participantes',
    label: 'Participantes',
    descripcion: 'Padrón reclutado en la fase. Se les asigna faseIngreso.',
    icon: Users,
  },
  {
    valor: 'muestras',
    label: 'Muestras',
    descripcion: 'Tubos primarios y alícuotas recolectadas en la fase.',
    icon: Beaker,
  },
  {
    valor: 'estudios',
    label: 'Estudios médicos',
    descripcion: 'Expedientes y parámetros clínicos.',
    icon: Microscope,
  },
  {
    valor: 'resultados-examen',
    label: 'Resultados de examen',
    descripcion: 'Valores de laboratorio con fecha y unidad.',
    icon: FileSpreadsheet,
  },
  {
    valor: 'protocolos',
    label: 'Protocolos',
    descripcion: 'Recetarios de recolección usados en la fase.',
    icon: ClipboardList,
  },
]

const EXTENSIONES_PERMITIDAS = ['.xlsx', '.xls', '.csv']
const MAX_SIZE_MB = 25

export default function ImportarHistoricoPage() {
  const { data: fases } = useGetFases()
  const faseActiva = useMemo(() => fases?.find((f) => f.activa), [fases])

  const [entidad, setEntidad] = useState<EntidadImportable>('participantes')
  const [idFase, setIdFase] = useState<number | undefined>(undefined)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const importar = useImportarHistorico()
  const faseSeleccionada: Fase | undefined = useMemo(
    () => fases?.find((f) => f.id === idFase),
    [fases, idFase],
  )

  const validarArchivo = (file: File) => {
    const ext = file.name.toLowerCase().slice(file.name.lastIndexOf('.'))
    if (!EXTENSIONES_PERMITIDAS.includes(ext)) {
      toast.error(`Formato no soportado. Use ${EXTENSIONES_PERMITIDAS.join(', ')}`)
      return false
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      toast.error(`El archivo excede los ${MAX_SIZE_MB} MB`)
      return false
    }
    return true
  }

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    const file = e.dataTransfer.files[0]
    if (file && validarArchivo(file)) setArchivo(file)
  }, [])

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && validarArchivo(file)) setArchivo(file)
  }

  const puedeEnviar = Boolean(idFase && archivo && !importar.isPending)

  const onEnviar = async () => {
    if (!idFase || !archivo) return
    try {
      await importar.mutateAsync({ entidad, idFase, archivo })
      setArchivo(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch {
      // Toast ya lo muestra el hook.
    }
  }

  const activaSeleccionada = idFase != null && idFase === faseActiva?.id

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Importar datos históricos"
        subtitle="Cargar participantes, muestras, estudios o resultados de fases anteriores."
      />

      <Alert>
        <History className="h-4 w-4" strokeWidth={1.75} />
        <AlertDescription>
          Esta pantalla asigna la <strong>fase elegida</strong> a cada registro del archivo,
          no la fase activa del sistema. Úsala solo para cargar datos retroactivos.
          La carga diaria ocurre en el flujo normal de cada módulo.
        </AlertDescription>
      </Alert>

      {/* Tipo de carga */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight">1. ¿Qué vas a cargar?</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ENTIDADES.map((e) => {
            const Icon = e.icon
            const seleccionado = entidad === e.valor
            return (
              <button
                key={e.valor}
                type="button"
                onClick={() => setEntidad(e.valor)}
                className={cn(
                  'rounded-lg border bg-card p-3 text-left transition-colors hover:border-primary/40',
                  seleccionado && 'border-primary ring-1 ring-primary bg-primary/5',
                )}
              >
                <div className="flex items-start gap-2">
                  <Icon
                    className={cn(
                      'h-5 w-5 mt-0.5 shrink-0',
                      seleccionado ? 'text-primary' : 'text-muted-foreground',
                    )}
                  />
                  <div>
                    <p className="text-sm font-medium">{e.label}</p>
                    <p className="text-xs text-muted-foreground">{e.descripcion}</p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* Fase destino */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight">2. Fase de destino</h2>
        <div className="grid gap-3 sm:max-w-md">
          <Label htmlFor="idFase">Fase a la que pertenecen los registros</Label>
          <FaseSelector
            id="idFase"
            value={idFase}
            onChange={setIdFase}
            placeholder="Seleccione la fase histórica"
          />
          {faseSeleccionada && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Los registros se marcarán como:</span>
              <FaseBadge fase={faseSeleccionada} display="full" />
            </div>
          )}
          {activaSeleccionada && (
            <Alert variant="destructive">
              <ShieldAlert className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Seleccionaste la <strong>fase activa</strong>. Para captura diaria usa el
                flujo normal de cada módulo. Continúa solo si realmente quieres cargar
                registros masivos a la fase en curso.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </section>

      {/* Archivo */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-tight">3. Archivo</h2>
        <Card
          className={cn(
            'border-2 border-dashed transition-colors',
            dragActive ? 'border-primary bg-primary/5' : 'border-border',
          )}
          onDragOver={(e) => {
            e.preventDefault()
            setDragActive(true)
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={onDrop}
        >
          <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            {archivo ? (
              <>
                <FileSpreadsheet className="h-10 w-10 text-primary" />
                <div>
                  <p className="font-medium">{archivo.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(archivo.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setArchivo(null)
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                >
                  <X className="h-3.5 w-3.5 mr-1" /> Quitar
                </Button>
              </>
            ) : (
              <>
                <Upload className="h-10 w-10 text-muted-foreground" />
                <div>
                  <p className="font-medium">Arrastra un archivo aquí</p>
                  <p className="text-xs text-muted-foreground">
                    Formatos: {EXTENSIONES_PERMITIDAS.join(', ')} · Máx. {MAX_SIZE_MB} MB
                  </p>
                </div>
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()}>
                  Seleccionar archivo
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept={EXTENSIONES_PERMITIDAS.join(',')}
                  onChange={onFileSelect}
                />
              </>
            )}
          </CardContent>
        </Card>
      </section>

      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setArchivo(null)
            setIdFase(undefined)
            setEntidad('participantes')
            if (fileInputRef.current) fileInputRef.current.value = ''
          }}
          disabled={importar.isPending}
        >
          Limpiar
        </Button>
        <Button type="button" onClick={onEnviar} disabled={!puedeEnviar}>
          {importar.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          Enviar a procesamiento
        </Button>
      </div>
    </div>
  )
}
