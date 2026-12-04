import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { FaseResumen } from '@/types/api'

interface FaseBadgeProps {
  fase?: FaseResumen | null
  /** Si true, atenúa el badge — usado para registros de fases ya cerradas. */
  historico?: boolean
  className?: string
  /** `full` muestra código + nombre; `code` solo el código ("F4"). */
  display?: 'full' | 'code'
  title?: string
}

/**
 * Pastilla con el código de fase. Los registros sin fase (datos pre-migración)
 * se renderizan con un guión para que la fila no quede vacía.
 */
export function FaseBadge({
  fase,
  historico = false,
  className,
  display = 'code',
  title,
}: FaseBadgeProps) {
  if (!fase) {
    return (
      <span className={cn('text-xs text-muted-foreground', className)} title="Sin fase asignada">
        —
      </span>
    )
  }

  const label = display === 'full' ? `${fase.codigo} · ${fase.nombre}` : fase.codigo

  return (
    <Badge
      variant={historico ? 'outline' : 'secondary'}
      className={cn('font-mono', historico && 'opacity-70', className)}
      title={title ?? `${fase.codigo} – ${fase.nombre}`}
    >
      {label}
    </Badge>
  )
}
