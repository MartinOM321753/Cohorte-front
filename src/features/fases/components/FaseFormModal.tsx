import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { faseSchema, type FaseFormData } from '../schemas/fase.schema'
import { useCreateFase, useUpdateFase } from '../hooks/useFases'
import type { Fase } from '@/types/api'

interface FaseFormModalProps {
  open: boolean
  onClose: () => void
  fase?: Fase | null
  nextOrden?: number
}

export function FaseFormModal({ open, onClose, fase, nextOrden }: FaseFormModalProps) {
  const create = useCreateFase()
  const update = useUpdateFase()

  const isEdit = Boolean(fase)
  const isSubmitting = create.isPending || update.isPending

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FaseFormData>({
    resolver: zodResolver(faseSchema),
    defaultValues: {
      codigo: '',
      nombre: '',
      descripcion: '',
      orden: 1,
      fechaInicio: '',
      fechaFin: '',
    },
  })

  useEffect(() => {
    if (!open) return
    if (fase) {
      reset({
        codigo: fase.codigo,
        nombre: fase.nombre,
        descripcion: fase.descripcion ?? '',
        orden: fase.orden,
        fechaInicio: fase.fechaInicio ?? '',
        fechaFin: fase.fechaFin ?? '',
      })
    } else {
      reset({
        codigo: '',
        nombre: '',
        descripcion: '',
        orden: nextOrden ?? 1,
        fechaInicio: '',
        fechaFin: '',
      })
    }
  }, [open, fase, nextOrden, reset])

  async function onSubmit(data: FaseFormData) {
    const payload = {
      codigo: data.codigo,
      nombre: data.nombre,
      descripcion: data.descripcion ?? undefined,
      orden: data.orden,
      fechaInicio: data.fechaInicio ?? undefined,
      fechaFin: data.fechaFin ?? undefined,
    }
    try {
      if (fase) {
        await update.mutateAsync({ id: fase.id, data: payload })
      } else {
        await create.mutateAsync(payload)
      }
      onClose()
    } catch {
      // Toast already shown by the hook.
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Editar fase' : 'Nueva fase'}</DialogTitle>
          <DialogDescription>
            Las fases ordenan cronológicamente el estudio longitudinal. El código ("F1",
            "F2"…) se usa como prefijo visible en etiquetas y filtros.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-[1fr_120px] gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="nombre">Nombre</Label>
              <Input id="nombre" {...register('nombre')} />
              {errors.nombre && (
                <p className="text-xs text-destructive">{errors.nombre.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="codigo">Código</Label>
              <Input
                id="codigo"
                className="font-mono uppercase"
                placeholder="F1"
                {...register('codigo', {
                  onChange: (e) => {
                    e.target.value = e.target.value.toUpperCase()
                  },
                })}
              />
              {errors.codigo && (
                <p className="text-xs text-destructive">{errors.codigo.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="descripcion">Descripción (opcional)</Label>
            <Textarea
              id="descripcion"
              rows={2}
              {...register('descripcion')}
              placeholder="Qué abarca esta fase, fechas aproximadas, notas internas…"
            />
            {errors.descripcion && (
              <p className="text-xs text-destructive">{errors.descripcion.message}</p>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="orden">Orden</Label>
              <Input
                id="orden"
                type="number"
                min={1}
                {...register('orden', { valueAsNumber: true })}
              />
              {errors.orden && (
                <p className="text-xs text-destructive">{errors.orden.message}</p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fechaInicio">Inicio</Label>
              <Input id="fechaInicio" type="date" {...register('fechaInicio')} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="fechaFin">Fin</Label>
              <Input id="fechaFin" type="date" {...register('fechaFin')} />
              {errors.fechaFin && (
                <p className="text-xs text-destructive">{errors.fechaFin.message}</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? 'Guardar' : 'Crear fase'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
