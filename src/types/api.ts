/**
 * Global API types and interfaces
 * Mapping to Spring Boot backend responses
 */

export interface ApiResponse<T> {
  data: T
  message: string
  status: string
  error: boolean
}

// ============================================
// PERSONAS
// ============================================
export interface Persona {
  id?: number
  nombre: string
  segundoNombre?: string
  apellidoPaterno: string
  apellidoMaterno?: string
  fechaNacimiento?: string
  sexo?: 'M' | 'F'
  curp?: string
  telefono?: string
  email?: string
}

export interface PersonaResponseDTO {
  id?: number
  nombre: string
  segundoNombre?: string
  apellidoPaterno: string
  apellidoMaterno?: string
  fechaNacimiento?: string
  sexo?: 'M' | 'F'
  curp?: string
  telefono?: string
  email?: string
}

export interface PersonaRequestDTO {
  nombre: string
  segundoNombre?: string
  apellidoPaterno: string
  apellidoMaterno?: string
  fechaNacimiento?: string
  sexo?: 'M' | 'F'
  curp?: string
  telefono?: string
  email?: string
}

// ============================================
// USUARIOS
// ============================================
export interface Usuario {
  id: number
  uuid: string
  username: string
  idRol: number
  rol: {
    id: number
    nombre: string
  }
  persona: Persona
  activo: boolean
  fechaCreacion?: string
}

export interface UserRequestDTO {
  username: string
  password: string
  idRol: number
  persona: PersonaRequestDTO
}

export interface LoginRequest {
  /** Acepta nombre de usuario o correo electrónico */
  identifier: string
  password: string
  latitud?: number | null
  longitud?: number | null
  /** Margen de error de la lectura GPS en metros (accuracy del browser) */
  precisionM?: number | null
}

export interface LoginResponse {
  data: string // JWT token
  message: string
  status: string
  error: boolean
}

// ============================================
// PACIENTES
// ============================================
export interface Paciente {
  id: number
  uuid: string
  folio: string
  /** Número consecutivo. Nulo cuando el participante no tiene uno asignado. */
  noConsecutivo?: number | null
  activo: boolean
  fechaRegistro: string
  fechaActualizacion: string
  persona: PersonaResponseDTO
  reclutamiento?: ReclutamientoParticipanteResponseDTO | null
  institucionId?: number
  institucionNombre?: string
  propiaInstitucion?: boolean
  /**
   * true → ya no gestionas a este participante pero conservas registros suyos.
   * Se puede consultar lo propio; no registrar ni actualizar.
   */
  soloConsulta?: boolean
  tieneAcceso?: boolean
  /**
   * Fase en la que el participante entró al estudio. Inmutable salvo admin.
   * Los participantes cargados antes de introducir fases quedaron como F1.
   */
  faseIngreso?: FaseResumen
}

export interface PacienteRequestDTO {
  // Opcional: si se omite, el backend genera uno automáticamente (formato COH-AA-NNNNN)
  folio?: string
  /**
   * Número consecutivo. Opcional, y único en todo el padrón. Al actualizar,
   * mandarlo en null lo quita —que es como se corrige uno mal capturado—.
   */
  noConsecutivo?: number | null
  persona: PersonaRequestDTO
  reclutamiento: ReclutamientoParticipanteRequestDTO
  /**
   * Institución a la que quedará asignado. Si se omite, la del usuario. El backend
   * la valida contra el conjunto autorizado y la ignora al actualizar.
   */
  idInstitucion?: number
  /**
   * Fase de ingreso del participante. Si se omite, backend usa la fase activa.
   * Solo pantallas de carga histórica deberían mandar un valor distinto de la activa.
   */
  idFaseIngreso?: number
}

// ============================================
// RECLUTAMIENTO DE PARTICIPANTES (clasificación retorno/nuevo)
// ============================================

/** RETORNO: ya participó antes y fue recontactado · NUEVO: nunca ha participado. */
export type TipoReclutamiento = 'RETORNO' | 'NUEVO'

/** Resultado del contacto/recontacto — aplica principalmente a participantes RETORNO. */
export type EstadoContacto =
  | 'PENDIENTE'
  | 'ACEPTA_PARTICIPAR'
  | 'ACEPTA_CUESTIONARIO_RECUPERACION'
  | 'RECHAZA_CONTACTO_FUTURO'

/** Medio por el cual se contactó/reclutó al participante. */
export type MedioContacto = 'TELEFONO' | 'CORREO' | 'PRESENCIAL' | 'OTRO'

export interface ReclutamientoParticipanteRequestDTO {
  tipoReclutamiento: TipoReclutamiento
  estadoContacto?: EstadoContacto | null
  medioContacto?: MedioContacto | null
  /** UUID del usuario que realizó el contacto/reclutamiento. Si se omite, se usa el autenticado. */
  uuidUsuarioRecluta?: string | null
  observaciones?: string
  /** ISO datetime */
  fechaContacto?: string | null
}

export interface ReclutamientoParticipanteResponseDTO {
  id: number
  tipoReclutamiento: TipoReclutamiento
  estadoContacto?: EstadoContacto | null
  medioContacto?: MedioContacto | null
  institucionReclutamiento?: { id: number; uuid: string; nombre: string } | null
  usuarioRecluta?: { id: number; uuid: string; nombreCompleto: string } | null
  observaciones?: string | null
  fechaContacto?: string | null
  fechaRegistro?: string | null
}

/** Etiquetas legibles para mostrar en la UI */
export const TIPO_RECLUTAMIENTO_LABELS: Record<TipoReclutamiento, string> = {
  RETORNO: 'Retorno (ya participó antes)',
  NUEVO: 'Nuevo (primera vez)',
}

export const ESTADO_CONTACTO_LABELS: Record<EstadoContacto, string> = {
  PENDIENTE: 'Pendiente',
  ACEPTA_PARTICIPAR: 'Acepta participar',
  ACEPTA_CUESTIONARIO_RECUPERACION: 'Acepta cuestionario de recuperación',
  RECHAZA_CONTACTO_FUTURO: 'Rechaza contacto futuro',
}

export const MEDIO_CONTACTO_LABELS: Record<MedioContacto, string> = {
  TELEFONO: 'Teléfono',
  CORREO: 'Correo electrónico',
  PRESENCIAL: 'Presencial',
  OTRO: 'Otro',
}

export interface PacienteResumenDTO {
  id: number
  folio: string
  /** Número consecutivo. Nulo cuando el participante no tiene uno asignado. */
  noConsecutivo?: number | null
  nombreCompleto: string
  sexo: 'M' | 'F' | 'O'
  uuid: string
  /** Estado del participante. false → sus muestras están en cuarentena (mutaciones bloqueadas). */
  activo?: boolean
  /** Fase en la que ingresó al estudio. */
  faseIngreso?: FaseResumen
}

export interface UsuarioResumenDTO {
  id: number
  username: string
  nombreCompleto: string
  uuid: string
}

// ============================================
// CITAS
// ============================================
export interface Cita {
  id: number
  uuid: string
  pacienteUUID: string
  usuarioAgendaUUID: string
  // Legacy fields (pre-calendar refactor)
  fechaCita?: string
  duracionMinutos?: number

  // New calendar fields
  startAtUtc?: string
  endAtUtc?: string
  startAtLocal?: string
  timezone?: string
  durationMinutes?: number
  colorHex?: string
  // La API puede devolver el valor capitalizado ("Programada") o en mayúsculas ("PROGRAMADA")
  estadoCita: string
  motivo?: string
  observaciones?: string
  fechaCreacion?: string
  paciente?: PacienteResumenDTO
  usuarioAgenda?: UsuarioResumenDTO
  /** Sede que registró; puede no ser la del usuario. */
  institucionUuid?: string
  institucionNombre?: string
}

/** Slim projection returned by GET /citas/paciente/{uuid}/resumen */
export interface CitaResumen {
  citaUuid: string
  pacienteUuid: string
  fecha: string        // LocalDateTime in local TZ — ISO format "2026-05-18T07:00:00"
  tipo: string | null
  estado: string       // "Programada" | "No_Asistio" | "Completada" | "Cancelada"
  profesional: string | null
  /** Sede que agendó; puede no ser la del usuario. */
  institucionUuid?: string | null
  institucionNombre?: string | null
  fase?: FaseResumen | null
}

export interface CitaRequestDTO {
  // Backend contract (Spring Boot DTO)
  pacienteUUID?: string
  usuarioAgendaUUID?: string
  startAtLocal?: string
  timezone?: string
  durationMinutes?: number
  colorHex?: string
  motivo?: string
  observaciones?: string
  institucionDestinoUUID?: string
}

export interface CitaUpdateRequestDTO {
  startAtLocal?: string
  timezone?: string
  durationMinutes?: number
  colorHex?: string

  estadoCita?: string
  motivo?: string
  observaciones?: string
}

// ============================================
// ESTUDIOS MÉDICOS
// ============================================
export type TipoParametro = 'NUMERICO' | 'TEXTO' | 'BOOLEANO' | 'TEXTO_OPCIONES' | 'USUARIO'

export interface ParametroEstudio {
  id: number
  nombre: string
  unidad?: string
  tipo: TipoParametro
  tipoEstudio?: string
  /** Rango de referencia por sexo — solo aplica a tipo NUMERICO */
  valorMinMujeres?: number | null
  valorMaxMujeres?: number | null
  valorMinHombres?: number | null
  valorMaxHombres?: number | null
  /**
   * Cuánto se puede pasar del límite y seguir contando como diferencia menor.
   * Separa «ligeramente fuera» de «a revisar» en el reporte del participante;
   * sin valor se usa una décima parte de la amplitud del rango.
   */
  margenRevision?: number | null
  /**
   * Posición dentro de su tipo de estudio. La lista llega del servidor ya
   * ordenada; este número hace falta en la pantalla de configuración, que es
   * donde se reacomoda.
   */
  orden?: number
  /** Opciones predefinidas — solo aplica a tipo TEXTO_OPCIONES */
  opciones?: string[] | null
  /** Nombres con los que los instrumentos titulan la columna de este parámetro. */
  alias?: string[] | null
  /**
   * Si el parámetro sigue en uso. Los que no lo están no se ofrecen ni se exigen al
   * capturar, pero sus resultados anteriores siguen siendo parte de esas capturas.
   */
  activo?: boolean
}

export interface ParametroEstudioRequestDTO {
  idTipoEstudio: number
  nombre: string
  unidad?: string
  tipo: TipoParametro
  valorMinMujeres?: number | null
  valorMaxMujeres?: number | null
  valorMinHombres?: number | null
  valorMaxHombres?: number | null
  /**
   * Cuánto se puede pasar del límite y seguir contando como diferencia menor.
   * Separa «ligeramente fuera» de «a revisar» en el reporte del participante;
   * sin valor se usa una décima parte de la amplitud del rango.
   */
  margenRevision?: number | null
  /** Lista de valores válidos — solo cuando tipo == TEXTO_OPCIONES */
  opciones?: string[]
  /**
   * Alias de columna para la carga masiva. La lista reemplaza la anterior.
   * Se comparan sin acentos, mayúsculas ni espacios de sobra.
   */
  alias?: string[]
}

export interface TipoEstudio {
  id: number
  nombre: string
  descripcion?: string
  tipoCapturaDefecto?: 'NORMAL' | 'GRUPOS'
  activo: boolean
  tieneResultados?: boolean
  fechaCreacion?: string
  parametroEstudios?: ParametroEstudio[]
}

export interface TipoEstudioRequestDTO {
  nombre: string
  descripcion?: string
  tipoCapturaDefecto?: 'NORMAL' | 'GRUPOS'
}

export interface ResultadoEstudioRequestDTO {
  idParametro: number
  valorNumerico?: number
  valorTexto?: string
  valorBooleano?: boolean
  grupoCodigo?: string
  grupoEtiqueta?: string
  orden?: number
}

export interface ResultadoEstudioResponse {
  id: number
  /** Por aqui se empareja con el parametro. `parametro` es solo su nombre, para mostrar. */
  idParametro?: number
  parametro: string
  valorNumerico?: number
  valorTexto?: string
  valorBooleano?: boolean
  grupoCodigo?: string
  grupoEtiqueta?: string
  orden?: number
}

export interface EstudioAdjuntoRequestDTO {
  tipo: string
  nombreOriginal: string
  mimeType: string
  rutaUrl: string
  descripcion?: string
  orden?: number
}

/** Summary DTO — returned by GET /estudios and GET /estudios/paciente/{uuid} */
export interface EstudioListDTO {
  id: number
  fechaEstudio: string
  paciente: string
  pacienteuuid: string
  usuarioRealiza: string
  usuarioRealizauuid: string
  tipoEstudio: string
  tipoEstudioid: number
  cantidadResultados?: number
  cantidadAdjuntos?: number
  /** Sede que realizó el estudio; puede no ser la del usuario. */
  institucionId?: number
  institucionNombre?: string
  /**
   * false → el participante ya no está al alcance (permiso revocado). El estudio
   * sigue siendo de esta institución, pero su expediente no se puede abrir.
   */
  pacienteAlcanzable?: boolean
  /** Fase en la que se realizó el estudio. */
  fase?: FaseResumen
}

/** Full detail DTO — returned by GET /estudios/{id} */
export interface EstudioMedico {
  id: number
  observaciones?: string
  fechaEstudio: string
  fechaRegistro: string
  paciente: PacienteResumenDTO
  usuarioRealiza: UsuarioResumenDTO
  tipoEstudio: TipoEstudio
  resultados: ResultadoEstudioResponse[]
  adjuntos: EstudioAdjuntoRequestDTO[]
  /** Fase en la que se realizó el estudio. Los resultados heredan esta fase. */
  fase?: FaseResumen
}

export interface EstudioMedicoRequestDTO {
  pacienteUUID: string
  usuarioRealizaUUID: string
  idTipoEstudio: number
  fechaEstudio: string
  observaciones?: string
  resultados?: ResultadoEstudioRequestDTO[]
  adjuntos?: EstudioAdjuntoRequestDTO[]
  /** Si se omite, backend usa la fase activa. */
  idFase?: number
}

// ============================================
// EXÁMENES DE LABORATORIO
// ============================================
export interface Examen {
  id: number
  uuid: string
  nombreExamen: string
  descripcion?: string
  unidad?: string
  valorMinMujeres?: number
  valorMaxMujeres?: number
  valorMinHombres?: number
  valorMaxHombres?: number
  /**
   * Cuánto se puede pasar del límite y seguir contando como diferencia menor.
   * Separa «ligeramente fuera» de «a revisar» en el reporte del participante;
   * sin valor se usa una décima parte de la amplitud del rango.
   */
  margenRevision?: number
  /** Nombres con los que los instrumentos titulan la columna de este examen. */
  alias?: string[] | null
  activo: boolean
}

export interface ExamenRequestDTO {
  nombreExamen: string
  descripcion?: string
  unidad?: string
  valorMinMujeres?: number
  valorMaxMujeres?: number
  valorMinHombres?: number
  valorMaxHombres?: number
  /**
   * Cuánto se puede pasar del límite y seguir contando como diferencia menor.
   * Separa «ligeramente fuera» de «a revisar» en el reporte del participante;
   * sin valor se usa una décima parte de la amplitud del rango.
   */
  margenRevision?: number
  /**
   * Alias de columna para la carga masiva. La lista reemplaza la anterior.
   * Dentro de una institución, un alias pertenece a un solo examen.
   */
  alias?: string[]
}

export interface ResultadoExamen {
  id: number
  uuid: string
  pacienteUUID: string
  usuarioRegistroUUID: string
  idExamen: number
  examen: Examen
  valorObtenido: number
  observaciones?: string
  fechaResultado: string
  fechaCreacion?: string
  /** Fase a la que pertenece el resultado. */
  fase?: FaseResumen
}

export interface ResultadoExamenRequestDTO {
  pacienteUUID: string
  usuarioRegistroUUID: string
  idExamen: number
  valorObtenido: number
  observaciones?: string
  fechaResultado: string
  /** Si se omite, backend usa la fase activa. */
  idFase?: number
}

// ============================================
// PRUEBA ESCALÓN
// ============================================
export interface PruebaEscalon {
  id: number
  uuid: string
  pacienteUUID: string
  usuarioRealizaUUID: string
  fechaEstudio: string
  etapas: EtapaPruebaEscalon[]
}

export interface PruebaEscalonRequestDTO {
  pacienteUUID: string
  usuarioRealizaUUID: string
  fechaEstudio: string
}

export interface EtapaPruebaEscalon {
  id: number
  idPruebaEscalon: number
  etapa: number
  observaciones?: string
  mediciones: MedicionEscalon[]
}

export interface EtapaRequestDTO {
  idPruebaEscalon: number
  etapa: number
  observaciones?: string
}

export interface MedicionEscalon {
  id: number
  idEtapa: number
  parametro: string
  valor: number
  unidad?: string
}

export interface MedicionRequestDTO {
  idEtapa: number
  parametro: string
  valor: number
  unidad?: string
}

// ============================================
// CATÁLOGO — UNIDADES DE MEDIDA
// ============================================
export interface UnidadMedida {
  id: number
  nombre: string
  activo: boolean
}

export interface UnidadMedidaRequestDTO {
  nombre: string
}

// ============================================
// DOCUMENTOS (almacenamiento MinIO)
// ============================================
export type TipoDocumentoPaciente =
  | 'CONSENTIMIENTO'
  | 'GENERAL'
  | 'CUESTIONARIO'
  | 'CUESTIONARIO_GENERAL'
  | 'CUESTIONARIO_MINIMENTAL'
  | 'CUESTIONARIO_AFLUENCIA_VERBAL'
  | 'CUESTIONARIO_AGES'

export interface DocumentoResponseDTO {
  id: number
  nombreOriginal: string
  mimeType: string | null
  tamanioBytes: number | null
  descripcion: string | null
  fechaSubida: string
  subidoPorUUID: string | null
  tipoEntidad: string | null
  /** Código único imprimible del documento, formato D{YY}-{II}-{T}-{FOLIO}.{EXT} */
  etiqueta: string | null
  puedeDescargar: boolean
  archivoSubido: boolean
  url: string | null
}

// ============================================
// BIOBANCO - TIPOS DE MUESTRA (Stream C)
// ============================================
export interface TuboMuestra {
  id: number
  nombre: string
  prefijoCodigo?: string | null
  numeroAlicuotas: number
  /** Volumen general: semilla y respaldo de cada slot. */
  volumenAlicuota?: number | null
  /** Volumen individual de cada alicuota, en orden. Vacia = tubo uniforme. */
  volumenesAlicuota?: number[] | null
  unidadVolumen?: string | null
  destinoSugerido?: string | null
  orden: number
  activo: boolean
  /** Si al registrar una muestra con este tubo las alicuotas se crean solas. */
  generacionAutomatica?: boolean
  /** Si el lote puede cerrarse con una alicuota incompleta. */
  permiteAlicuotaParcial?: boolean
}

export interface TuboMuestraRequestDTO {
  nombre: string
  prefijoCodigo?: string
  numeroAlicuotas: number
  volumenAlicuota?: number
  /** Volumen individual de cada alicuota, en orden. Ausente = no se toca. */
  volumenesAlicuota?: number[]
  unidadVolumen?: string
  destinoSugerido?: string
  orden?: number
  activo?: boolean
  generacionAutomatica?: boolean
  permiteAlicuotaParcial?: boolean
}

export interface TipoMuestra {
  id: number
  nombre: string
  descripcion?: string | null
  temperaturaAlmacenamiento?: string | null
  temperatura?: number | null
  activo: boolean
  tubos: TuboMuestra[]
}

export interface TipoMuestraRequestDTO {
  nombre: string
  descripcion?: string
  temperaturaAlmacenamiento?: string
  temperatura?: number | null
}

// ── Protocolos de procesamiento ──────────────────────────────────────────────

/** Qué se le hace a un tubo primario dentro de un protocolo. */
export type AccionTubo = 'GUARDAR' | 'ESTUDIO' | 'ALICUOTAR' | 'TRANSFERIR'

export interface TuboProtocolo {
  id: number
  nombre: string
  prefijoCodigo?: string | null
  accion: AccionTubo
  orden: number
  activo: boolean
  /** Tipo resultante del proceso (sangre total → suero). Solo si alicuota. */
  idTipoResultante?: number | null
  nombreTipoResultante?: string | null
  numeroAlicuotas: number
  volumenAlicuota?: number | null
  volumenesAlicuota?: number[] | null
  /** Volumen esperado del tubo primario al momento de la recolección. */
  volumenEsperado?: number | null
  unidadVolumen?: string | null
  destinoSugerido?: string | null
  /** Si sus alícuotas se juntan con las de otros tubos del mismo tipo resultante. */
  agruparEnLote?: boolean
  generacionAutomatica?: boolean
  permiteAlicuotaParcial?: boolean
  /** Institución destino para transferencia automática (solo TRANSFERIR). */
  idInstitucionDestino?: number | null
  nombreInstitucionDestino?: string | null
  motivoTransferencia?: string | null
}

export interface TuboProtocoloRequestDTO {
  nombre: string
  prefijoCodigo?: string
  accion?: AccionTubo
  orden?: number
  activo?: boolean
  idTipoResultante?: number | null
  numeroAlicuotas?: number
  volumenAlicuota?: number
  volumenesAlicuota?: number[]
  volumenEsperado?: number
  unidadVolumen?: string
  destinoSugerido?: string
  agruparEnLote?: boolean
  generacionAutomatica?: boolean
  permiteAlicuotaParcial?: boolean
  idInstitucionDestino?: number | null
  motivoTransferencia?: string | null
}

export interface Protocolo {
  id: number
  nombre: string
  descripcion?: string | null
  activo: boolean
  /** Tipo de muestra que se recolecta y procesa (el origen). */
  idTipoOrigen: number
  nombreTipoOrigen?: string | null
  tubos: TuboProtocolo[]
  /**
   * Fase a la que pertenece el protocolo. Los protocolos históricos
   * (reconstruidos para cargar muestras de F1/F2/F3) viven aquí con
   * activo=false.
   */
  fase?: FaseResumen
}

export interface ProtocoloRequestDTO {
  nombre: string
  descripcion?: string
  idTipoOrigen: number
  /** Si se omite, backend usa la fase activa. */
  idFase?: number
}

// ── Procesamiento de un participante con un protocolo ────────────────────────

export interface TuboDecisionRequest {
  idTuboProtocolo: number
  incluir?: boolean
  accion?: AccionTubo
  volumen?: number
  unidad?: string
  planVolumenes?: number[]
  observaciones?: string
  transferirAutorizado?: boolean
  idInstitucionDestino?: number
  motivoTransferencia?: string
}

export interface ProcesarProtocoloRequest {
  pacienteUUID: string
  idProtocolo: number
  fechaRecoleccion?: string
  tubos: TuboDecisionRequest[]
}

export interface PadreBreve {
  id: number
  etiqueta: string
  accion?: AccionTubo | null
  nombreTubo?: string | null
  valor?: number | null
  unidad?: string | null
  remanente?: number | null
  transferido?: boolean | null
  institucionDestino?: string | null
}

export interface LoteResumen {
  id: number
  numeroLote: number
  idTipoResultante?: number | null
  nombreTipoResultante?: string | null
  numeroAlicuotas: number
}

export interface ProcesarResultado {
  idPaciente?: number | null
  folio?: string | null
  numeroPadres: number
  numeroAlicuotas: number
  padres: PadreBreve[]
  lotes: LoteResumen[]
}

// ── Carta de biobanco por participante (Lotes) ───────────────────────────────

export interface TuboPrimarioCarta {
  id: number
  etiqueta: string
  accion?: AccionTubo | null
  nombreTubo?: string | null
  tipoMuestra?: string | null
  valor?: number | null
  unidad?: string | null
  estado?: EstadoMuestra | null
  tienePosicion: boolean
  posicionLabel?: string | null
  agotada?: boolean | null
}

export interface AlicuotaLote {
  id: number
  etiqueta: string
  numeroEnLote?: number | null
  numeroAlicuota?: number | null
  totalAlicuotas?: number | null
  valor?: number | null
  unidad?: string | null
  estado?: EstadoMuestra | null
  tienePosicion: boolean
  posicionLabel?: string | null
  materializada?: boolean | null
}

export interface LoteDetalle {
  id: number
  numeroLote?: number | null
  tipoResultante?: string | null
  protocolo?: string | null
  heredado?: boolean | null
  alicuotas: AlicuotaLote[]
}

export interface ResultadoCargaProtocolo {
  procesamientos: number
  padres: number
  alicuotas: number
  lotes: number
  ubicadas: number
  transferencias: number
  errores: string[]
  avisos: string[]
}

export interface CartaFolio {
  folio?: string | null
  uuid?: string | null
  nombrePaciente?: string | null
  tubosPrimarios: TuboPrimarioCarta[]
  lotes: LoteDetalle[]
}

/** Resumen ligero incluido en MuestraDetalleDTO */
export interface TipoMuestraResumen {
  id: number
  nombre: string
  temperaturaAlmacenamiento?: string | null
  temperatura?: number | null
}

export interface TuboMuestraResumen {
  id: number
  nombre: string
  prefijoCodigo?: string | null
  numeroAlicuotas: number
  /** La receta completa: el planificador de lotes la necesita. */
  volumenAlicuota?: number | null
  /** Volumen individual de cada alicuota, en orden. Vacia = tubo uniforme. */
  volumenesAlicuota?: number[] | null
  unidadVolumen?: string | null
  generacionAutomatica?: boolean
  permiteAlicuotaParcial?: boolean
}

// ============================================
// BIOBANCO - MUESTRAS
// ============================================
export interface Muestra {
  id: number
  uuid: string
  etiqueta: string
  valor: number
  unidad: string
  fechaRecoleccion: string
  observaciones?: string
  pacienteUUID: string
  usuarioRecolectaUUID: string
  idPosicionCaja: number
  activo: boolean
  estadoMuestra?: EstadoMuestra | null
  /**
   * Fase en la que se recolectó la muestra. El prefijo de fase en
   * `etiqueta` (`/F1`, `/F4`…) se fija al rotular y nunca se re-etiqueta,
   * aunque este campo cambie por un override administrativo.
   */
  fase?: FaseResumen
}

export interface MuestraRequestDTO {
  etiqueta?: string
  valor?: number
  unidad?: string
  fechaRecoleccion: string
  observaciones?: string
  pacienteUUID: string
  usuarioRecolectaUUID: string
  idPosicionCaja?: number | null
  // Stream C
  idTipoMuestra?: number | null
  idTuboMuestra?: number | null
  /**
   * Si generar el lote al registrar. Omitido = lo que diga el tubo; un valor
   * explicito manda sobre la configuracion en ambos sentidos.
   */
  generarAlicuotas?: boolean
  planAlicuotas?: PlanAlicuotasRequest
  /** Si se omite, backend usa la fase activa. Requerido para carga histórica. */
  idFase?: number
}

export interface MuestraDetalleDTO {
  id: number
  uuid: string
  etiqueta: string
  valor: number
  unidad: string
  fechaRecoleccion: string
  observaciones?: string | null
  activo: boolean
  paciente: {
    id: number
    folio: string
    nombreCompleto: string
    sexo: string
    uuid: string
    /** false → participante inactivo, sus muestras están en cuarentena. */
    activo?: boolean
  }
  usuarioRecolecta: {
    id: number
    username: string
    nombreCompleto: string
    uuid: string
  }
  ubicacion?: {
    idPosicionCaja: number
    fila: string
    columna: string
    codigoCaja: string
    numeroPiso: string
    codigoRefrigerador: string
  } | null
  // Stream C
  tipoMuestra?: TipoMuestraResumen | null
  tuboMuestra?: TuboMuestraResumen | null
  idMuestraPadre?: number | null
  numeroAlicuota?: number | null
  totalAlicuotas?: number | null
  /** Lote de procesamiento (conjunto 1…N por tipo resultante, de 1+ tubos). */
  idLote?: number | null
  numeroLote?: number | null
  tipoResultanteLote?: string | null
  numeroEnLote?: number | null
  idToma?: number | null
  /** Protocolo y tubo (flujo nuevo) para agrupar en cards y mostrar T{orden}. */
  idProtocolo?: number | null
  nombreProtocolo?: string | null
  ordenTubo?: number | null
  accionTubo?: string | null
  /** Fase en la que se recolectó la muestra. */
  fase?: FaseResumen
  /** Solo presente en respuesta de creación cuando se auto-generaron alícuotas */
  alicuotasGeneradas?: number | null
  /** Estado actual de la muestra en el biobanco */
  estadoMuestra?: EstadoMuestra | null
  idInstitucion?: number
  nombreInstitucion?: string
  idInstitucionActual?: number
  nombreInstitucionActual?: string

  // ── Contabilidad de volumen ──────────────────────────────────────────────
  /** Solo padres: volumen reservado para alicuotas creadas y aun sin ubicar. */
  valorComprometido?: number | null
  /** valor - valorComprometido. En una alicuota, su propio valor. */
  valorDisponible?: number | null
  /** Solo padres: cuantas alicuotas siguen sin ubicar. */
  alicuotasPendientes?: number | null
  /** Solo alicuotas: si ya ocupo posicion y desconto de su padre. */
  materializada?: boolean | null
  fechaMaterializacion?: string | null
  /** Sin volumen por consumo normal. NO es lo mismo que estadoMuestra = BAJA. */
  agotada?: boolean | null
  fechaAgotamiento?: string | null
  /** Tiene volumen pero todo prometido: no admite estudios ni lotes nuevos. */
  sinDisponible?: boolean | null
}

// ============================================
// BIOBANCO - PLAN DE ALICUOTAS
// ============================================

/** Un reparto posible del volumen extraido entre las alicuotas del tubo. */
export interface OpcionDistribucion {
  /** SOLO_COMPLETAS, PARCIALES_1, PARCIALES_2, … */
  clave: string
  descripcion: string
  volumenes: number[]
  totalAlicuotas: number
  remanenteEnPadre: number
}

/**
 * Previsualizacion del lote. La calcula el servidor con el mismo planificador
 * que ejecuta la creacion, para que lo que aqui se promete y lo que alli se
 * crea no puedan divergir.
 */
export interface PlanAlicuotas {
  numeroAlicuotasConfiguradas: number
  volumenAlicuota: number
  unidad: string
  totalRequerido: number
  valorDisponible: number
  alicuotasCompletas: number
  remanente: number
  lugaresRestantes: number
  alcanzaLoteCompleto: boolean
  puedeAlojarParcial: boolean
  /** Alicuotas del lote que ya existen; mayor que 0 = esto es una continuacion. */
  slotsOcupados: number
  /** Huecos del tubo que quedan por llenar. */
  slotsLibres: number
  /** Capacidad de cada hueco libre, en orden: el tope y el default de cada vial. */
  capacidadesSlots?: number[]
  mensaje: string
  opciones: OpcionDistribucion[]
}

export interface PlanAlicuotasRequest {
  volumenes: number[]
}

/** Que alicuota va a que hueco, para ubicar un lote de una sola vez. */
export interface UbicacionAlicuota {
  idAlicuota: number
  idPosicionCaja: number
}

// ============================================
// BIOBANCO - ESTUDIOS DE MUESTRAS (reemplaza Stream D)
// ============================================

export interface ParametroEstudioMuestra {
  id: number
  idTipoEstudioMuestra?: number | null
  nombreTipoEstudioMuestra?: string | null
  nombre: string
  unidad?: string | null
  tipo: TipoParametro
  valorMinMujeres?: number | null
  valorMaxMujeres?: number | null
  valorMinHombres?: number | null
  valorMaxHombres?: number | null
  /** Posición dentro de su tipo de estudio de muestra. La lista llega ya ordenada. */
  orden?: number
  /** Valores válidos — solo cuando tipo == TEXTO_OPCIONES */
  opciones?: string[] | null
}

export interface ParametroEstudioMuestraRequestDTO {
  idTipoEstudioMuestra: number
  nombre: string
  unidad?: string
  tipo: TipoParametro
  valorMinMujeres?: number | null
  valorMaxMujeres?: number | null
  valorMinHombres?: number | null
  valorMaxHombres?: number | null
  opciones?: string[]
}

export interface TipoEstudioMuestra {
  id: number
  nombre: string
  descripcion?: string | null
  tipoCapturaDefecto?: 'NORMAL' | 'GRUPOS'
  activo: boolean
  tieneResultados?: boolean
  fechaCreacion?: string | null
  parametros?: ParametroEstudioMuestra[] | null
}

export interface TipoEstudioMuestraRequestDTO {
  nombre: string
  descripcion?: string
  tipoCapturaDefecto?: 'NORMAL' | 'GRUPOS'
}

export interface ResultadoEstudioMuestraRequestDTO {
  idParametro: number
  valorNumerico?: number | null
  valorTexto?: string | null
  valorBooleano?: boolean | null
  grupoCodigo?: string | null
  grupoEtiqueta?: string | null
  orden?: number | null
}

export interface ResultadoEstudioMuestraResponse {
  id: number
  parametro: string
  idParametro: number
  valorNumerico?: number | null
  valorTexto?: string | null
  valorBooleano?: boolean | null
  grupoCodigo?: string | null
  grupoEtiqueta?: string | null
  orden?: number | null
}

export interface EstudioMuestraRequestDTO {
  idTipoEstudioMuestra: number
  usuarioRealizaUUID: string
  fechaEstudio: string
  observaciones?: string
  cantidadConsumida?: number | null
  unidadConsumida?: string | null
  resultados?: ResultadoEstudioMuestraRequestDTO[]
}

export interface EstudioMuestraResponse {
  id: number
  idMuestra: number
  etiquetaMuestra: string
  tipoEstudioMuestra: TipoEstudioMuestra
  usuarioRealiza: UsuarioResumenDTO
  fechaEstudio: string
  fechaRegistro: string
  observaciones?: string | null
  cantidadConsumida?: number | null
  unidadConsumida?: string | null
  resultados: ResultadoEstudioMuestraResponse[]
  cantidadResultados: number
  idInstitucionCreadora?: number | null
}

export interface HistorialCambioMuestraResponse {
  id: number
  campo: string
  valorAnterior?: string | null
  valorNuevo?: string | null
  usuario: string
  fechaCambio: string
  motivo?: string | null
}

// ============================================
// BIOBANCO - REFRIGERADORES
// ============================================
export interface PisoRefrigerador {
  id?: number
  numeroPiso: string
  filas: number
  columnas: number
  altura?: string
  activo: boolean
  posiciones?: PosicionPiso[]
}

export interface PosicionPiso {
  id: number
  fila: string
  columna: string
  altura: string
  ocupada: boolean
}

export interface PisoResumen {
  id: number
  numeroPiso: string
  totalPosiciones: number
  posicionesOcupadas: number
  posicionesLibres: number
  porcentajeUso: number
}

export interface Refrigerador {
  id: number
  codigo: string
  nombre: string
  temperatura: number | null
  marca: string
  modelo: string
  activo: boolean
  totalPisos: number
  /** Resumen de ocupación por piso (id, numeroPiso, totalPosiciones, posicionesLibres, porcentajeUso) */
  pisos: PisoResumen[]
}

export interface RefrigeradorRequestDTO {
  codigo: string
  nombre: string
  temperatura: number
  marca: string
  modelo: string
}

export interface PisosDTO {
  idRefrigerador: number
  pisos: PisoRefrigerador[]
}

// ============================================
// BIOBANCO - CAJAS
// ============================================
export type OrdenLlenado = 'FRENTE_ATRAS' | 'ATRAS_FRENTE'

export interface Caja {
  id: number
  codigoCaja: string
  filas: number
  columnas: number
  color?: string
  observaciones?: string
  idPosicionPiso?: number | null
  /** String formateado devuelto por el backend, ej.: "Refrigerador: REF01 | Piso: 1 | Posición: F1-C2-A3" */
  ubicacionPiso?: string | null
  ordenLlenado?: OrdenLlenado
  posiciones: PosicionCaja[]
  activo: boolean
  temperaturaRefrigerador?: number | null
  idTipoMuestraRecomendado?: number | null
  nombreTipoMuestraRecomendado?: string | null
  totalPosiciones?: number
  posicionesLibres?: number
}

export interface CajaRequestDTO {
  codigoCaja: string
  filas: number
  columnas: number
  color?: string
  observaciones?: string
  idPosicionPiso?: number
  ordenLlenado?: OrdenLlenado
  idTipoMuestraRecomendado?: number | null
}

export interface PosicionCaja {
  id: number
  idCaja: number
  fila: number
  columna: number
  ocupada: boolean
  muestra?: Muestra
}

// ============================================
// BIOBANCO - INSTITUCIONES EXTERNAS
// ============================================

export type TipoInstitucion = 'INMEGEN' | 'INSP' | 'HOSPITAL' | 'LABORATORIO' | 'OTRA'

export const TIPO_INSTITUCION_LABELS: Record<TipoInstitucion, string> = {
  INMEGEN:     'INMEGEN',
  INSP:        'INSP',
  HOSPITAL:    'Hospital',
  LABORATORIO: 'Laboratorio',
  OTRA:        'Otra institución',
}

export interface EncargadoResumen {
  id: number
  uuid: string
  username: string
  nombreCompleto: string
  email?: string
}

/** Institución externa (antes "Almacén") — destino de traslados de muestras */
export interface Almacen {
  id: number
  nombre: string
  estado: string
  ciudad: string
  direccion?: string
  responsable?: string
  telefono?: string
  activo: boolean
  tipo?: TipoInstitucion | null
  tieneBiobanco?: boolean
  encargado?: EncargadoResumen | null
}

export interface AlmacenRequestDTO {
  nombre: string
  estado: string
  ciudad: string
  direccion?: string
  responsable?: string
  telefono?: string
  activo?: boolean
  tipo?: TipoInstitucion
  tieneBiobanco?: boolean
  uuidEncargado?: string | null
}

// ============================================
// CATÁLOGO DE INSTITUCIONES (jerarquía / multi-institución)
// ============================================

export interface TipoInstitucionResumen {
  id: number
  nombre: string
}

/** Catálogo configurable de tipos de institución (administrable en /catalogos/tipos-institucion) */
export interface TipoInstitucionCatalogo {
  id: number
  nombre: string
  activo: boolean
}

export interface InstitucionResumen {
  id: number
  uuid: string
  nombre: string
}

/** Institución del catálogo central (jerárquica, con ubicación geográfica y módulos habilitables) */
export interface Institucion {
  id: number
  uuid: string
  nombre: string
  tipoInstitucion: TipoInstitucionResumen | null
  institucionPadre: InstitucionResumen | null
  latitud?: number | null
  longitud?: number | null
  estado: string
  ciudad: string
  direccion?: string | null
  responsable?: string | null
  telefono?: string | null
  encargado?: EncargadoResumen | null
  tieneBiobanco: boolean
  activo: boolean
  folioInicio?: number | null
  folioFin?: number | null
}

export interface InstitucionRequestDTO {
  nombre: string
  idTipoInstitucion: number
  idInstitucionPadre?: number | null
  latitud?: number | null
  longitud?: number | null
  estado: string
  ciudad: string
  direccion?: string
  responsable?: string
  telefono?: string
  uuidEncargado?: string | null
  tieneBiobanco?: boolean
  activo?: boolean
  folioInicio?: number | null
  folioFin?: number | null
}

export interface InstitucionPaginadoResponse {
  content: Institucion[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

/** Módulos del sistema (ver enum ModuloSistema en backend) que se pueden habilitar por institución, estilo ERP. */
export const MODULOS_SISTEMA = [
  'PARTICIPANTES',
  'BIOBANCO',
  'EXAMENES',
  'ESTUDIOS_MEDICOS',
  'CUESTIONARIOS',
  'CITAS',
  'COBERTURA',
  'SOMATOMETRIA',
  'DOCUMENTOS',
  'BITACORA_ACCESOS',
  'BITACORA_ACCIONES',
  'REPORTES',
  'ANALISIS',
] as const

export type ModuloSistema = (typeof MODULOS_SISTEMA)[number]

/** Etiquetas legibles para mostrar cada módulo en la UI de permisos. */
export const MODULO_LABELS: Record<ModuloSistema, string> = {
  PARTICIPANTES: 'Participantes',
  BIOBANCO: 'Biobanco',
  EXAMENES: 'Exámenes',
  ESTUDIOS_MEDICOS: 'Estudios médicos',
  CUESTIONARIOS: 'Cuestionarios',
  CITAS: 'Citas',
  COBERTURA: 'Cobertura',
  SOMATOMETRIA: 'Somatometría',
  DOCUMENTOS: 'Documentos',
  BITACORA_ACCESOS: 'Bitácora de accesos',
  BITACORA_ACCIONES: 'Bitácora de acciones',
  REPORTES: 'Reportes',
  ANALISIS: 'Análisis',
}

export interface InstitucionModuloPermiso {
  id: number
  idInstitucion: number
  nombreInstitucion: string
  modulo: ModuloSistema
  habilitado: boolean
  idOtorgadoPor: number | null
  nombreOtorgadoPor: string | null
  fechaOtorgamiento: string | null
}

export interface PermisoAccesoPacientes {
  id: number
  institucionOtorgaId: number
  institucionOtorgaNombre: string
  institucionRecibeId: number
  institucionRecibeNombre: string
  habilitado: boolean
  fechaOtorgamiento: string
}

/**
 * Autorización para que una institución hija registre participantes a nombre de
 * otras de su mismo grupo. Es independiente de `PermisoAccesoPacientes`: aquella
 * decide quién ve el padrón de otra sede, esta quién puede darlo de alta.
 */
export interface PermisoRegistroParticipantes {
  id: number
  institucionOtorgaId: number
  institucionOtorgaNombre: string
  institucionRecibeId: number
  institucionRecibeNombre: string
  habilitado: boolean
  fechaOtorgamiento: string
}

/** Una fila de «lo que mi institución le registró» a un participante. */
export interface RegistroPropio {
  id: number
  fecha: string | null
  descripcion: string | null
}

/**
 * Lo que UNA institución registró a un participante que ya no gestiona. No es el
 * expediente: el historial completo le corresponde a la institución dueña.
 */
export interface MisRegistrosParticipante {
  pacienteUuid: string
  folio: string
  nombreCompleto: string
  institucionActualNombre: string | null
  estudios: RegistroPropio[]
  muestras: RegistroPropio[]
  citas: RegistroPropio[]
  somatometrias: RegistroPropio[]
  examenes: RegistroPropio[]
}

/** Un tipo de registro que ata al participante con su institución actual. */
export interface VinculoInstitucion {
  tipo: string
  etiqueta: string
  cantidad: number
}

/**
 * Un participante solo cambia de institución mientras nada lo ate a la actual.
 * Cuando no se puede, llega el detalle con conteos para saber qué lo impide.
 */
export interface ElegibilidadCambioInstitucion {
  puedeCambiar: boolean
  vinculos: VinculoInstitucion[]
  motivo: string | null
}

export interface ResultadoReasignacion {
  uuid: string
  folio: string | null
  movido: boolean
  motivo: string | null
}

export interface ResumenReasignacion {
  solicitados: number
  movidos: number
  rechazados: number
  detalle: ResultadoReasignacion[]
}

/** Opción del desplegable de institución al registrar un participante. */
export interface InstitucionRegistroOpcion {
  id: number
  nombre: string
  /** Es la institución del usuario; viene preseleccionada. */
  propia: boolean
  /** Si es false, el participante no aparecerá en los listados del usuario. */
  visible: boolean
}

export interface TipoInstitucionRequestDTO {
  nombre: string
}

// ============================================
// BIOBANCO - ESTADO DE MUESTRA
// ============================================
export type EstadoMuestra = 'SIN_POSICION' | 'EN_BIOBANCO' | 'PRESTADA' | 'ENTREGADA' | 'CONSUMIDA' | 'BAJA'

export interface AsignarPosicionRequestDTO {
  idPosicionCaja: number
  motivo?: string
}

// ============================================
// BIOBANCO - TRASLADOS DE MUESTRAS
// ============================================

/** Resumen de institución incluido en TrasladoMuestra */
export interface InstitucionTrasladoResumen {
  id: number
  nombre: string
  ciudad?: string
  estado?: string
}

/** Resumen de usuario incluido en TrasladoMuestra */
export interface UsuarioTrasladoResumen {
  id: number
  uuid: string
  username: string
  nombreCompleto: string
}

export interface TrasladoMuestra {
  id: number
  muestra: {
    id: number
    etiqueta: string
    unidad: string
    estadoMuestra?: EstadoMuestra | null
    esAlicuota?: boolean
    posicionLabel?: string | null
  }
  institucionOrigen: InstitucionTrasladoResumen
  institucionDestino: InstitucionTrasladoResumen
  autorizadoPor: UsuarioTrasladoResumen
  recibidoPor?: UsuarioTrasladoResumen | null
  grupoTraslado?: string | null
  /**
   * Qué forma tiene esta fila cuando está en EN_DEVOLUCION.
   *
   * En un préstamo de ida, quien tiene la muestra está en `institucionDestino`.
   * En un movimiento de devolución —la fila que crea la propia devolución para
   * las alícuotas— está en `institucionOrigen`. Sin distinguirlo, las etiquetas
   * salen invertidas y el botón de confirmar se le ofrece a quien envía.
   */
  esMovimientoDevolucion?: boolean
  /** A dónde vuelve la muestra si la devolución lleva atajo, en vez de al prestador. */
  idInstitucionDestinoDevolucion?: number | null
  estado: 'ENVIADA' | 'RECIBIDA' | 'EN_DEVOLUCION' | 'DEVUELTA' | 'CANCELADO'
  fechaTraslado: string
  fechaRetorno?: string | null
  fechaLimite?: string | null
  vencido?: boolean
  motivo: string
  observaciones?: string | null
}

export interface TrasladoRequestDTO {
  idsMuestras: number[]
  idInstitucionDestino: number
  uuidAutoriza: string
  motivo: string
  observaciones?: string
  fechaLimite?: string
}

// ── Colaboradores (personas físicas que reciben muestras) ────────────────────

export interface Colaborador {
  id: number
  nombre: string
  segundoNombre?: string | null
  apellidoPaterno: string
  apellidoMaterno?: string | null
  nombreCompleto: string
  fechaNacimiento?: string | null
  sexo?: string | null
  telefono?: string | null
  curp?: string | null
  email?: string | null
  cargo?: string | null
  adscripcion?: string | null
  esExterno: boolean
  activo: boolean
  fechaRegistro?: string | null
}

export interface ColaboradorRequestDTO {
  nombre: string
  segundoNombre?: string
  apellidoPaterno: string
  apellidoMaterno?: string
  fechaNacimiento?: string
  sexo?: string
  telefono?: string
  curp?: string
  email?: string
  cargo?: string
  adscripcion?: string
  esExterno?: boolean
}

// ── Entregas a colaboradores ─────────────────────────────────────────────────

export type EstadoEntrega = 'ENTREGADA' | 'DEVUELTA' | 'CONSUMIDA' | 'CANCELADA'

export interface EntregaMuestra {
  id: number
  muestra: {
    id: number
    etiqueta: string
    unidad?: string | null
    valor?: number | null
    estadoMuestra?: EstadoMuestra | null
    esAlicuota: boolean
    posicionLabel?: string | null
  }
  destinatario: {
    tipo: 'COLABORADOR' | 'USUARIO'
    id: number
    nombreCompleto: string
    cargo?: string | null
    adscripcion?: string | null
    esExterno: boolean
  } | null
  entregadaPor?: { id: number; uuid: string; username: string; nombreCompleto: string } | null
  cerradaPor?: { id: number; uuid: string; username: string; nombreCompleto: string } | null
  estado: EstadoEntrega
  fechaEntrega: string
  fechaCierre?: string | null
  fechaLimite?: string | null
  vencido: boolean
  motivo: string
  observaciones?: string | null
  grupoEntrega?: string | null
}

export interface EntregaRequestDTO {
  idsMuestras: number[]
  /** Exactamente uno de idColaborador / idUsuario. */
  idColaborador?: number
  idUsuario?: number
  uuidEntrega: string
  motivo: string
  observaciones?: string
  fechaLimite?: string
}

/** Opción del selector de destinatario: colaborador o usuario del sistema. */
export interface DestinatarioEntrega {
  tipo: 'COLABORADOR' | 'USUARIO'
  id: number
  nombreCompleto: string
  detalle?: string | null
  esExterno: boolean
}

export interface CerrarEntregaRequestDTO {
  uuidCierra: string
  observaciones?: string
}

export interface CancelarEntregaRequestDTO {
  uuidUsuario: string
  motivo?: string
}

export interface DevolucionRequestDTO {
  uuidConfirma: string
  observaciones?: string
}

export interface ConfirmarRecepcionRequestDTO {
  uuidConfirma: string
  idPosicionCaja?: number
}

export interface CancelarPrestamoRequestDTO {
  uuidUsuario: string
  motivo?: string
}

export interface IniciarDevolucionRequestDTO {
  uuidInicia: string
  observaciones?: string
  idsAlicuotasDevolver?: number[]
  /**
   * Institución destino de la devolución. Si es omitido, se devuelve al eslabón
   * anterior de la cadena (institución origen del traslado). Se puede elegir cualquier
   * institución que haya participado previamente en la cadena de custodia (atajo).
   */
  idInstitucionDestinoDevolucion?: number
}

export interface GenerarAlicuotasRequest {
  idTipoMuestra: number
  idTuboMuestra: number
  /** Reparto del lote; omitido = el plan por omision del planificador. */
  planAlicuotas?: PlanAlicuotasRequest
}

export interface MuestraTipoInstitucionResponse {
  id: number
  tipoMuestra: TipoMuestraResumen
  tuboMuestra: TuboMuestraResumen
  nombreInstitucion: string
}

// ============================================
// SOMATOMETRÍA
// ============================================
export interface Somatometria {
  id: number
  pacienteUUID: string
  pacienteNombre?: string
  fechaMedicion: string         // ISO datetime "YYYY-MM-DDTHH:mm:ss"
  pesoKg?: number | null
  tallaM?: number | null
  /** IMC calculado en backend (peso / talla²) */
  imc?: number | null
  presionSistolica?: number | null
  presionDiastolica?: number | null
  circunferenciaAbdominalCm?: number | null
  frecuenciaCardiacaReposo?: number | null
  observaciones?: string | null
  usuarioRegistraNombre?: string | null
  fechaRegistro: string         // ISO datetime
  /** Sede que registró; puede no ser la del usuario. */
  institucionUuid?: string
  institucionNombre?: string
}

export interface SomatometriaRequestDTO {
  pacienteUUID: string
  usuarioRegistraUUID: string
  fechaMedicion: string         // "YYYY-MM-DDTHH:mm:ss"
  pesoKg?: number | null
  tallaM?: number | null
  presionSistolica?: number | null
  presionDiastolica?: number | null
  circunferenciaAbdominalCm?: number | null
  frecuenciaCardiacaReposo?: number | null
  observaciones?: string | null
}

// ============================================
// PAGINATION
// ============================================
export interface PaginatedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  currentPage: number
  pageSize: number
  hasNextPage: boolean
  hasPreviousPage: boolean
}

export interface PaginationParams {
  page?: number
  size?: number
  sort?: string
}

/**
 * Una ventana del listado de muestras situada por cursor.
 *
 * <p>No trae número de página ni total de páginas: la posición se lleva en los
 * cursores, que son opacos. Lo único que la pantalla necesita saber es si puede
 * seguir hacia arriba o hacia abajo.</p>
 */
export interface PaginaMuestras {
  /** Las tarjetas de esta página, de la más reciente a la más antigua. */
  muestras: MuestraDetalleDTO[]
  /** Las alícuotas de esas tarjetas; la pantalla las pliega dentro de su padre. */
  alicuotas: MuestraDetalleDTO[]
  cursorInicio: string | null
  cursorFin: string | null
  hayAnteriores: boolean
  haySiguientes: boolean
  /** Cuántas tarjetas cumplen los criterios en total. */
  total: number
  /** Cuántas alícuotas huérfanas devueltas están ocultas tras su filtro. */
  huerfanasDevueltas: number
}

/** Criterios del listado de muestras; todos opcionales salvo el tamaño. */
export interface FiltrosMuestrasQuery {
  cursor?: string | null
  direccion?: 'SIGUIENTE' | 'ANTERIOR'
  size?: number
  incluirHistorico?: boolean
  ocultarDevueltasHuerfanas?: boolean
  busqueda?: string
  fechaDesde?: string
  fechaHasta?: string
  tipos?: string[]
  sexo?: string
  folioDesde?: string
  folioHasta?: string
  /** IDs de fase. Vacío = todas. */
  idsFase?: number[]
  uuidPaciente?: string
  idProtocolo?: number
  idToma?: number
}

export interface ResumenProcedimientoDTO {
  uuidPaciente: string
  folioPaciente: string
  nombrePaciente: string
  pacienteActivo: boolean
  idToma: number | null
  nombreTipo: string | null
  idProtocolo: number | null
  tubos: number
  alicuotas: number
  almacenadas: number
  pendientes: number
  /** Fase del procedimiento. Todas las muestras de una misma toma la comparten. */
  fase?: FaseResumen
}

export interface FiltrosResumenQuery {
  incluirHistorico?: boolean
  busqueda?: string
  fechaDesde?: string
  fechaHasta?: string
  tipos?: string[]
  sexo?: string
  folioDesde?: string
  folioHasta?: string
  /** IDs de fase. Vacío = todas. */
  idsFase?: number[]
}

/** Matches Spring Data's Page<T> JSON serialization */
export interface SpringPage<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number   // current page (0-indexed)
  size: number
  first: boolean
  last: boolean
}

// ============================================
// CONFIGURACIÓN DE ETIQUETAS (IMPRESIÓN)
// ============================================
export type TipoCodigo = 'DATAMATRIX' | 'CODE_128' | 'QR_CODE'
export type DisposicionEtiqueta = 'NOMBRE_CODIGO_ETIQUETA' | 'CODIGO_NOMBRE_ETIQUETA' | 'CODIGO_ETIQUETA' | 'NOMBRE_ETIQUETA_CODIGO'
/** Soporte físico: hoja suelta impresa por el navegador, o rollo enviado como ZPL. */
export type TipoMedio = 'HOJA_AVERY' | 'ROLLO_ZEBRA'
export type TamanoHoja = 'CARTA' | 'A4'

export interface ConfiguracionEtiquetaResponse {
  id: number
  nombre: string
  predeterminada: boolean
  anchoMm: number
  altoMm: number
  dpi: number
  etiquetasPorFila: number
  margenIzquierdoMm: number
  margenSuperiorMm: number
  tipoCodigo: TipoCodigo
  moduloCodigo: number
  /** Ancho de la barra angosta en dots. Solo aplica a Code 128 (^BY en ZPL). */
  anchoBarraCodigo: number
  tamanoFuenteNombre: number
  tamanoFuenteEtiqueta: number
  espaciadoNombre: number
  espaciadoCodigo: number
  espaciadoEtiqueta: number
  mostrarNombre: boolean
  mostrarCodigo: boolean
  mostrarEtiqueta: boolean
  disposicion: DisposicionEtiqueta
  activo: boolean
  fechaCreacion: string
  fechaActualizacion: string
  anchoDots: number
  altoDots: number
  filasPorPagina: number
  espacioHorizontalMm: number
  espacioVerticalMm: number
  margenPaginaSuperiorMm: number
  margenPaginaIzquierdoMm: number

  tipoMedio: TipoMedio
  tamanoHoja: TamanoHoja
  /**
   * Medidas de acomodo tal como están guardadas. Cero significa "no capturado".
   * Son las que el formulario devuelve al backend: no deben confundirse con las
   * `*Efectivo*`, o guardar una edición congelaría el valor deducido y a partir
   * de ahí cambiar el tamaño dejaría de mover el acomodo.
   */
  pasoHorizontalMm: number
  pasoVerticalMm: number
  margenDerechoMm: number
  margenInferiorMm: number
  /** Las mismas medidas ya resueltas. Son las que se usan para dibujar. */
  pasoHorizontalEfectivoMm: number
  pasoVerticalEfectivoMm: number
  margenDerechoEfectivoMm: number
  margenInferiorEfectivoMm: number
  carrilesRolloEfectivo: number
  /** Corrección de calibración de la impresora, aplicada a la hoja completa. */
  ajusteXMm: number
  ajusteYMm: number
  hojaAnchoMm: number
  hojaAltoMm: number
  carrilesRollo: number
  anchoCabezalMm: number
  offsetLhXDots: number
  offsetLhYDots: number
}

export interface ConfiguracionEtiquetaRequest {
  nombre: string
  predeterminada?: boolean
  anchoMm: number
  altoMm: number
  dpi: number
  etiquetasPorFila: number
  margenIzquierdoMm: number
  margenSuperiorMm: number
  tipoCodigo: TipoCodigo
  moduloCodigo: number
  /** Ancho de la barra angosta en dots. Solo aplica a Code 128 (^BY en ZPL). */
  anchoBarraCodigo: number
  tamanoFuenteNombre: number
  tamanoFuenteEtiqueta: number
  espaciadoNombre: number
  espaciadoCodigo: number
  espaciadoEtiqueta: number
  mostrarNombre: boolean
  mostrarCodigo: boolean
  mostrarEtiqueta: boolean
  disposicion: DisposicionEtiqueta
  filasPorPagina: number
  espacioHorizontalMm: number
  espacioVerticalMm: number
  margenPaginaSuperiorMm: number
  margenPaginaIzquierdoMm: number

  tipoMedio?: TipoMedio
  tamanoHoja?: TamanoHoja
  /** Cero significa "dedúcelo de tamaño + separación", como antes del campo. */
  pasoHorizontalMm?: number
  pasoVerticalMm?: number
  margenDerechoMm?: number
  margenInferiorMm?: number
  ajusteXMm?: number
  ajusteYMm?: number
  carrilesRollo?: number
  anchoCabezalMm?: number
  offsetLhXDots?: number
  offsetLhYDots?: number
}

export interface LabelDataDTO {
  /** Id de la muestra o documento. Necesario para acomodar por carriles. */
  id?: number
  etiqueta: string
  nombre: string
  codigoDatos: string
}

export interface PrintableLabelBatchDTO {
  configuracion: ConfiguracionEtiquetaResponse
  etiquetas: LabelDataDTO[]
}

export interface OpcionesEtiqueta {
  tiposCodigo: TipoCodigo[]
  disposiciones: DisposicionEtiqueta[]
}

// ─── Configuración de Horario de Citas ──────────────────────────────────────

export interface ConfiguracionHorarioResponse {
  id: number
  nombre: string
  horaInicio: number
  horaFin: number
  lunes: boolean
  martes: boolean
  miercoles: boolean
  jueves: boolean
  viernes: boolean
  sabado: boolean
  domingo: boolean
  activa: boolean
  fechaCreacion: string
  fechaActualizacion: string
}

export interface ConfiguracionHorarioRequest {
  nombre: string
  horaInicio: number
  horaFin: number
  lunes: boolean
  martes: boolean
  miercoles: boolean
  jueves: boolean
  viernes: boolean
  sabado: boolean
  domingo: boolean
  activa?: boolean
}

// ============================================
// CARGA MASIVA DE RESULTADOS
// ============================================

/** La tabla tal como se leyó del archivo; se devuelve editada al revalidar. */
export interface TablaCarga {
  encabezados: string[]
  filas: string[][]
  /** Número de fila real dentro del archivo, para señalar el problema donde el usuario lo va a buscar. */
  numerosDeFila: number[]
}

export interface ColumnaReconocida {
  indice: number
  encabezado: string
  idParametro: number
  nombreParametro: string
  tipo: TipoParametro
  /** El alias que hizo la coincidencia, para poder explicarla. */
  aliasUsado: string | null
  /** Las configuradas en el catálogo; solo vienen en TEXTO_OPCIONES. */
  opciones: string[]
}

export interface ValorPrevisualizado {
  idParametro: number
  crudo: string
  /** null si el valor se entendió. */
  error: string | null
  /**
   * Para los parámetros de selección, la opción del catálogo a la que
   * corresponde. La resuelve el servidor porque la comparación ignora acentos
   * y mayúsculas, y repetir esa regla aquí crearía dos criterios distintos.
   */
  canonico: string | null
}

export interface FilaPrevisualizada {
  numeroDeFila: number
  folio: string
  uuidParticipante: string | null
  nombreParticipante: string | null
  errorParticipante: string | null
  fecha: string | null
  errorFecha: string | null
  /** Estudio ya registrado para este participante, tipo y día; null si no hay. */
  idEstudioExistente: number | null
  valores: ValorPrevisualizado[]
}

export interface ResumenCarga {
  totalFilas: number
  filasListas: number
  filasConProblemas: number
  columnasReconocidas: number
  columnasIgnoradas: number
  /** Filas que chocan con un estudio ya registrado. */
  filasDuplicadas: number
}

export interface PrevisualizacionCarga {
  idTipoEstudio: number
  nombreTipoEstudio: string
  /** Si trae algo, no se puede continuar: el archivo no encaja con el tipo. */
  problemasDeEstructura: string[]
  /** Columnas que no corresponden a nada; se ignorarán al guardar. */
  columnasIgnoradas: string[]
  /** Parámetros que ninguna columna reclamó; detienen la carga. */
  parametrosSinColumna: string[]
  ordenDeFecha: string | null
  fechaAmbigua: boolean
  columnas: ColumnaReconocida[]
  tabla: TablaCarga
  indiceFolio: number
  indiceFecha: number
  filas: FilaPrevisualizada[]
  resumen: ResumenCarga
}

/** Qué hacer con las filas que chocan con un estudio ya registrado. */
export type PoliticaDuplicados = 'OMITIR' | 'REEMPLAZAR'

export interface DetalleCarga {
  numeroDeFila: number
  folio: string
  nombreParticipante: string
  fecha: string
  /** REGISTRADO, REEMPLAZADO u OMITIDO. */
  accion: string
  idEstudio: number
}

export interface ResultadoCarga {
  registrados: number
  reemplazados: number
  omitidosPorDuplicado: number
  detalle: DetalleCarga[]
}

// ── Carga masiva de laboratorio ──────────────────────────────────────────────

export interface ColumnaExamenCarga {
  indice: number
  encabezado: string
  idExamen: number
  nombreExamen: string
  unidad: string | null
  aliasUsado: string | null
}

export interface ValorExamenCarga {
  idExamen: number
  crudo: string
  /** La celda venía en blanco: ese examen no se hizo. No es un error. */
  vacio: boolean
  error: string | null
  /** Resultado ya registrado para ese participante, examen y día. */
  idResultadoExistente: number | null
}

export interface FilaExamenesCarga {
  numeroDeFila: number
  folio: string
  uuidParticipante: string | null
  nombreParticipante: string | null
  errorParticipante: string | null
  fecha: string | null
  errorFecha: string | null
  valores: ValorExamenCarga[]
}

/** Se cuentan resultados y no filas: es lo que se va a escribir. */
export interface ResumenCargaExamenes {
  totalFilas: number
  filasInservibles: number
  resultadosListos: number
  resultadosConError: number
  celdasVacias: number
  resultadosDuplicados: number
  columnasReconocidas: number
  columnasIgnoradas: number
}

export interface PrevisualizacionCargaExamenes {
  problemasDeEstructura: string[]
  columnasIgnoradas: string[]
  /** Exámenes del catálogo que este archivo no trae. Informativo, no un error. */
  examenesNoIncluidos: string[]
  ordenDeFecha: string | null
  fechaAmbigua: boolean
  columnas: ColumnaExamenCarga[]
  tabla: TablaCarga
  indiceFolio: number
  indiceFecha: number
  filas: FilaExamenesCarga[]
  resumen: ResumenCargaExamenes
}

// ── Carga masiva de muestras y alícuotas ─────────────────────────────────────

/** Las columnas que entiende la plantilla de muestras. */
export type CampoMuestraCarga =
  | 'FOLIO' | 'TIPO_MUESTRA' | 'TUBO' | 'NUMERO_ALICUOTA' | 'FECHA'
  | 'VOLUMEN' | 'UNIDAD' | 'CODIGO_CAJA' | 'POSICION' | 'OBSERVACIONES'

/** Un problema atado a una celda. `campo` null = es de la fila entera. */
export interface ProblemaMuestraCarga {
  campo: CampoMuestraCarga | null
  mensaje: string
}

export interface FilaMuestraCarga {
  numeroDeFila: number
  folio: string | null
  uuidParticipante: string | null
  nombreParticipante: string | null
  tipoMuestra: string | null
  idTipoMuestra: number | null
  tubo: string | null
  idTuboMuestra: number | null
  fecha: string | null
  numeroAlicuota: number | null
  volumen: number | null
  unidad: string | null
  /** La celda venía vacía y se tomó el volumen nominal del tubo. */
  volumenHeredado: boolean
  codigoCaja: string | null
  posicion: string | null
  idPosicionCaja: number | null
  /** La que llevará el vial; es lo único comparable con lo pegado en la caja. */
  etiquetaPrevista: string | null
  claveLote: string | null
  errores: ProblemaMuestraCarga[]
  avisos: ProblemaMuestraCarga[]
}

/** Un lote: la muestra padre que se creará y los viales que cuelgan de ella. */
export interface LoteMuestraCarga {
  clave: string
  folio: string
  nombreParticipante: string | null
  tipoMuestra: string
  tubo: string
  fecha: string | null
  viales: number
  /** Alícuotas que el tubo define; es el denominador de la etiqueta. */
  configuradas: number
  volumenTotal: number | null
  unidad: string | null
  etiquetaPadre: string
  /** La padre nace sin volumen porque todos sus viales llegan ubicados. */
  quedaraAgotada: boolean
  avisos: string[]
}

export interface ResumenCargaMuestras {
  totalFilas: number
  filasListas: number
  filasConProblemas: number
  filasConAvisos: number
  lotes: number
  vialesConPosicion: number
  vialesSinPosicion: number
  volumenesHeredados: number
  /**
   * Filas que traían día pero no hora. Va aquí y no como aviso por fila: una
   * hoja de cálculo no trae hora en ninguna, y marcarlas una a una pintaría de
   * ámbar el archivo entero.
   */
  filasSinHora: number
  columnasIgnoradas: number
}

export interface PrevisualizacionCargaMuestras {
  /** Si trae algo, no se puede continuar: el archivo no tiene la estructura. */
  problemasDeEstructura: string[]
  columnasIgnoradas: string[]
  ordenDeFecha: string | null
  fechaAmbigua: boolean
  traeColumnaFecha: boolean
  tabla: TablaCarga
  /** Dónde está cada columna dentro de la tabla. Las que no vienen faltan aquí. */
  indices: Partial<Record<CampoMuestraCarga, number>>
  filas: FilaMuestraCarga[]
  lotes: LoteMuestraCarga[]
  resumen: ResumenCargaMuestras
}

export interface DetalleCargaMuestras {
  numeroDeFila: number
  folio: string
  etiqueta: string
  tipoMuestra: string
  tubo: string
  /** Dónde quedó, o null si entró sin hueco. */
  posicion: string | null
  idMuestra: number
}

export interface ResultadoCargaMuestras {
  padresCreadas: number
  alicuotasCreadas: number
  alicuotasUbicadas: number
  padresAgotadas: number
  detalle: DetalleCargaMuestras[]
}

// ============================================
// FASES DEL ESTUDIO
// ============================================

/**
 * Una etapa del estudio longitudinal. Hoy el sistema vive en F4; las fases
 * anteriores (F1, F2, F3) existen para cargar históricos y comparar resultados
 * a lo largo del tiempo.
 *
 * Solo un registro puede tener `activa=true` a la vez — es la fase por defecto
 * para toda captura nueva que no especifique `idFase`.
 */
export interface Fase {
  id: number
  uuid: string
  codigo: string
  nombre: string
  descripcion?: string | null
  orden: number
  fechaInicio?: string | null
  fechaFin?: string | null
  activa: boolean
  fechaRegistro: string
  fechaActualizacion: string
}

export interface FaseRequestDTO {
  codigo: string
  nombre: string
  descripcion?: string
  orden: number
  fechaInicio?: string
  fechaFin?: string
}

/** Objeto compacto incluido en DTOs de otras entidades para no inflar el payload. */
export interface FaseResumen {
  id: number
  codigo: string
  nombre: string
}

/**
 * Resumen agregado por fase para el dashboard. Lo devuelve
 * `GET /api/fases/resumen` listo para pintar sin más agregaciones del lado
 * frontend.
 */
export interface FaseResumenAgregado {
  fase: FaseResumen
  participantesIngresados: number
  muestrasRecolectadas: number
  estudiosRealizados: number
  resultadosExamenes: number
  protocolosUsados: number
}

/** Payload de los endpoints de override — cambiar la fase de un registro ya creado. */
export interface CambioFaseRequestDTO {
  idFase: number
  motivo: string
}
