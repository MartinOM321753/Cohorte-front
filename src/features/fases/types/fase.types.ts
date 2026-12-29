import type { Fase, FaseResumen } from '@/types/api'

export type { Fase, FaseResumen }

/** Alias claros para componentes genéricos. */
export type EntidadConFase =
  | 'paciente'
  | 'muestra'
  | 'estudio'
  | 'resultado-examen'
  | 'protocolo'

export interface FaseFilterValue {
  /** IDs seleccionados. Vacío = todas las fases. */
  ids: number[]
}
