import api from '@/lib/axiosInstance'
import type {
  ApiResponse,
  Fase,
  FaseRequestDTO,
  FaseResumenAgregado,
  CambioFaseRequestDTO,
} from '@/types/api'

const BASE = '/fases'

// ============================================
// CATÁLOGO
// ============================================

/** Lista completa, ordenada por `orden`. Incluye activas e inactivas. */
export async function getFases() {
  const response = await api.get<ApiResponse<Fase[]>>(BASE)
  return response.data.data
}

/** La fase activa del sistema (default para toda captura nueva). */
export async function getFaseActiva() {
  const response = await api.get<ApiResponse<Fase>>(`${BASE}/activa`)
  return response.data.data
}

export async function getFaseById(id: number) {
  const response = await api.get<ApiResponse<Fase>>(`${BASE}/${id}`)
  return response.data.data
}

export async function createFase(data: FaseRequestDTO) {
  const response = await api.post<ApiResponse<Fase>>(BASE, data)
  return response.data.data
}

export async function updateFase(id: number, data: FaseRequestDTO) {
  const response = await api.put<ApiResponse<Fase>>(`${BASE}/${id}`, data)
  return response.data.data
}

/**
 * Marca la fase como activa (desactiva la anterior en la misma operación).
 * Backend, además, invalida cachés de dashboards, notifica servicios internos
 * y dispara aviso a usuarios — todo transaccional.
 */
export async function activarFase(id: number) {
  const response = await api.post<ApiResponse<Fase>>(`${BASE}/${id}/activar`)
  return response.data.data
}

// ============================================
// RESUMEN AGREGADO PARA DASHBOARD
// ============================================

/** Conteos por fase (participantes, muestras, estudios, resultados, protocolos). */
export async function getResumenPorFase() {
  const response = await api.get<ApiResponse<FaseResumenAgregado[]>>(`${BASE}/resumen`)
  return response.data.data
}

// ============================================
// OVERRIDE DE FASE EN REGISTROS EXISTENTES (ADMIN)
// ============================================

export async function cambiarFaseIngresoPaciente(uuid: string, data: CambioFaseRequestDTO) {
  const response = await api.put<ApiResponse<void>>(`/pacientes/${uuid}/fase-ingreso`, data)
  return response.data.data
}

export async function cambiarFaseMuestra(uuid: string, data: CambioFaseRequestDTO) {
  const response = await api.put<ApiResponse<void>>(`/muestras/${uuid}/fase`, data)
  return response.data.data
}

export async function cambiarFaseEstudio(id: number, data: CambioFaseRequestDTO) {
  const response = await api.put<ApiResponse<void>>(`/estudios/${id}/fase`, data)
  return response.data.data
}

export async function cambiarFaseResultadoExamen(uuid: string, data: CambioFaseRequestDTO) {
  const response = await api.put<ApiResponse<void>>(`/resultados-examen/${uuid}/fase`, data)
  return response.data.data
}

export async function cambiarFaseProtocolo(id: number, data: CambioFaseRequestDTO) {
  const response = await api.put<ApiResponse<void>>(`/protocolos/${id}/fase`, data)
  return response.data.data
}
