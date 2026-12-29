import { useEffect } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2, ShieldAlert } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { cambioFaseSchema, type CambioFaseFormData } from '../schemas/fase.schema'
import { FaseSelector } from './FaseSelector'
import {
  useCambiarFaseEstudio,
  useCambiarFaseIngresoPaciente,
  useCambiarFaseMuestra,
  useCambiarFaseProtocolo,
  useCambiarFaseResultadoExamen,
} from '../hooks/useFases'
import { FaseBadge } from './FaseBadge'
import type { FaseResumen } from '@/types/api'

export type EntidadConFaseTarget =
  | { entidad: 'paciente'; uuid: string; etiqueta: string; faseActual?: FaseResumen }
  | { entidad: 'muestra'; uuid: string; etiqueta: string; faseActual?: FaseResumen }
  | { entidad: 'estudio'; id: number; etiqueta: string; faseActual?: FaseResumen }
  | { entidad: 'resultado-examen'; uuid: string; etiqueta: string; faseActual?: FaseResumen }
  | { entidad: 'protocolo'; id: number; etiqueta: string; faseActual?: FaseResumen }

const LABELS: Record<EntidadConFaseTarget['entidad'], { singular: string; preposicion: string }> = {
  paciente: { singular: 'participante', preposicion: 'de ingreso del' },
  muestra: { singular: 'muestra', preposicion: 'de la' },
  estudio: { singular: 'estudio', preposicion: 'del' },
  'resultado-examen': { singular: 'resultado', preposicion: 'del' },
  protocolo: { singular: 'protocolo', preposicion: 'del' },
}

interface CambiarFaseDialogProps {
  open: boolean
  onClose: () => void
  target: EntidadConFaseTarget | null
}

/**
 * Diálogo administrativo para cambiar la fase de un registro ya creado.
 * Requiere permiso FASE_OVERRIDE. Backend registra el cambio en bitácora.
 */
export function CambiarFaseDialog({ open, onClose, target }: CambiarFaseDialogProps) {
  const cambiarPaciente = useCambiarFaseIngresoPaciente()
  const cambiarMuestra = useCambiarFaseMuestra()
  const cambiarEstudio = useCambiarFaseEstudio()
  const cambiarResultado = useCambiarFaseResultadoExamen()
  const cambiarProtocolo = useCambiarFaseProtocolo()

  const isSubmitting =
    cambiarPaciente.isPending ||
    cambiarMuestra.isPending ||
    cambiarEstudio.isPending ||
    cambiarResultado.isPending ||
    cambiarProtocolo.isPending

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CambioFaseFormData>({
    resolver: zodResolver(cambioFaseSchema),
    defaultValues: { idFase: 0, motivo: '' },
  })

  useEffect(() => {
    if (open) reset({ idFase: target?.faseActual?.id ?? 0, motivo: '' })
  }, [open, target, reset])

  async function onSubmit(data: CambioFaseFormData) {
    if (!target) return
    const payload = { idFase: data.idFase, motivo: data.motivo }
    try {
      switch (target.entidad) {
        case 'paciente':
          await cambiarPaciente.mutateAsync({ uuid: target.uuid, data: payload })
          break
        case 'muestra':
          await cambiarMuestra.mutateAsync({ uuid: target.uuid, data: payload })
          break
        case 'estudio':
          await cambiarEstudio.mutateAsync({ id: target.id, data: payload })
          break
        case 'resultado-examen':
          await cambiarResultado.mutateAsync({ uuid: target.uuid, data: payload })
          break
        case 'protocolo':
          await cambiarProtocolo.mutateAsync({ id: target.id, data: payload })
          break
      }
      onClose()
    } catch {
      // Toast ya lo levantó el hook.
    }
  }

  const labels = target ? LABELS[target.entidad] : null

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-500" />
            Cambiar fase {labels?.preposicion} {labels?.singular}
          </DialogTitle>
          <DialogDescription>
            Esta operación cambia la fase registrada pero <strong>no re-genera etiquetas</strong>.
            Queda constancia en la bitácora del sistema.
          </DialogDescription>
        </DialogHeader>

        {target && (
          <div className="rounded-md border bg-muted/40 px-3 py-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Registro</p>
                <p className="font-mono text-sm truncate">{target.etiqueta}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs text-muted-foreground">Fase actual</p>
                <FaseBadge fase={target.faseActual} />
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="idFase">Nueva fase *</Label>
            <Controller
              control={control}
              name="idFase"
              render={({ field }) => (
                <FaseSelector
                  id="idFase"
                  value={field.value || undefined}
                  onChange={(id) => field.onChange(id)}
                  disabled={isSubmitting}
                />
              )}
            />
            {errors.idFase && (
              <p className="text-xs text-destructive">{errors.idFase.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="motivo">Motivo *</Label>
            <Textarea
              id="motivo"
              rows={3}
              placeholder="Describa por qué se corrige la fase de este registro…"
              disabled={isSubmitting}
              {...register('motivo')}
            />
            {errors.motivo && (
              <p className="text-xs text-destructive">{errors.motivo.message}</p>
            )}
          </div>

          <Alert>
            <AlertDescription className="text-xs">
              El prefijo de fase en etiquetas ya impresas se conserva. Solo cambia la
              fase lógica usada por filtros, analítica y reportes.
            </AlertDescription>
          </Alert>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Cambiar fase
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
