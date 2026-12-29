import { useMemo } from 'react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useGetFases } from '../hooks/useFases'
import type { Fase } from '@/types/api'

interface FaseSelectorProps {
  value?: number
  onChange: (id: number) => void
  /** Si false, también permite elegir fases con `activa=false` (p. ej. carga histórica). */
  soloActivas?: boolean
  disabled?: boolean
  placeholder?: string
  id?: string
}

/** Select simple de una sola fase. Para formularios de captura y override. */
export function FaseSelector({
  value,
  onChange,
  soloActivas = false,
  disabled = false,
  placeholder = 'Seleccione una fase',
  id,
}: FaseSelectorProps) {
  const { data: fases, isLoading } = useGetFases()

  const opciones = useMemo<Fase[]>(() => {
    if (!fases) return []
    return soloActivas ? fases.filter((f) => f.activa) : fases
  }, [fases, soloActivas])

  return (
    <Select
      value={value !== undefined ? String(value) : undefined}
      onValueChange={(v) => onChange(Number(v))}
      disabled={disabled || isLoading}
    >
      <SelectTrigger id={id}>
        <SelectValue placeholder={isLoading ? 'Cargando…' : placeholder} />
      </SelectTrigger>
      <SelectContent>
        {opciones.map((fase) => (
          <SelectItem key={fase.id} value={String(fase.id)}>
            <span className="font-mono mr-2">{fase.codigo}</span>
            <span className="text-muted-foreground">{fase.nombre}</span>
            {fase.activa && (
              <span className="ml-2 text-[10px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                activa
              </span>
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
