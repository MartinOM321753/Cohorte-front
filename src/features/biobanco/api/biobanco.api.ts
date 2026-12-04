import api from '@/lib/axiosInstance'
import {
  ApiResponse,
  Refrigerador,
  RefrigeradorRequestDTO,
  PisosDTO,
  Caja,
  CajaRequestDTO,
  Muestra,
  MuestraDetalleDTO,
  MuestraRequestDTO,
  PaginaMuestras,
  FiltrosMuestrasQuery,
  ResumenProcedimientoDTO,
  FiltrosResumenQuery,
  PosicionCaja,
  Almacen,
  AlmacenRequestDTO,
  AsignarPosicionRequestDTO,
  TrasladoMuestra,
  TrasladoRequestDTO,
  DevolucionRequestDTO,
  ConfirmarRecepcionRequestDTO,
  IniciarDevolucionRequestDTO,
  GenerarAlicuotasRequest,
  PlanAlicuotas,
  UbicacionAlicuota,
  MuestraTipoInstitucionResponse,
  CancelarPrestamoRequestDTO,
  SpringPage,
  TipoMuestra,
  TipoMuestraRequestDTO,
  TuboMuestra,
  TuboMuestraRequestDTO,
  Protocolo,
  ProtocoloRequestDTO,
  TuboProtocolo,
  TuboProtocoloRequestDTO,
  ProcesarProtocoloRequest,
  ProcesarResultado,
  CartaFolio,
  ResultadoCargaProtocolo,
  TipoEstudioMuestra,
  TipoEstudioMuestraRequestDTO,
  ParametroEstudioMuestra,
  ParametroEstudioMuestraRequestDTO,
  EstudioMuestraRequestDTO,
  EstudioMuestraResponse,
  HistorialCambioMuestraResponse,
  PrintableLabelBatchDTO,
} from '@/types/api'
import { Usuario } from '@/types/api'
import {
  Ubicacion3D,
  Ubicacion3DCaja,
  Ubicacion3DPiso,
  Ubicacion3DRefrigerador,
} from '../components/ubicacion3d/ubicacion3d.types'

// ============================================
// REFRIGERADORES
// ============================================

export async function getRefrigeradores() {
  const response = await api.get<ApiResponse<Refrigerador[]>>('/almacenamiento/refrigeradores')
  return response.data.data
}

export async function getRefrigeradorById(id: number) {
  const response = await api.get<ApiResponse<Refrigerador>>(`/almacenamiento/refrigeradores/${id}`)
  return response.data.data
}

export async function createRefrigerador(data: RefrigeradorRequestDTO) {
  const response = await api.post<ApiResponse<Refrigerador>>('/almacenamiento/refrigeradores', data)
  return response.data.data
}

export async function updateRefrigerador(id: number, data: Partial<RefrigeradorRequestDTO>) {
  const response = await api.put<ApiResponse<Refrigerador>>(`/almacenamiento/refrigeradores/${id}`, data)
  return response.data.data
}

export async function deleteRefrigerador(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/almacenamiento/refrigeradores/${id}`)
  return response.data
}

// ============================================
// PISOS DE REFRIGERADOR
// ============================================

export async function getPisosByRefrigerador(idRefrigerador: number) {
  try {
    const response = await api.get<ApiResponse<any[]>>(`/almacenamiento/refrigeradores/${idRefrigerador}/pisos`)
    return response.data.data || []
  } catch (error: any) {
    // Si la API retorna 404 o error, retornar array vacío en lugar de lanzar error
    if (error.response?.status === 404) {
      return []
    }
    throw error
  }
}

export async function createPisos(data: PisosDTO) {
  const response = await api.post<ApiResponse<any[]>>('/almacenamiento/refrigeradores/pisos', data)
  return response.data.data
}

// ============================================
// POSICIONES DE PISO
// ============================================

export async function getPosicionesByPiso(idPiso: number) {
  const response = await api.get<ApiResponse<any[]>>(`/almacenamiento/refrigeradores/pisos/${idPiso}/posiciones`)
  return response.data.data
}

export async function getPosicionesLibresByPiso(idPiso: number) {
  const response = await api.get<ApiResponse<any[]>>(`/almacenamiento/refrigeradores/pisos/${idPiso}/posiciones/libres`)
  return response.data.data
}

// ============================================
// CAJAS CRIOGÉNICAS
// ============================================

export async function getCajas(temperatura?: number | null) {
  const params = temperatura != null ? { temperatura } : {}
  const response = await api.get<ApiResponse<Caja[]>>('/almacenamiento/cajas', { params })
  return response.data.data
}

export async function getCajaById(id: number) {
  const response = await api.get<ApiResponse<Caja>>(`/almacenamiento/cajas/${id}`)
  return response.data.data
}

export async function createCaja(data: CajaRequestDTO) {
  const response = await api.post<ApiResponse<Caja>>('/almacenamiento/cajas', data)
  return response.data.data
}

export async function updateCaja(id: number, data: Partial<CajaRequestDTO>) {
  const response = await api.put<ApiResponse<Caja>>(`/almacenamiento/cajas/${id}`, data)
  return response.data.data
}

export async function asignarCajaAPosicion(idCaja: number, idPosicionPiso: number) {
  const response = await api.put<ApiResponse<Caja>>(`/almacenamiento/cajas/${idCaja}`, { idPosicionPiso })
  return response.data.data
}

export async function deleteCaja(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/almacenamiento/cajas/${id}`)
  return response.data
}

// ============================================
// POSICIONES DE CAJA
// ============================================

export async function getPosicionesByCaja(idCaja: number) {
  const response = await api.get<ApiResponse<PosicionCaja[]>>(`/almacenamiento/cajas/${idCaja}/posiciones`)
  return response.data.data
}

export async function getPosicionesLibresByCaja(idCaja: number) {
  const response = await api.get<ApiResponse<PosicionCaja[]>>(`/almacenamiento/cajas/${idCaja}/posiciones/libres`)
  return response.data.data
}

// ============================================
// MUESTRAS
// ============================================

export async function getMuestras(params?: { pacienteUUID?: string; incluirHistorico?: boolean }) {
  const response = await api.get<ApiResponse<MuestraDetalleDTO[]>>('/almacenamiento/muestras', { params })
  return response.data.data
}

/**
 * Una ventana del listado, situada por cursor en vez de por número de página.
 *
 * <p>Los filtros y la búsqueda viajan al servidor. Con la lista completa en
 * memoria daba igual dónde se aplicaran; teniendo solo veinte tarjetas
 * cargadas, filtrar aquí respondería sobre esas veinte y escondería el resto
 * sin decirlo.</p>
 *
 * <p>Los arreglos vacíos y las cadenas en blanco se omiten para que la URL de
 * la vista sin filtros sea siempre la misma y la caché del navegador y la de
 * TanStack Query puedan reconocerla.</p>
 */
export async function getPaginaMuestras(filtros: FiltrosMuestrasQuery) {
  const params: Record<string, unknown> = {
    size: filtros.size ?? 20,
    direccion: filtros.direccion ?? 'SIGUIENTE',
    incluirHistorico: filtros.incluirHistorico ?? false,
    ocultarDevueltasHuerfanas: filtros.ocultarDevueltasHuerfanas ?? true,
  }
  if (filtros.cursor) params.cursor = filtros.cursor
  if (filtros.busqueda?.trim()) params.busqueda = filtros.busqueda.trim()
  if (filtros.fechaDesde) params.fechaDesde = filtros.fechaDesde
  if (filtros.fechaHasta) params.fechaHasta = filtros.fechaHasta
  if (filtros.tipos?.length) params.tipos = filtros.tipos
  if (filtros.sexo) params.sexo = filtros.sexo
  if (filtros.folioDesde) params.folioDesde = filtros.folioDesde
  if (filtros.folioHasta) params.folioHasta = filtros.folioHasta
  if (filtros.idsFase?.length) params.idsFase = filtros.idsFase
  if (filtros.uuidPaciente) params.uuidPaciente = filtros.uuidPaciente
  if (filtros.idToma != null) params.idToma = filtros.idToma
  else if (filtros.idProtocolo != null) params.idProtocolo = filtros.idProtocolo

  const response = await api.get<ApiResponse<PaginaMuestras>>('/almacenamiento/muestras/cursor', {
    params,
    // Los tipos van repetidos (`tipos=Heces&tipos=Sangre`), que es la forma que
    // Spring enlaza a un List<String>. El formato por omisión de axios añade
    // corchetes al nombre y el parámetro llegaría vacío.
    paramsSerializer: { indexes: null },
  })
  return response.data.data
}

export async function getResumenProcedimientos(filtros: FiltrosResumenQuery) {
  const params: Record<string, unknown> = {
    incluirHistorico: filtros.incluirHistorico ?? false,
  }
  if (filtros.busqueda?.trim()) params.busqueda = filtros.busqueda.trim()
  if (filtros.fechaDesde) params.fechaDesde = filtros.fechaDesde
  if (filtros.fechaHasta) params.fechaHasta = filtros.fechaHasta
  if (filtros.tipos?.length) params.tipos = filtros.tipos
  if (filtros.sexo) params.sexo = filtros.sexo
  if (filtros.folioDesde) params.folioDesde = filtros.folioDesde
  if (filtros.folioHasta) params.folioHasta = filtros.folioHasta
  if (filtros.idsFase?.length) params.idsFase = filtros.idsFase

  const response = await api.get<ApiResponse<ResumenProcedimientoDTO[]>>(
    '/almacenamiento/muestras/resumen',
    { params, paramsSerializer: { indexes: null } },
  )
  return response.data.data
}

export async function darDeBajaMuestra(id: number, motivo: string) {
  const response = await api.post<ApiResponse<MuestraDetalleDTO>>(
    `/almacenamiento/muestras/${id}/baja`,
    { motivo },
  )
  return response.data.data
}

export async function getMuestraById(id: number) {
  const response = await api.get<ApiResponse<MuestraDetalleDTO>>(`/almacenamiento/muestras/${id}`)
  return response.data.data
}

export async function getMuestrasByPaciente(uuid: string) {
  const response = await api.get<ApiResponse<Muestra[]>>(`/almacenamiento/muestras/paciente/uuid/${uuid}`)
  return response.data.data
}

export async function countMuestrasByPaciente(uuid: string): Promise<number> {
  const response = await api.get<ApiResponse<number>>(`/almacenamiento/muestras/paciente/uuid/${uuid}/count`)
  return response.data.data
}

export async function createMuestra(data: MuestraRequestDTO) {
  const response = await api.post<ApiResponse<MuestraDetalleDTO>>('/almacenamiento/muestras', data)
  return response.data.data
}

export async function updateMuestra(id: number, data: Partial<MuestraRequestDTO>) {
  const response = await api.put<ApiResponse<Muestra>>(`/almacenamiento/muestras/${id}`, data)
  return response.data.data
}

export async function deleteMuestra(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/almacenamiento/muestras/${id}`)
  return response.data
}

export async function getMuestrasEnBiobanco(page = 0, size = 50) {
  const response = await api.get<ApiResponse<SpringPage<MuestraDetalleDTO>>>('/almacenamiento/muestras/biobanco', {
    params: { page, size },
  })
  return response.data.data
}

export async function getAlicuotasByMuestra(idMuestra: number) {
  const response = await api.get<ApiResponse<MuestraDetalleDTO[]>>(`/almacenamiento/muestras/${idMuestra}/alicuotas`)
  return response.data.data
}

export async function asignarPosicionMuestra(id: number, data: AsignarPosicionRequestDTO) {
  const response = await api.put<ApiResponse<Muestra>>(`/almacenamiento/muestras/${id}/posicion`, data)
  return response.data.data
}

export async function liberarPosicionMuestra(id: number, motivo?: string) {
  const response = await api.delete<ApiResponse<Muestra>>(`/almacenamiento/muestras/${id}/posicion`, {
    params: motivo ? { motivo } : undefined,
  })
  return response.data.data
}

// ============================================
// PISOS — UPDATE / DELETE (endpoints nuevos)
// ============================================

export async function updatePiso(id: number, data: { numeroPiso: string; filas: number; columnas: number; altura: number; activo: boolean }) {
  const response = await api.put<ApiResponse<any>>(`/almacenamiento/refrigeradores/pisos/${id}`, data)
  return response.data.data
}

export async function deletePiso(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/almacenamiento/refrigeradores/pisos/${id}`)
  return response.data
}

// ============================================
// ALMACENES EXTERNOS
// ============================================

export async function getAlmacenes() {
  // Lookup de instituciones destino. El módulo «Almacén» se eliminó; el destino
  // ahora son las instituciones activas, servidas por este endpoint de solo
  // lectura (ver AlmacenController en el backend), cuya regla de seguridad está
  // compartida con los permisos de muestras y traslados.
  const response = await api.get<ApiResponse<Almacen[]>>('/almacenamiento/almacenes')
  return response.data.data
}

export async function getAlmacenById(id: number) {
  const response = await api.get<ApiResponse<Almacen>>(`/almacenamiento/instituciones/${id}`)
  return response.data.data
}

export async function createAlmacen(data: AlmacenRequestDTO) {
  const response = await api.post<ApiResponse<Almacen>>('/almacenamiento/instituciones', data)
  return response.data.data
}

export async function updateAlmacen(id: number, data: AlmacenRequestDTO) {
  const response = await api.put<ApiResponse<Almacen>>(`/almacenamiento/instituciones/${id}`, data)
  return response.data.data
}

export async function deleteAlmacen(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/almacenamiento/instituciones/${id}`)
  return response.data
}

export async function activateAlmacen(id: number) {
  const response = await api.patch<ApiResponse<Almacen>>(`/almacenamiento/instituciones/${id}/activar`)
  return response.data.data
}

// ============================================
// PRÉSTAMOS / TRASLADOS DE MUESTRAS
// ============================================

/** Préstamos activos de mi institución (ENVIADA | RECIBIDA | EN_DEVOLUCION, yo soy origen O destino) */
export async function getAllTraslados() {
  const response = await api.get<ApiResponse<TrasladoMuestra[]>>('/almacenamiento/traslados')
  return response.data.data
}

/** Historial paginado de préstamos de mi institución */
export async function getHistorialTraslados(page = 0, size = 20) {
  const response = await api.get<ApiResponse<SpringPage<TrasladoMuestra>>>('/almacenamiento/traslados/historial', {
    params: { page, size },
  })
  return response.data.data
}

export async function getTrasladoById(id: number) {
  const response = await api.get<ApiResponse<TrasladoMuestra>>(`/almacenamiento/traslados/${id}`)
  return response.data.data
}

/** Cadena de custodia de una muestra */
export async function getTrasladosByMuestra(idMuestra: number) {
  const response = await api.get<ApiResponse<TrasladoMuestra[]>>(`/almacenamiento/traslados/muestra/${idMuestra}`)
  return response.data.data
}

/** Traslados de un lote (grupoTraslado) */
export async function getTrasladosByGrupo(grupoTraslado: string) {
  const response = await api.get<ApiResponse<TrasladoMuestra[]>>(`/almacenamiento/traslados/grupo/${grupoTraslado}`)
  return response.data.data
}

/** Iniciar préstamo — una o varias muestras a otra institución */
export async function iniciarPrestamo(data: TrasladoRequestDTO) {
  const response = await api.post<ApiResponse<TrasladoMuestra[]>>('/almacenamiento/traslados', data)
  return response.data.data
}

/** ENVIADA → RECIBIDA */
export async function confirmarRecepcion(idTraslado: number, data: ConfirmarRecepcionRequestDTO) {
  const response = await api.put<ApiResponse<TrasladoMuestra>>(`/almacenamiento/traslados/${idTraslado}/confirmar-recepcion`, data)
  return response.data.data
}

/** RECIBIDA → EN_DEVOLUCION */
export async function iniciarDevolucion(idTraslado: number, data: IniciarDevolucionRequestDTO) {
  const response = await api.put<ApiResponse<TrasladoMuestra>>(`/almacenamiento/traslados/${idTraslado}/iniciar-devolucion`, data)
  return response.data.data
}

/** EN_DEVOLUCION → DEVUELTA (confirma padre + alícuotas del mismo grupo de devolución) */
export async function confirmarDevolucion(idTraslado: number, data: DevolucionRequestDTO) {
  const response = await api.put<ApiResponse<TrasladoMuestra[]>>(`/almacenamiento/traslados/${idTraslado}/confirmar-devolucion`, data)
  return response.data.data
}

/** ENVIADA → CANCELADO (cancela el traslado y todos los hermanos del grupo si aplica) */
export async function cancelarPrestamo(idTraslado: number, data: CancelarPrestamoRequestDTO) {
  const response = await api.put<ApiResponse<TrasladoMuestra[]>>(`/almacenamiento/traslados/${idTraslado}/cancelar`, data)
  return response.data.data
}

/** Alícuotas de la muestra padre del traslado que están en la institución destino */
export async function getAlicuotasEnDestino(idTraslado: number) {
  const response = await api.get<ApiResponse<MuestraDetalleDTO[]>>(`/almacenamiento/traslados/${idTraslado}/alicuotas-en-destino`)
  return response.data.data
}

/**
 * Generar un lote de alícuotas sobre una muestra padre ya registrada.
 *
 * Sirve tanto para la unidad que recibe una muestra en préstamo y la alicuota
 * con su propia configuración, como para la propietaria que no alicuotó al
 * registrar —porque su tubo está en manual, o porque entonces no hacía falta—.
 */
export async function generarLoteAlicuotas(idMuestra: number, data: GenerarAlicuotasRequest) {
  const response = await api.post<ApiResponse<MuestraDetalleDTO[]>>(`/almacenamiento/muestras/${idMuestra}/generar-alicuotas`, data)
  return response.data.data
}

/**
 * Previsualiza el lote sin crear nada: cuántas alícuotas alcanzan con el
 * volumen indicado, qué sobra y qué repartos son posibles.
 *
 * Pasar `idMuestra` lo calcula contra el volumen DISPONIBLE de esa muestra
 * —descontando lo ya prometido a alícuotas sin ubicar—; pasar `valor` lo
 * calcula sobre una extracción que todavía no se ha registrado.
 */
export async function getPlanAlicuotas(params: {
  idTuboMuestra: number
  valor?: number
  idMuestra?: number
}) {
  const response = await api.get<ApiResponse<PlanAlicuotas>>('/almacenamiento/muestras/plan-alicuotas', { params })
  return response.data.data
}

/**
 * Previsualiza el plan de alícuotas a partir de un TuboProtocolo.
 *
 * Se usa en la pantalla de procesamiento para mostrar cuántas alícuotas
 * alcanzarán con el volumen ingresado ANTES de crear nada.
 */
export async function getPlanAlicuotasProtocolo(params: {
  idTuboProtocolo: number
  valor?: number
}) {
  const response = await api.get<ApiResponse<PlanAlicuotas>>('/almacenamiento/muestras/plan-alicuotas-protocolo', { params })
  return response.data.data
}

// ============================================
// RESERVA TEMPORAL DE POSICIONES
// ============================================

export async function getReservadasEnCaja(idCaja: number, sesion: string) {
  const response = await api.get<ApiResponse<number[]>>(`/almacenamiento/cajas/${idCaja}/posiciones/reservadas`, {
    params: { sesion },
  })
  return response.data.data
}

export async function reservarPosiciones(ids: number[], sesion: string) {
  await api.post('/almacenamiento/cajas/posiciones/reservar', { ids, sesion })
}

export async function liberarReservas(sesion: string) {
  await api.post('/almacenamiento/cajas/posiciones/liberar', { sesion })
}

/** Alícuotas del lote que siguen sin ubicar (su volumen sigue reservado en la padre). */
export async function getAlicuotasPendientes(idMuestraPadre: number) {
  const response = await api.get<ApiResponse<MuestraDetalleDTO[]>>(`/almacenamiento/muestras/${idMuestraPadre}/alicuotas/pendientes`)
  return response.data.data
}

/** Ubica varias alícuotas de una misma padre en una sola operación: todo o nada. */
export async function ubicarLoteAlicuotas(idMuestraPadre: number, asignaciones: UbicacionAlicuota[]) {
  const response = await api.post<ApiResponse<MuestraDetalleDTO[]>>(
    `/almacenamiento/muestras/${idMuestraPadre}/alicuotas/ubicar-lote`, { asignaciones })
  return response.data.data
}

/** Obtener tipo+tubo asignado por mi institución a una muestra recibida */
export async function getTipoInstitucion(idMuestra: number) {
  const response = await api.get<ApiResponse<MuestraTipoInstitucionResponse | null>>(`/almacenamiento/muestras/${idMuestra}/tipo-institucion`)
  return response.data.data
}

export async function getUsuariosByRol(roleName: string) {
  const response = await api.get<ApiResponse<Usuario[]>>(`/users/rol/${roleName}`)
  return response.data.data
}

// ============================================
// TIPOS DE MUESTRA (Stream C)
// ============================================

export async function getTiposMuestra() {
  const response = await api.get<ApiResponse<TipoMuestra[]>>('/muestras/tipos/todos')
  return response.data.data
}

export async function getTiposMuestraActivos() {
  const response = await api.get<ApiResponse<TipoMuestra[]>>('/muestras/tipos')
  return response.data.data
}

export async function getTipoMuestraById(id: number) {
  const response = await api.get<ApiResponse<TipoMuestra>>(`/muestras/tipos/${id}`)
  return response.data.data
}

export async function createTipoMuestra(data: TipoMuestraRequestDTO) {
  const response = await api.post<ApiResponse<TipoMuestra>>('/muestras/tipos', data)
  return response.data.data
}

export async function updateTipoMuestra(id: number, data: TipoMuestraRequestDTO) {
  const response = await api.put<ApiResponse<TipoMuestra>>(`/muestras/tipos/${id}`, data)
  return response.data.data
}

export async function toggleTipoMuestra(id: number) {
  const response = await api.put<ApiResponse<TipoMuestra>>(`/muestras/tipos/${id}/toggle`)
  return response.data.data
}

export async function deleteTipoMuestra(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/tipos/${id}`)
  return response.data
}

export async function addTuboMuestra(idTipo: number, data: TuboMuestraRequestDTO) {
  const response = await api.post<ApiResponse<TuboMuestra>>(`/muestras/tipos/${idTipo}/tubos`, data)
  return response.data.data
}

export async function updateTuboMuestra(idTubo: number, data: TuboMuestraRequestDTO) {
  const response = await api.put<ApiResponse<TuboMuestra>>(`/muestras/tipos/tubos/${idTubo}`, data)
  return response.data.data
}

export async function deleteTuboMuestra(idTubo: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/tipos/tubos/${idTubo}`)
  return response.data
}

// ============================================
// PROTOCOLOS DE PROCESAMIENTO
// ============================================

export async function getProtocolos() {
  const response = await api.get<ApiResponse<Protocolo[]>>('/muestras/protocolos/todos')
  return response.data.data
}

export async function getProtocolosActivos() {
  const response = await api.get<ApiResponse<Protocolo[]>>('/muestras/protocolos')
  return response.data.data
}

export async function getProtocoloById(id: number) {
  const response = await api.get<ApiResponse<Protocolo>>(`/muestras/protocolos/${id}`)
  return response.data.data
}

export async function createProtocolo(data: ProtocoloRequestDTO) {
  const response = await api.post<ApiResponse<Protocolo>>('/muestras/protocolos', data)
  return response.data.data
}

export async function updateProtocolo(id: number, data: ProtocoloRequestDTO) {
  const response = await api.put<ApiResponse<Protocolo>>(`/muestras/protocolos/${id}`, data)
  return response.data.data
}

export async function toggleProtocolo(id: number) {
  const response = await api.put<ApiResponse<Protocolo>>(`/muestras/protocolos/${id}/toggle`)
  return response.data.data
}

export async function deleteProtocolo(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/protocolos/${id}`)
  return response.data
}

export async function addTuboProtocolo(idProtocolo: number, data: TuboProtocoloRequestDTO) {
  const response = await api.post<ApiResponse<TuboProtocolo>>(`/muestras/protocolos/${idProtocolo}/tubos`, data)
  return response.data.data
}

export async function updateTuboProtocolo(idTubo: number, data: TuboProtocoloRequestDTO) {
  const response = await api.put<ApiResponse<TuboProtocolo>>(`/muestras/protocolos/tubos/${idTubo}`, data)
  return response.data.data
}

export async function deleteTuboProtocolo(idTubo: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/protocolos/tubos/${idTubo}`)
  return response.data
}

// ============================================
// PROCESAMIENTO (instanciar un protocolo sobre un participante)
// ============================================

export async function procesarProtocolo(data: ProcesarProtocoloRequest) {
  const response = await api.post<ApiResponse<ProcesarResultado>>('/almacenamiento/muestras/procesar', data)
  return response.data.data
}

export async function alicuotarTubo(
  idPadre: number,
  planVolumenes?: number[],
  idTuboProtocolo?: number,
) {
  const body: Record<string, unknown> = {}
  if (planVolumenes) body.planVolumenes = planVolumenes
  if (idTuboProtocolo != null) body.idTuboProtocolo = idTuboProtocolo
  const response = await api.post<ApiResponse<ProcesarResultado>>(
    `/almacenamiento/muestras/${idPadre}/alicuotar-tubo`,
    Object.keys(body).length > 0 ? body : {})
  return response.data.data
}

// ============================================
// LOTES — carta de biobanco por participante
// ============================================

export async function getCartaFolio(uuid: string) {
  const response = await api.get<ApiResponse<CartaFolio>>(`/almacenamiento/lotes/carta/${uuid}`)
  return response.data.data
}

// ============================================
// CARGA MASIVA POR PROTOCOLO
// ============================================

function cargaProtocoloForm(
  archivo: File,
  opts: { idProtocolo?: number; hojaProtocolo?: Record<string, number>; fechaPorOmision?: string },
) {
  const fd = new FormData()
  fd.append('archivo', archivo)
  if (opts.idProtocolo != null) fd.append('idProtocolo', String(opts.idProtocolo))
  if (opts.hojaProtocolo) fd.append('hojaProtocolo', JSON.stringify(opts.hojaProtocolo))
  if (opts.fechaPorOmision) fd.append('fechaPorOmision', opts.fechaPorOmision)
  return fd
}

export async function listarHojasProtocolo(archivo: File) {
  const fd = new FormData()
  fd.append('archivo', archivo)
  const r = await api.post<ApiResponse<string[]>>(
    '/almacenamiento/muestras/carga-masiva/protocolo/hojas', fd)
  return r.data.data
}

export async function previsualizarCargaProtocolo(
  archivo: File,
  opts: { idProtocolo?: number; hojaProtocolo?: Record<string, number>; fechaPorOmision?: string },
) {
  const r = await api.post<ApiResponse<ResultadoCargaProtocolo>>(
    '/almacenamiento/muestras/carga-masiva/protocolo/previsualizar',
    cargaProtocoloForm(archivo, opts))
  return r.data.data
}

export async function confirmarCargaProtocolo(
  archivo: File,
  opts: { idProtocolo?: number; hojaProtocolo?: Record<string, number>; fechaPorOmision?: string },
): Promise<ResultadoCargaProtocolo | null> {
  const r = await api.post<ApiResponse<ResultadoCargaProtocolo>>(
    '/almacenamiento/muestras/carga-masiva/protocolo/confirmar',
    cargaProtocoloForm(archivo, opts))
  if (r.status === 202) return null
  return r.data.data
}

// ============================================
// TIPOS DE ESTUDIO DE MUESTRA — catálogo
// ============================================

export async function getTiposEstudioMuestra() {
  const response = await api.get<ApiResponse<TipoEstudioMuestra[]>>('/muestras/estudios/tipos')
  return response.data.data
}

export async function getTodosLosTiposEstudioMuestra() {
  const response = await api.get<ApiResponse<TipoEstudioMuestra[]>>('/muestras/estudios/tipos/todos')
  return response.data.data
}

export async function createTipoEstudioMuestra(data: TipoEstudioMuestraRequestDTO) {
  const response = await api.post<ApiResponse<TipoEstudioMuestra>>('/muestras/estudios/tipos', data)
  return response.data.data
}

export async function updateTipoEstudioMuestra(id: number, data: TipoEstudioMuestraRequestDTO) {
  const response = await api.put<ApiResponse<TipoEstudioMuestra>>(`/muestras/estudios/tipos/${id}`, data)
  return response.data.data
}

export async function deleteTipoEstudioMuestra(id: number) {
  await api.delete(`/muestras/estudios/tipos/${id}`)
}

export async function toggleTipoEstudioMuestra(id: number) {
  const response = await api.put<ApiResponse<boolean>>(`/muestras/estudios/tipos/${id}/toggle`)
  return response.data.data
}

export async function getParametrosByTipoEstudioMuestra(idTipo: number) {
  const response = await api.get<ApiResponse<ParametroEstudioMuestra[]>>(`/muestras/estudios/tipos/${idTipo}/parametros`)
  return response.data.data
}

// ============================================
// PARÁMETROS DE ESTUDIO DE MUESTRA
// ============================================

export async function createParametroEstudioMuestra(data: ParametroEstudioMuestraRequestDTO) {
  const response = await api.post<ApiResponse<ParametroEstudioMuestra>>('/muestras/estudios/parametros', data)
  return response.data.data
}

export async function updateParametroEstudioMuestra(id: number, data: ParametroEstudioMuestraRequestDTO) {
  const response = await api.put<ApiResponse<ParametroEstudioMuestra>>(`/muestras/estudios/parametros/${id}`, data)
  return response.data.data
}

/**
 * Guarda el orden de los parámetros de un tipo de estudio de muestra. Igual que
 * en el catálogo de estudios: la lista completa, no el movimiento.
 */
export async function reordenarParametrosEstudioMuestra(idTipo: number, ids: number[]) {
  const response = await api.put<ApiResponse<ParametroEstudioMuestra[]>>(
    `/muestras/estudios/tipos/${idTipo}/parametros/orden`,
    { ids }
  )
  return response.data.data
}

export async function deleteParametroEstudioMuestra(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/estudios/parametros/${id}`)
  return response.data
}

export async function addOpcionParametroEstudioMuestra(parametroId: number, valor: string) {
  const response = await api.post<ApiResponse<string>>(`/muestras/estudios/parametros/${parametroId}/opciones`, { valor })
  return response.data.data
}

export async function deleteOpcionParametroEstudioMuestra(opcionId: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/estudios/parametros/opciones/${opcionId}`)
  return response.data
}

// ============================================
// ESTUDIOS POR MUESTRA
// ============================================

export async function getEstudiosByMuestra(idMuestra: number) {
  const response = await api.get<ApiResponse<EstudioMuestraResponse[]>>(`/muestras/${idMuestra}/estudios`)
  return response.data.data
}

export async function createEstudioMuestra(idMuestra: number, data: EstudioMuestraRequestDTO) {
  const response = await api.post<ApiResponse<EstudioMuestraResponse>>(`/muestras/${idMuestra}/estudios`, data)
  return response.data.data
}

export async function createEstudiosMuestraBatch(
  idMuestra: number,
  estudios: EstudioMuestraRequestDTO[],
) {
  const response = await api.post<ApiResponse<EstudioMuestraResponse[]>>(
    `/muestras/${idMuestra}/estudios/batch`,
    { estudios },
  )
  return response.data.data
}

export async function updateEstudioMuestra(id: number, data: EstudioMuestraRequestDTO) {
  const response = await api.put<ApiResponse<EstudioMuestraResponse>>(`/muestras/estudios/${id}`, data)
  return response.data.data
}

export async function deleteEstudioMuestra(id: number) {
  const response = await api.delete<ApiResponse<void>>(`/muestras/estudios/${id}`)
  return response.data
}

// ============================================
// HISTORIAL DE CAMBIOS DE MUESTRA
// ============================================

export async function getHistorialMuestra(idMuestra: number) {
  const response = await api.get<ApiResponse<HistorialCambioMuestraResponse[]>>(`/muestras/${idMuestra}/historial`)
  return response.data.data
}

// ============================================
// IMPRESIÓN ZPL (Zebra)
// ============================================

export async function getZplEtiqueta(idMuestra: number, configuracionId?: number): Promise<string> {
  const response = await api.get<ApiResponse<string>>(`/almacenamiento/muestras/${idMuestra}/etiqueta/zpl`, {
    params: configuracionId ? { configuracionId } : undefined,
  })
  return response.data.data
}

export interface ZplLoteResponse {
  zpl: string
  total: number
}

export async function getZplAlicuotas(idMuestraPadre: number, configuracionId?: number): Promise<ZplLoteResponse> {
  const response = await api.get<ApiResponse<ZplLoteResponse>>(`/almacenamiento/muestras/${idMuestraPadre}/alicuotas/etiquetas/zpl`, {
    params: configuracionId ? { configuracionId } : undefined,
  })
  return response.data.data
}

export async function getZplLoteCompleto(idMuestraPadre: number, configuracionId?: number): Promise<ZplLoteResponse> {
  const response = await api.get<ApiResponse<ZplLoteResponse>>(`/almacenamiento/muestras/${idMuestraPadre}/lote-completo/zpl`, {
    params: configuracionId ? { configuracionId } : undefined,
  })
  return response.data.data
}

// ============================================
// DATOS PARA IMPRESIÓN POR NAVEGADOR
// ============================================

export async function getLabelDataEtiqueta(idMuestra: number, configuracionId?: number): Promise<PrintableLabelBatchDTO> {
  const response = await api.get<ApiResponse<PrintableLabelBatchDTO>>(`/almacenamiento/muestras/${idMuestra}/etiqueta/datos`, {
    params: configuracionId ? { configuracionId } : undefined,
  })
  return response.data.data
}

export async function getLabelDataAlicuotas(idMuestraPadre: number, configuracionId?: number): Promise<PrintableLabelBatchDTO> {
  const response = await api.get<ApiResponse<PrintableLabelBatchDTO>>(`/almacenamiento/muestras/${idMuestraPadre}/alicuotas/etiquetas/datos`, {
    params: configuracionId ? { configuracionId } : undefined,
  })
  return response.data.data
}

export async function getLabelDataLoteCompleto(idMuestraPadre: number, configuracionId?: number): Promise<PrintableLabelBatchDTO> {
  const response = await api.get<ApiResponse<PrintableLabelBatchDTO>>(`/almacenamiento/muestras/${idMuestraPadre}/lote-completo/datos`, {
    params: configuracionId ? { configuracionId } : undefined,
  })
  return response.data.data
}

export async function listarImpresoras(): Promise<string[]> {
  const { isAgentAvailable, listarImpresorasLocal } = await import('@/lib/printAgent')

  if (await isAgentAvailable()) {
    return listarImpresorasLocal()
  }
  const response = await api.get<ApiResponse<string[]>>('/almacenamiento/muestras/impresoras')
  return response.data.data
}

export async function imprimirEtiqueta(idMuestra: number, impresora: string, configuracionId?: number): Promise<void> {
  const { isAgentAvailable, imprimirLocal } = await import('@/lib/printAgent')

  if (await isAgentAvailable()) {
    const zpl = await getZplEtiqueta(idMuestra, configuracionId)
    await imprimirLocal(impresora, zpl)
  } else {
    const params: Record<string, string | number> = { impresora }
    if (configuracionId) params.configuracionId = configuracionId
    await api.post(`/almacenamiento/muestras/${idMuestra}/etiqueta/imprimir`, null, { params })
  }
}

export async function imprimirAlicuotas(idMuestraPadre: number, impresora: string, configuracionId?: number): Promise<number> {
  const { isAgentAvailable, imprimirLocal } = await import('@/lib/printAgent')

  if (await isAgentAvailable()) {
    const { zpl, total } = await getZplAlicuotas(idMuestraPadre, configuracionId)
    await imprimirLocal(impresora, zpl)
    return total
  }
  const params: Record<string, string | number> = { impresora }
  if (configuracionId) params.configuracionId = configuracionId
  const response = await api.post<ApiResponse<number>>(
    `/almacenamiento/muestras/${idMuestraPadre}/alicuotas/etiquetas/imprimir`,
    null,
    { params }
  )
  return response.data.data
}

/**
 * Imprime con las etiquetas en los carriles que el operador acomodó.
 *
 * Solo tiene sentido contra el agente local: es el que habla con la Zebra. Si el
 * agente no está, no hay forma de mandar un acomodo —los endpoints de impresión
 * del servidor imprimen en secuencia— y se avisa en vez de imprimir mal.
 */
export async function imprimirAcomodado(
  impresora: string,
  slots: (number | null)[],
  configuracionId?: number,
  marcoDepuracion = false,
): Promise<number> {
  const { isAgentAvailable, imprimirLocal } = await import('@/lib/printAgent')
  if (!(await isAgentAvailable())) {
    throw new Error(
      'El agente de impresión local no está disponible. El acomodo por carriles necesita el agente para hablar con la Zebra.',
    )
  }
  const response = await api.post<ApiResponse<ZplLoteResponse>>(
    '/almacenamiento/muestras/etiquetas/zpl-acomodado',
    { configuracionId, slots, marcoDepuracion },
  )
  const { zpl, total } = response.data.data
  await imprimirLocal(impresora, zpl)
  return total
}

export async function imprimirLoteCompleto(idMuestraPadre: number, impresora: string, configuracionId?: number): Promise<number> {
  const { isAgentAvailable, imprimirLocal } = await import('@/lib/printAgent')

  if (await isAgentAvailable()) {
    const { zpl, total } = await getZplLoteCompleto(idMuestraPadre, configuracionId)
    await imprimirLocal(impresora, zpl)
    return total
  }
  const params: Record<string, string | number> = { impresora }
  if (configuracionId) params.configuracionId = configuracionId
  const response = await api.post<ApiResponse<number>>(
    `/almacenamiento/muestras/${idMuestraPadre}/lote-completo/imprimir`,
    null,
    { params }
  )
  return response.data.data
}

// ============================================
// UBICACIÓN 3D
// ============================================

export async function getUbicacion3D(idMuestra: number) {
  const response = await api.get<ApiResponse<Ubicacion3D>>(
    `/almacenamiento/muestras/${idMuestra}/ubicacion-3d`,
  )
  return response.data.data
}

// ============================================
// EXPLORACIÓN 3D DEL BIOBANCO (sin muestra objetivo)
// ============================================

export async function getVista3DRefrigerador(idRefrigerador: number) {
  const response = await api.get<ApiResponse<Ubicacion3DRefrigerador>>(
    `/almacenamiento/refrigeradores/${idRefrigerador}/vista-3d`,
  )
  return response.data.data
}

export async function getVista3DPiso(idPiso: number) {
  const response = await api.get<ApiResponse<Ubicacion3DPiso>>(
    `/almacenamiento/refrigeradores/pisos/${idPiso}/vista-3d`,
  )
  return response.data.data
}

export async function getVista3DCaja(idCaja: number) {
  const response = await api.get<ApiResponse<Ubicacion3DCaja>>(
    `/almacenamiento/cajas/${idCaja}/vista-3d`,
  )
  return response.data.data
}

// ── Lectura de etiquetas (cámara o lector de códigos) ────────────────────────

export interface MuestraEscaneadaDTO {
  muestra: MuestraDetalleDTO
  /** Id de la muestra padre cuando la escaneada es una alícuota; null si es padre. */
  idMuestraPadre: number | null
  /** La muestra solo aparece con la vista de histórico encendida. */
  requiereHistorico: boolean
  /** Toma a la que pertenece (directa o vía la padre). */
  idToma: number | null
  /** Protocolo al que pertenece (directo o vía la padre). */
  idProtocolo: number | null
  nombreTipo: string | null
  uuidPaciente: string | null
  folioPaciente: string | null
  nombrePaciente: string | null
}

/**
 * Resuelve el contenido de una etiqueta leída.
 *
 * La etiqueta viaja como parámetro y no en la ruta porque lleva diagonales
 * ("C1/001103/F4" para una muestra de la fase 4, o F1/F2/F3 para una
 * muestra histórica): en la ruta partiría el path, y codificada como %2F
 * la rechaza el contenedor antes de llegar al controlador.
 */
export async function buscarMuestraPorEtiqueta(etiqueta: string): Promise<MuestraEscaneadaDTO> {
  const response = await api.get<ApiResponse<MuestraEscaneadaDTO>>(
    '/almacenamiento/muestras/buscar-por-etiqueta',
    { params: { etiqueta } },
  )
  return response.data.data
}
