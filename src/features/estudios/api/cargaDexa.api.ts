import axiosInstance from '@/lib/axiosInstance'
import type { ApiResponse } from '@/types/api'

export interface DemograficosDexa {
  codigoPaciente: string | null
  nombrePaciente: string | null
  sexo: string | null
  etnia: string | null
  scanId: string | null
}

export interface ArchivoPrevisualizado {
  nombreArchivo: string
  tipoScan: string
  codigoPaciente: string | null
  nombrePaciente: string | null
  folioParticipante: string | null
  idPaciente: number | null
  totalMediciones: number
  avisos: string[]
  mediciones: Record<string, Record<string, number>>
}

export interface PrevisualizacionDexa {
  totalArchivos: number
  archivosReconocidos: number
  participantesIdentificados: number
  archivosConError: number
  archivos: ArchivoPrevisualizado[]
}

export interface ResultadoCargaDexa {
  estudiosCreados: number
  resultadosGuardados: number
  archivosOmitidos: number
  avisos: string[]
}

export async function previsualizarDexa(
  archivos: File[],
): Promise<PrevisualizacionDexa> {
  const form = new FormData()
  archivos.forEach((f) => form.append('archivos', f))

  const res = await axiosInstance.post<ApiResponse<PrevisualizacionDexa>>(
    '/dexa/previsualizar',
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return res.data.data
}

export async function confirmarDexa(
  archivos: File[],
): Promise<ResultadoCargaDexa | null> {
  const form = new FormData()
  archivos.forEach((f) => form.append('archivos', f))

  const res = await axiosInstance.post<ApiResponse<ResultadoCargaDexa | null>>(
    '/dexa/confirmar',
    form,
    { headers: { 'Content-Type': 'multipart/form-data' } },
  )
  return res.data.data
}
