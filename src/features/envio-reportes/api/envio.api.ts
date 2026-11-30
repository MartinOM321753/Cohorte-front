import axiosInstance from '@/lib/axiosInstance'
import type { ApiResponse } from '@/types/api'

const BASE = '/reportes/envio'

// --- Tipos ---

export interface EnvioMasivoRequest {
  participanteUuids: string[]
  plantillaIds: number[]
  documentoRefs: string[]
  mensajePersonalizado: string | null
  incluirMensaje: boolean
  correosCC: string[]
  correosBCC: string[]
}

export interface EnvioMasivoResponse {
  id: number
  uuid: string
  estado: string
  totalDestinatarios: number
  enviados: number
  fallidos: number
  incluirMensaje: boolean
  incluirDocumentos: boolean
  fechaCreacion: string
  fechaFinalizacion: string | null
}

export interface DestinatarioProgreso {
  participanteUuid: string
  nombreParticipante: string
  email: string | null
  estado: string
  error: string | null
  adjuntosSolicitados: number
  adjuntosCantidad: number
  observaciones: string | null
  fechaEnvio: string | null
}

export interface EnvioProgreso {
  uuid: string
  estado: string
  total: number
  enviados: number
  fallidos: number
  fechaCreacion: string
  fechaFinalizacion: string | null
  destinatarios: DestinatarioProgreso[]
}

export interface DocumentoItem {
  ref: string
  nombre: string
  mimeType: string
  tamanioBytes: number
  origen: string
}

export interface DocumentosParticipante {
  participanteUuid: string
  participanteNombre: string
  participanteFolio: string
  documentos: DocumentoItem[]
}

// --- Peticiones ---

export async function iniciarEnvioMasivo(body: EnvioMasivoRequest): Promise<EnvioMasivoResponse> {
  const { data } = await axiosInstance.post<ApiResponse<EnvioMasivoResponse>>(BASE, body)
  return data.data
}

export async function consultarProgreso(uuid: string): Promise<EnvioProgreso> {
  const { data } = await axiosInstance.get<ApiResponse<EnvioProgreso>>(`${BASE}/${uuid}/progreso`)
  return data.data
}

export async function listarHistorial(): Promise<EnvioMasivoResponse[]> {
  const { data } = await axiosInstance.get<ApiResponse<EnvioMasivoResponse[]>>(`${BASE}/historial`)
  return data.data
}

export async function listarDocumentosDisponibles(uuids: string[]): Promise<DocumentosParticipante[]> {
  const { data } = await axiosInstance.post<ApiResponse<DocumentosParticipante[]>>(
    `${BASE}/documentos-disponibles`,
    { participanteUuids: uuids },
  )
  return data.data
}
