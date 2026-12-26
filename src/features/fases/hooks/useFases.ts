import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  getFases,
  getFaseActiva,
  getFaseById,
  createFase,
  updateFase,
  activarFase,
  getResumenPorFase,
  cambiarFaseIngresoPaciente,
  cambiarFaseMuestra,
  cambiarFaseEstudio,
  cambiarFaseResultadoExamen,
  cambiarFaseProtocolo,
} from '../api/fases.api'
import type { FaseRequestDTO, CambioFaseRequestDTO } from '@/types/api'

// ============================================
// QUERIES
// ============================================

export function useGetFases() {
  return useQuery({
    queryKey: ['fases'],
    queryFn: getFases,
    // El catálogo cambia poco; tiene sentido mantenerlo fresco por media hora.
    staleTime: 30 * 60 * 1000,
  })
}

export function useGetFaseActiva() {
  return useQuery({
    queryKey: ['fases', 'activa'],
    queryFn: getFaseActiva,
    staleTime: 30 * 60 * 1000,
  })
}

export function useGetFaseById(id: number | null) {
  return useQuery({
    queryKey: ['fases', 'id', id],
    queryFn: () => getFaseById(id as number),
    enabled: id !== null,
  })
}

export function useGetResumenPorFase() {
  return useQuery({
    queryKey: ['fases', 'resumen'],
    queryFn: getResumenPorFase,
  })
}

// ============================================
// MUTATIONS
// ============================================

function invalidateFases(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: ['fases'] })
}

export function useCreateFase() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: FaseRequestDTO) => createFase(data),
    onSuccess: () => {
      invalidateFases(queryClient)
      toast.success('Fase creada exitosamente')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'Error al crear la fase'
      toast.error(message)
    },
  })
}

export function useUpdateFase() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: FaseRequestDTO }) => updateFase(id, data),
    onSuccess: () => {
      invalidateFases(queryClient)
      toast.success('Fase actualizada exitosamente')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'Error al actualizar la fase'
      toast.error(message)
    },
  })
}

/**
 * Activa una fase. Backend ejecuta de forma transaccional: actualiza la
 * bandera, refresca dashboards, notifica servicios y manda aviso a usuarios.
 * Invalidamos TODO porque cambia el default implícito de muchas vistas.
 */
export function useActivarFase() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => activarFase(id),
    onSuccess: (fase) => {
      queryClient.invalidateQueries({ queryKey: ['fases'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['pacientes'] })
      queryClient.invalidateQueries({ queryKey: ['muestras'] })
      queryClient.invalidateQueries({ queryKey: ['biobanco'] })
      queryClient.invalidateQueries({ queryKey: ['estudios'] })
      queryClient.invalidateQueries({ queryKey: ['resultados-examen'] })
      queryClient.invalidateQueries({ queryKey: ['examenes'] })
      queryClient.invalidateQueries({ queryKey: ['protocolos'] })
      toast.success(`Fase activa: ${fase.codigo} – ${fase.nombre}`)
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'No se pudo activar la fase'
      toast.error(message)
    },
  })
}

// ── Overrides (admin) ────────────────────────────────────────────────────────

export function useCambiarFaseIngresoPaciente() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ uuid, data }: { uuid: string; data: CambioFaseRequestDTO }) =>
      cambiarFaseIngresoPaciente(uuid, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pacientes'] })
      toast.success('Fase de ingreso actualizada')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'No se pudo cambiar la fase de ingreso'
      toast.error(message)
    },
  })
}

export function useCambiarFaseMuestra() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CambioFaseRequestDTO }) =>
      cambiarFaseMuestra(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['muestras'] })
      queryClient.invalidateQueries({ queryKey: ['biobanco'] })
      toast.success('Fase de la muestra actualizada')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'No se pudo cambiar la fase de la muestra'
      toast.error(message)
    },
  })
}

export function useCambiarFaseEstudio() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CambioFaseRequestDTO }) =>
      cambiarFaseEstudio(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['estudios'] })
      toast.success('Fase del estudio actualizada')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'No se pudo cambiar la fase del estudio'
      toast.error(message)
    },
  })
}

export function useCambiarFaseResultadoExamen() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CambioFaseRequestDTO }) =>
      cambiarFaseResultadoExamen(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['resultados-examen'] })
      queryClient.invalidateQueries({ queryKey: ['examenes'] })
      toast.success('Fase del resultado actualizada')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'No se pudo cambiar la fase del resultado'
      toast.error(message)
    },
  })
}

export function useCambiarFaseProtocolo() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: CambioFaseRequestDTO }) =>
      cambiarFaseProtocolo(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['protocolos'] })
      queryClient.invalidateQueries({ queryKey: ['biobanco'] })
      toast.success('Fase del protocolo actualizada')
    },
    onError: (error: any) => {
      const message = error.response?.data?.message ?? 'No se pudo cambiar la fase del protocolo'
      toast.error(message)
    },
  })
}
