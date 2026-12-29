import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  iniciarEnvioMasivo, consultarProgreso, listarHistorial,
  listarDocumentosDisponibles,
  type EnvioMasivoRequest,
} from '../api/envio.api'

const CLAVE_HISTORIAL = ['envioReportes', 'historial'] as const

export function useIniciarEnvio() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: EnvioMasivoRequest) => iniciarEnvioMasivo(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: CLAVE_HISTORIAL })
      toast.success('Envío masivo iniciado. Se procesará en segundo plano.')
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message ?? 'No se pudo iniciar el envío')
    },
  })
}

export function useProgreso(uuid: string | null) {
  return useQuery({
    queryKey: ['envioReportes', 'progreso', uuid],
    queryFn: () => consultarProgreso(uuid as string),
    enabled: !!uuid,
    refetchInterval: (query) => {
      const estado = query.state.data?.estado
      if (estado === 'COMPLETADO' || estado === 'COMPLETADO_CON_ERRORES' || estado === 'CANCELADO') {
        return false
      }
      return 2000
    },
  })
}

export function useHistorialEnvios(habilitado = true) {
  return useQuery({
    queryKey: CLAVE_HISTORIAL,
    queryFn: listarHistorial,
    enabled: habilitado,
  })
}

export function useDocumentosDisponibles(uuids: string[], habilitado = true) {
  return useQuery({
    queryKey: ['envioReportes', 'documentos', ...[...uuids].sort((a, b) => a.localeCompare(b))],
    queryFn: () => listarDocumentosDisponibles(uuids),
    enabled: habilitado && uuids.length > 0,
  })
}
