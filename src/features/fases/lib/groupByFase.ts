import type { FaseResumen } from '@/types/api'

export interface FaseGroup<T> {
  fase: FaseResumen | null
  items: T[]
}

/**
 * Agrupa items por fase y ordena:
 * 1. Fase activa primero
 * 2. Resto por `fase.id` descendente (más reciente primero)
 * 3. Items sin fase al final
 */
export function groupByFase<T>(
  items: T[],
  getFase: (item: T) => FaseResumen | undefined | null,
  activaId?: number | null,
): FaseGroup<T>[] {
  const map = new Map<number | 'sin', { fase: FaseResumen | null; items: T[] }>()

  for (const item of items) {
    const fase = getFase(item) ?? null
    const key = fase?.id ?? 'sin'
    if (!map.has(key)) {
      map.set(key, { fase, items: [] })
    }
    map.get(key)!.items.push(item)
  }

  const groups = [...map.values()]

  groups.sort((a, b) => {
    if (a.fase === null && b.fase === null) return 0
    if (a.fase === null) return 1
    if (b.fase === null) return -1
    if (activaId != null) {
      if (a.fase.id === activaId && b.fase.id !== activaId) return -1
      if (b.fase.id === activaId && a.fase.id !== activaId) return 1
    }
    return b.fase.id - a.fase.id
  })

  return groups
}
