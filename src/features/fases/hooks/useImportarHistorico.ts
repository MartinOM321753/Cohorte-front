import { useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  importarHistorico,
  type EntidadImportable,
} from '../api/importarHistorico.api'

/**
 * Mutación para enviar un archivo de carga histórica contra una fase concreta.
 * Invalida los caches de la entidad cargada para que el listado refleje los
 * nuevos registros una vez el backend termine el procesamiento.
 */
export function useImportarHistorico() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({
      entidad,
      idFase,
      archivo,
    }: {
      entidad: EntidadImportable
      idFase: number
      archivo: File
    }) => importarHistorico(entidad, idFase, archivo),
    onSuccess: (resultado) => {
      const entidadToKey: Record<EntidadImportable, string> = {
        participantes: 'pacientes',
        muestras: 'muestras',
        estudios: 'estudios',
        'resultados-examen': 'resultados-examen',
        protocolos: 'protocolos',
      }
      queryClient.invalidateQueries({ queryKey: [entidadToKey[resultado.entidad]] })
      toast.success(
        `Carga aceptada · ${resultado.filasLeidas} filas · fase ${resultado.codigoFase}`,
      )
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'No se pudo enviar el archivo'
      toast.error(message)
    },
  })
}
