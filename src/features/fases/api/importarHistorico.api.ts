import api from '@/lib/axiosInstance'
import type { ApiResponse } from '@/types/api'

/** Entidades que admiten carga histórica contra una fase pasada. */
export type EntidadImportable =
  | 'participantes'
  | 'muestras'
  | 'estudios'
  | 'resultados-examen'
  | 'protocolos'

/** Resumen devuelto por el backend al terminar la carga histórica. */
export interface ResultadoImportacionHistorica {
  entidad: EntidadImportable
  idFase: number
  codigoFase: string
  filasLeidas: number
  registrosCreados: number
  registrosOmitidos: number
  errores: string[]
  avisos: string[]
}

/**
 * Sube un archivo para ingesta histórica contra una fase específica.
 * Backend procesa en segundo plano y notifica al usuario al terminar; la
 * respuesta inmediata es el acuse con los contadores iniciales.
 */
export async function importarHistorico(
  entidad: EntidadImportable,
  idFase: number,
  archivo: File,
) {
  const formData = new FormData()
  formData.append('archivo', archivo)

  const response = await api.post<ApiResponse<ResultadoImportacionHistorica>>(
    `/importar-historico/${entidad}`,
    formData,
    {
      params: { idFase },
      headers: { 'Content-Type': 'multipart/form-data' },
    },
  )
  return response.data.data
}
