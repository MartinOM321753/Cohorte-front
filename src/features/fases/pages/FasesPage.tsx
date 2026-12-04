import { useMemo, useState } from 'react'
import { CalendarClock, CheckCircle2, Loader2, Pencil, Plus, Power } from 'lucide-react'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { FaseFormModal } from '../components/FaseFormModal'
import { useActivarFase, useGetFases } from '../hooks/useFases'
import type { Fase } from '@/types/api'

function fmtFecha(v?: string | null) {
  if (!v) return '—'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return v
  return d.toLocaleDateString('es-MX', { year: 'numeric', month: '2-digit', day: '2-digit' })
}

export default function FasesPage() {
  const { data: fases, isLoading } = useGetFases()
  const activar = useActivarFase()

  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editando, setEditando] = useState<Fase | null>(null)
  const [activando, setActivando] = useState<Fase | null>(null)

  const faseActiva = useMemo(() => fases?.find((f) => f.activa), [fases])
  const nextOrden = useMemo(() => {
    if (!fases || fases.length === 0) return 1
    return Math.max(...fases.map((f) => f.orden)) + 1
  }, [fases])

  function abrirNueva() {
    setEditando(null)
    setIsFormOpen(true)
  }

  function abrirEditar(fase: Fase) {
    setEditando(fase)
    setIsFormOpen(true)
  }

  async function confirmarActivar() {
    if (!activando) return
    try {
      await activar.mutateAsync(activando.id)
    } finally {
      setActivando(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Fases del estudio"
        subtitle="Catálogo de etapas longitudinales · fase activa del sistema · histórico de fases anteriores."
        actions={
          <Button size="sm" onClick={abrirNueva}>
            <Plus className="h-4 w-4 mr-2" />
            Nueva fase
          </Button>
        }
      />

      <Alert>
        <CalendarClock className="h-4 w-4" strokeWidth={1.75} />
        <AlertDescription>
          La <strong>fase activa</strong> es la etapa en curso: toda captura nueva (muestras,
          estudios, resultados, protocolos) se asigna automáticamente a ella salvo que la
          pantalla de carga histórica indique otra. Solo puede haber una activa a la vez.
          Al activar una nueva fase, se refrescan los dashboards y se notifica a los usuarios.
        </AlertDescription>
      </Alert>

      <div className="rounded-lg border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[90px]">Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead className="w-[80px]">Orden</TableHead>
              <TableHead className="w-[120px]">Inicio</TableHead>
              <TableHead className="w-[120px]">Fin</TableHead>
              <TableHead className="w-[120px]">Estado</TableHead>
              <TableHead className="w-[160px] text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-2" /> Cargando…
                </TableCell>
              </TableRow>
            )}

            {!isLoading && (!fases || fases.length === 0) && (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No hay fases registradas. Crea la primera para empezar.
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              fases?.map((fase) => (
                <TableRow key={fase.id}>
                  <TableCell className="font-mono font-medium">{fase.codigo}</TableCell>
                  <TableCell>
                    <div className="font-medium">{fase.nombre}</div>
                    {fase.descripcion && (
                      <div className="text-xs text-muted-foreground line-clamp-1">
                        {fase.descripcion}
                      </div>
                    )}
                  </TableCell>
                  <TableCell>{fase.orden}</TableCell>
                  <TableCell>{fmtFecha(fase.fechaInicio)}</TableCell>
                  <TableCell>{fmtFecha(fase.fechaFin)}</TableCell>
                  <TableCell>
                    {fase.activa ? (
                      <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Activa
                      </Badge>
                    ) : (
                      <Badge variant="outline">Histórica</Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => abrirEditar(fase)}
                        title="Editar"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {!fase.activa && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActivando(fase)}
                          title="Activar como fase actual"
                        >
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>

      <FaseFormModal
        open={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        fase={editando}
        nextOrden={nextOrden}
      />

      <AlertDialog open={activando !== null} onOpenChange={(v) => !v && setActivando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Activar {activando?.codigo} como fase actual</AlertDialogTitle>
            <AlertDialogDescription>
              Desde este momento, toda captura nueva (participantes, muestras, estudios,
              resultados) se asignará a <strong>{activando?.codigo}</strong>.
              {faseActiva && (
                <>
                  {' '}La fase <strong>{faseActiva.codigo}</strong> quedará como histórica.
                </>
              )}
              {' '}Se refrescarán los dashboards y se notificará a los usuarios activos. Esta
              operación queda registrada en bitácora.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={activar.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarActivar} disabled={activar.isPending}>
              {activar.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Activar fase
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
