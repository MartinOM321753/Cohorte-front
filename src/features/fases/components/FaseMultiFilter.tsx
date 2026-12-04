import { useMemo } from 'react'
import { Check, ChevronDown, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import { useGetFases } from '../hooks/useFases'

interface FaseMultiFilterProps {
  value: number[]
  onChange: (ids: number[]) => void
  className?: string
  /** Texto cuando no hay ninguna fase seleccionada. */
  emptyLabel?: string
}

/**
 * Filtro multi-select de fases. Vacío = todas las fases visibles.
 * Pensado para las tablas de participantes, muestras, estudios, resultados y
 * para la analítica (donde se comparan fases lado a lado).
 */
export function FaseMultiFilter({
  value,
  onChange,
  className,
  emptyLabel = 'Todas las fases',
}: FaseMultiFilterProps) {
  const { data: fases } = useGetFases()

  const selectedCount = value.length
  const label = useMemo(() => {
    if (!fases || selectedCount === 0) return emptyLabel
    if (selectedCount === 1) {
      const fase = fases.find((f) => f.id === value[0])
      return fase ? `${fase.codigo} – ${fase.nombre}` : emptyLabel
    }
    const codigos = value
      .map((id) => fases.find((f) => f.id === id)?.codigo)
      .filter(Boolean)
      .join(', ')
    return codigos || emptyLabel
  }, [fases, value, selectedCount, emptyLabel])

  function toggle(id: number) {
    if (value.includes(id)) {
      onChange(value.filter((v) => v !== id))
    } else {
      onChange([...value, id])
    }
  }

  function selectAll() {
    onChange([])
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn('h-9 justify-between gap-2 min-w-[180px]', className)}
        >
          <span className="flex items-center gap-2 truncate">
            <Filter className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate text-left">{label}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[260px] p-1" align="start">
        <button
          type="button"
          onClick={selectAll}
          className={cn(
            'flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent',
            selectedCount === 0 && 'bg-accent/50 font-medium',
          )}
        >
          <span>Todas las fases</span>
          {selectedCount === 0 && <Check className="h-3.5 w-3.5" />}
        </button>
        <div className="my-1 h-px bg-border" />
        {(fases ?? []).map((fase) => {
          const checked = value.includes(fase.id)
          return (
            <button
              key={fase.id}
              type="button"
              onClick={() => toggle(fase.id)}
              className={cn(
                'flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-accent',
                checked && 'bg-accent/50',
              )}
            >
              <span className="flex items-center gap-2">
                <span className="font-mono text-xs">{fase.codigo}</span>
                <span className="text-muted-foreground truncate">{fase.nombre}</span>
                {fase.activa && (
                  <span className="text-[10px] uppercase tracking-wide text-emerald-600 dark:text-emerald-400">
                    activa
                  </span>
                )}
              </span>
              {checked && <Check className="h-3.5 w-3.5 shrink-0" />}
            </button>
          )
        })}
      </PopoverContent>
    </Popover>
  )
}
