import { useState, useMemo, useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import {
  Edit, Trash2, Search, TestTube, AlertCircle,
  Paperclip, ArrowRightFromLine, History, FlaskConical,
  ChevronDown, ChevronUp, ChevronLeft, MapPinOff, ClipboardList, X, Printer, Tag,
  EyeOff, Eye, Ban, Boxes, ScanLine, PackageCheck, Hourglass, BatteryLow, Loader2,
  SquareArrowOutUpRight, MapPin, CheckSquare, Square, MinusSquare,
} from 'lucide-react'
import { useDeleteMuestra, useDarDeBajaMuestra, useGetAllTraslados, useCancelarPrestamo, useGetTiposMuestraActivos, useListarImpresoras, useImprimirEtiqueta, useImprimirAlicuotas, useImprimirLoteCompleto, useBuscarMuestraPorEtiqueta, useAlicuotarTubo, useAsignarPosicionMuestra, useResumenProcedimientos, useDetalleProcedimiento } from '../hooks/useBiobanco'
import type { AnclaListado, CriteriosListadoMuestras, CriteriosResumen, CriteriosDetalleProcedimiento } from '../hooks/useBiobanco'
import { EscanearEtiquetaModal } from './EscanearEtiquetaModal'
import { useLectorCodigos } from '../hooks/useLectorCodigos'
import { getLabelDataEtiqueta, getLabelDataAlicuotas, getLabelDataLoteCompleto, imprimirAcomodado } from '../api/biobanco.api'
import { AcomodoCarrilesDialog } from '@/components/print/AcomodoCarrilesDialog'
import { useGetConfiguracionesActivas } from '@/features/configuracion/hooks/useEtiquetas'
import { PrintableLabelsView } from '@/components/print/PrintableLabelsView'
import { SedeBadge } from '@/components/common/SedeBadge'
import type { PrintableLabelBatchDTO } from '@/types/api'
import { MuestraFormModal } from './MuestraFormModal'
import { GenerarAlicuotasModal } from './GenerarAlicuotasModal'
import { UbicarLoteModal } from './UbicarLoteModal'
import {
  FiltrosMuestrasPanel,
  FILTROS_VACIOS,
  contarFiltrosActivos,
  type FiltrosMuestra,
} from './FiltrosMuestrasPanel'
import { NavegadorListado } from './NavegadorListado'
import { contenedorDesplazable } from '../lib/desplazamiento'
import { TrasladarMuestraModal } from './TrasladarMuestraModal'
import { HistorialTrasladosModal } from './HistorialTrasladosModal'
import { UbicacionMuestra3DModal } from './ubicacion3d/UbicacionMuestra3DModal'
import { DocumentosDialog } from '@/features/documentos/components/DocumentosDialog'
import { EstudiosMuestraPanel } from './EstudiosMuestraPanel'
import { useAuthStore } from '@/stores/authStore'
import { toast } from 'sonner'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn, formatDate } from '@/lib/utils'
import { MuestraDetalleDTO } from '@/types/api'
import { etiquetaPosicionCaja } from '../lib/posicionCaja'
import { MuestraDrawer } from './MuestraDrawer'
import { SeleccionPosicionCajaModal } from './SeleccionPosicionCajaModal'
import { AlicuotarConProtocoloDialog } from './AlicuotarConProtocoloDialog'

// ── Listado ───────────────────────────────────────────────────────────────────

/**
 * Espera a que el usuario deje de teclear antes de volver a preguntar.
 *
 * Con el listado completo en memoria, filtrar por cada tecla no costaba nada.
 * Ahora cada cambio es una consulta al servidor, y sin esta pausa escribir un
 * folio de seis dígitos dispararía seis.
 */
function useValorDiferido<T>(valor: T, milisegundos = 350): T {
  const [diferido, setDiferido] = useState(valor)
  useEffect(() => {
    const id = setTimeout(() => setDiferido(valor), milisegundos)
    return () => clearTimeout(id)
  }, [valor, milisegundos])
  return diferido
}

/**
 * Coincidencia de una muestra suelta contra el texto buscado.
 *
 * El servidor ya devolvió solo lo que coincide; esto se conserva para saber
 * POR QUÉ coincide una tarjeta —ella misma o alguna de sus alícuotas— y poder
 * desplegarla sola en el segundo caso.
 */
function coincide(m: MuestraDetalleDTO, term: string) {
  const pacienteStr = m.paciente ? `${m.paciente.folio} ${m.paciente.nombreCompleto}` : ''
  return (
    m.etiqueta.toLowerCase().includes(term) ||
    (m.unidad ?? '').toLowerCase().includes(term) ||
    pacienteStr.toLowerCase().includes(term) ||
    (m.tipoMuestra?.nombre ?? '').toLowerCase().includes(term) ||
    (m.tuboMuestra?.nombre ?? '').toLowerCase().includes(term)
  )
}

// ── Traslado helpers ──────────────────────────────────────────────────────────

type EstadoActivo = 'ENVIADA' | 'RECIBIDA' | 'EN_DEVOLUCION'
interface TrasladoInfo {
  idTraslado: number
  institucionNombre: string
  estado: EstadoActivo
  institucionOrigenId: number
  institucionDestinoId: number
}

function activeBadge(estado: EstadoActivo, isOrigen?: boolean) {
  switch (estado) {
    case 'ENVIADA':       return { label: 'En tránsito',   cls: 'border-amber-500/40  text-amber-700  dark:text-amber-400  bg-amber-500/10'  }
    case 'RECIBIDA':      return { label: 'Recibida',      cls: 'border-blue-500/40   text-blue-700   dark:text-blue-400   bg-blue-500/10'   }
    case 'EN_DEVOLUCION':
      return isOrigen
        ? { label: 'Por recibir',    cls: 'border-teal-500/40   text-teal-700   dark:text-teal-400   bg-teal-500/10'   }
        : { label: 'En devolución',  cls: 'border-orange-500/40 text-orange-700 dark:text-orange-400 bg-orange-500/10' }
  }
}

function activeCardBorder(estado: EstadoActivo, isOrigen?: boolean) {
  switch (estado) {
    case 'ENVIADA':       return 'border-amber-500/40'
    case 'RECIBIDA':      return 'border-blue-500/40'
    case 'EN_DEVOLUCION': return isOrigen ? 'border-teal-500/40' : 'border-orange-500/40'
  }
}

function activeBox(estado: EstadoActivo, isOrigen?: boolean) {
  switch (estado) {
    case 'ENVIADA':       return { wrap: 'bg-amber-500/10  border-amber-500/20',  title: 'text-amber-700  dark:text-amber-300',  body: 'text-amber-600  dark:text-amber-400'  }
    case 'RECIBIDA':      return { wrap: 'bg-blue-500/10   border-blue-500/20',   title: 'text-blue-700   dark:text-blue-300',   body: 'text-blue-600   dark:text-blue-400'   }
    case 'EN_DEVOLUCION':
      return isOrigen
        ? { wrap: 'bg-teal-500/10   border-teal-500/20',   title: 'text-teal-700   dark:text-teal-300',   body: 'text-teal-600   dark:text-teal-400'   }
        : { wrap: 'bg-orange-500/10 border-orange-500/20', title: 'text-orange-700 dark:text-orange-300', body: 'text-orange-600 dark:text-orange-400' }
  }
}

// ── Acciones compartidas ──────────────────────────────────────────────────────

interface SharedActions {
  puedeTraslado: boolean
  puedeEntregar?: boolean
  puedeCancelarTraslado: boolean
  puedeEliminarDocs: boolean
  puedeDarBaja: boolean
  userUuid: string
  canUpload: boolean
  myInstitucionId?: number
  onEdit: (m: MuestraDetalleDTO) => void
  onTrasladoClick: (m: MuestraDetalleDTO) => void
  onEntregarClick?: (m: MuestraDetalleDTO) => void
  onCancelarEnvio: (idTraslado: number, motivo: string) => void
  onHistorial: (m: MuestraDetalleDTO) => void
  onDocumentos: (id: number) => void
  onResultados: (m: MuestraDetalleDTO) => void
  onGenerarAlicuotas: (m: MuestraDetalleDTO) => void
  onAlicuotarTubo: (m: MuestraDetalleDTO) => void
  onAlicuotarConProtocolo: (m: MuestraDetalleDTO) => void
  onUbicarLote: (m: MuestraDetalleDTO) => void
  onDelete: (id: number) => void
  onDarBaja: (id: number, motivo: string) => void
  onPrintEtiqueta: (id: number) => void
  onPrintAlicuotas: (id: number) => void
  onPrintLoteCompleto: (id: number) => void
  onVerUbicacion3D: (m: MuestraDetalleDTO) => void
  onUbicar: (m: MuestraDetalleDTO) => void
}

function DarDeBajaButton({
  muestra,
  onDarBaja,
}: {
  muestra: MuestraDetalleDTO
  onDarBaja: (id: number, motivo: string) => void
}) {
  const [motivo, setMotivo] = useState('')
  return (
    <AlertDialog onOpenChange={(open) => { if (!open) setMotivo('') }}>
      <AlertDialogTrigger asChild>
        <Button
          variant="outline" size="sm"
          className="text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
          title="Dar de baja (irreversible)"
        >
          <Ban className="h-3 w-3" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Dar de baja la muestra {muestra.etiqueta}?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta acción es <strong>irreversible</strong>. La muestra pasará a estado BAJA:
            se libera su posición (si tenía), no se podrá prestar, alicuotar ni aplicar
            estudios. El historial y los estudios ya realizados se conservan.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2">
          <label className="text-xs font-medium">Motivo (obligatorio)</label>
          <textarea
            className="w-full rounded border bg-background px-2 py-1 text-xs"
            rows={3}
            maxLength={500}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Motivo de la baja..."
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => onDarBaja(muestra.id, motivo.trim())}
            disabled={motivo.trim().length === 0}
            className="bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-50"
          >
            Dar de baja
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function MuestraFooter({
  muestra,
  trasladoInfo,
  actions,
  numAlicuotas = 0,
  alicuotasPendientes = 0,
}: {
  muestra: MuestraDetalleDTO
  trasladoInfo: TrasladoInfo | undefined
  actions: SharedActions
  numAlicuotas?: number
  /** Alicuotas creadas cuyo volumen sigue reservado en esta padre. */
  alicuotasPendientes?: number
}) {
  const [cancelMotivo, setCancelMotivo] = useState('')
  const esTrasladada = !!trasladoInfo
  const isPrestada = muestra.estadoMuestra === 'PRESTADA'
  const noEsMia = muestra.idInstitucion != null
    && actions.myInstitucionId != null
    && muestra.idInstitucion !== actions.myInstitucionId
  const noEnMiPosesion = muestra.idInstitucionActual != null
    && actions.myInstitucionId != null
    && muestra.idInstitucionActual !== actions.myInstitucionId
  const noEditable = isPrestada || noEsMia || noEnMiPosesion
  const esBaja = muestra.estadoMuestra === 'BAJA'
  // Una muestra dada de baja no puede prestarse: el backend lo rechaza con 409.
  // Sin esta condicion se ofrecia una accion condenada a fallar.
  // Una muestra agotada es un tubo que ya se desechó: prestarla no significa
  // nada físicamente. El resto de acciones sí siguen teniendo sentido —su
  // registro es el producto—, así que la tarjeta se mantiene completa.
  const puedeEnviar = !esTrasladada && !noEnMiPosesion && actions.puedeTraslado
    && !esBaja && !esVolumenCero(muestra)
  const puedeCancel = trasladoInfo?.estado === 'ENVIADA' && actions.puedeCancelarTraslado
  const esPadre = muestra.idMuestraPadre == null
  // Aproximacion del lado del cliente: el servidor cuenta los huecos del lote
  // de ESTA institucion y rechaza con un mensaje claro si no cuadra. Aqui solo
  // decide si el boton se ofrece.
  const alicuotasConfiguradas = muestra.tuboMuestra?.numeroAlicuotas ?? 0
  const huecosLibres = Math.max(0, alicuotasConfiguradas - numAlicuotas)

  return (
    <CardFooter className="flex flex-wrap gap-2 pt-3 border-t mt-auto">
      <Button
        variant="outline" size="sm"
        onClick={() => actions.onEdit(muestra)}
        className="flex-1"
        disabled={noEditable}
        title={noEnMiPosesion ? 'Muestra fuera de este biobanco' : isPrestada ? 'No se puede editar una muestra en tránsito' : noEsMia ? 'Solo la institución propietaria puede editar' : undefined}
      >
        <Edit className="mr-1 h-3 w-3" />
        Editar
      </Button>

      {/* Un lote no se cierra al crearse: si la extraccion salio corta se hacen
          las que alcanzan y mas tarde se completan las que faltan. El boton
          sigue disponible mientras al tubo le queden huecos. */}
      {esPadre && !noEnMiPosesion && !isPrestada && !esBaja && !muestra.agotada && huecosLibres > 0 && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onGenerarAlicuotas(muestra)}
          className="text-purple-600 dark:text-purple-400 border-purple-500/30 hover:bg-purple-500/10"
          title={numAlicuotas === 0
            ? 'Generar alícuotas'
            : `Completar el lote: faltan ${huecosLibres} de ${alicuotasConfiguradas}`}
        >
          <FlaskConical className="h-3 w-3 mr-1" />
          {numAlicuotas === 0 ? 'Alícuotas' : `Completar lote (${huecosLibres})`}
        </Button>
      )}

      {/* 2ª pasada: un tubo primario del protocolo con volumen disponible puede
          alicuotarse, generando un lote nuevo (L+1). */}
      {esPadre && muestra.idProtocolo != null && muestra.accionTubo === 'ALICUOTAR'
        && !noEnMiPosesion && !isPrestada && !esBaja && !muestra.agotada
        && (muestra.valorDisponible ?? 0) > 0 && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onAlicuotarTubo(muestra)}
          className="text-purple-600 dark:text-purple-400 border-purple-500/30 hover:bg-purple-500/10"
          title="Alicuotar este tubo en un lote nuevo"
        >
          <FlaskConical className="h-3 w-3 mr-1" />
          Alicuotar tubo
        </Button>
      )}

      {esPadre && noEsMia && !noEnMiPosesion && !isPrestada && !esBaja && !muestra.agotada
        && (muestra.valorDisponible ?? 0) > 0 && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onAlicuotarConProtocolo(muestra)}
          className="text-teal-600 dark:text-teal-400 border-teal-500/30 hover:bg-teal-500/10"
          title="Alicuotar con un protocolo de su institución"
        >
          <FlaskConical className="h-3 w-3 mr-1" />
          Alicuotar con mi protocolo
        </Button>
      )}

      {/* Ubicar el lote entero en lugar de hueco por hueco: las alicuotas son
          las que de verdad se guardan, y son varias por muestra. */}
      {esPadre && !noEnMiPosesion && !isPrestada && alicuotasPendientes > 0 && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onUbicarLote(muestra)}
          className="text-blue-600 dark:text-blue-400 border-blue-500/30 hover:bg-blue-500/10"
          title="Asignar posición a todas las alícuotas pendientes"
        >
          <PackageCheck className="h-3 w-3 mr-1" />
          Ubicar lote ({alicuotasPendientes})
        </Button>
      )}

      {puedeEnviar && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onTrasladoClick(muestra)}
          className="text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
          title="Trasladar a institución externa"
        >
          <ArrowRightFromLine className="h-3 w-3" />
        </Button>
      )}

      {puedeCancel && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="outline" size="sm"
              className="text-rose-600 dark:text-rose-400 border-rose-500/30 hover:bg-rose-500/10"
              title="Cancelar envío — devolver muestra al biobanco"
            >
              <X className="h-3 w-3" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Cancelar el envío de {muestra.etiqueta}?</AlertDialogTitle>
              <AlertDialogDescription>
                La muestra <strong>{muestra.etiqueta}</strong> está en tránsito hacia{' '}
                <strong>{trasladoInfo!.institucionNombre}</strong>. Al cancelar, el préstamo quedará
                anulado y la muestra regresará a estado <strong>Sin posición</strong> en su institución.
                Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <div className="space-y-1.5 py-2">
              <label className="text-xs font-medium">Motivo de la cancelación</label>
              <Input
                placeholder="Motivo (máx. 100 caracteres)"
                maxLength={100}
                value={cancelMotivo}
                onChange={(e) => setCancelMotivo(e.target.value)}
              />
              <p className="text-[10px] text-muted-foreground text-right">{cancelMotivo.length}/100</p>
            </div>
            <AlertDialogFooter>
              <AlertDialogCancel onClick={() => setCancelMotivo('')}>Mantener envío</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => { actions.onCancelarEnvio(trasladoInfo!.idTraslado, cancelMotivo.trim()); setCancelMotivo('') }}
                className="bg-rose-600 text-white hover:bg-rose-700"
                disabled={!cancelMotivo.trim()}
              >
                Sí, cancelar envío
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* El 3D solo tiene sentido cuando la muestra esta fisicamente aqui y en
          una posicion: prestada o sin posicion, la tarjeta ya dice donde esta. */}
      {muestra.ubicacion && !isPrestada && !noEnMiPosesion && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onVerUbicacion3D(muestra)}
          title="Ver ubicación en 3D"
          className="text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10"
        >
          <Boxes className="h-3 w-3" />
        </Button>
      )}

      <Button variant="outline" size="sm" onClick={() => actions.onHistorial(muestra)} title="Historial de traslados">
        <History className="h-3 w-3" />
      </Button>

      <Button
        variant="outline" size="sm"
        onClick={() => actions.onResultados(muestra)}
        title="Resultados de calidad"
        className="text-primary border-primary/30 hover:bg-primary/10"
      >
        <ClipboardList className="h-3 w-3" />
      </Button>

      <Button variant="outline" size="sm" onClick={() => actions.onDocumentos(muestra.id)} title="Documentos adjuntos">
        <Paperclip className="h-3 w-3" />
      </Button>

      <Button
        variant="outline" size="sm"
        onClick={() => actions.onPrintEtiqueta(muestra.id)}
        title="Imprimir etiqueta"
        className="text-sky-600 dark:text-sky-400 border-sky-500/30 hover:bg-sky-500/10"
      >
        <Printer className="h-3 w-3" />
      </Button>

      {esPadre && numAlicuotas > 0 && (
        <Button
          variant="outline" size="sm"
          onClick={() => actions.onPrintLoteCompleto(muestra.id)}
          title="Imprimir padre + todas las alícuotas"
          className="text-sky-600 dark:text-sky-400 border-sky-500/30 hover:bg-sky-500/10"
        >
          <Printer className="h-3 w-3 mr-1" />
          Todo
        </Button>
      )}

      {/* Dar de baja: solo la institución propietaria, y si la muestra no está en tránsito */}
      {actions.puedeDarBaja && !noEsMia && !isPrestada && muestra.estadoMuestra !== 'BAJA' && (
        <DarDeBajaButton muestra={muestra} onDarBaja={actions.onDarBaja} />
      )}

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="outline" size="sm"
            className="text-destructive border-destructive/30 hover:bg-destructive/5 hover:text-destructive"
            title={noEnMiPosesion ? 'Muestra fuera de este biobanco' : isPrestada ? 'No se puede eliminar una muestra en tránsito' : noEsMia ? 'Solo la institución propietaria puede eliminar' : 'Eliminar muestra'}
            disabled={noEditable}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar muestra {muestra.etiqueta}?</AlertDialogTitle>
            <AlertDialogDescription>
              La muestra <strong>{muestra.etiqueta}</strong>
              {muestra.paciente ? ` del participante ${muestra.paciente.nombreCompleto}` : ''} será
              eliminada permanentemente junto con sus alícuotas, estudios e historial.
              Para eliminarla, ninguna alícuota debe tener posición en caja asignada.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => actions.onDelete(muestra.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </CardFooter>
  )
}

// ── Card muestra padre ────────────────────────────────────────────────────────

interface PadreCardProps {
  muestra: MuestraDetalleDTO
  numAlicuotas: number
  /** Alicuotas creadas cuyo volumen sigue reservado en esta padre. */
  alicuotasPendientes?: number
  trasladoInfo: TrasladoInfo | undefined
  isExpanded: boolean
  onToggle: () => void
  actions: SharedActions
  /**
   * La padre ya no encabeza el lote: una alícuota con volumen ocupa su sitio y
   * esta tarjeta vive dentro del desplegable. Sin esto pintaría su propio botón
   * de desplegar dentro de lo ya desplegado.
   */
  ocultarToggle?: boolean
}

/**
 * Envoltorio que identifica cada tarjeta en el DOM y la enmarca cuando fue la
 * localizada por el lector.
 *
 * El `data-muestra-id` es lo que permite hacer scroll hasta ella sin sacar una
 * ref por tarjeta, que con las alícuotas apareciendo y desapareciendo del grid
 * sería un mapa de refs que hay que limpiar a mano.
 *
 * Conserva `h-full` porque este div pasa a ser la celda del grid: sin él, la
 * tarjeta deja de estirarse y las alturas de la fila se descuadran.
 */
function MarcoLocalizada({ id, resaltada, children }: {
  id: number
  resaltada: boolean
  children: React.ReactNode
}) {
  return (
    <div
      data-muestra-id={id}
      className={`h-full rounded-lg transition-all duration-500 ${
        resaltada
          ? 'ring-2 ring-primary ring-offset-2 ring-offset-background shadow-lg'
          : 'ring-0'
      }`}
    >
      {children}
    </div>
  )
}

/**
 * Si el tubo se repartió entero por consumo normal.
 *
 * <p>Una muestra dada de baja no cuenta como agotada aunque no le quede
 * volumen: la baja es una decisión —contaminación, pérdida, retiro de
 * consentimiento— y define el estado. Mezclarlas haría imposible responder
 * cuántas muestras se echaron a perder.</p>
 */
function estaAgotada(m: MuestraDetalleDTO) {
  return Boolean(m.agotada) && m.estadoMuestra !== 'BAJA'
}

function esVolumenCero(m: MuestraDetalleDTO) {
  return Boolean(m.agotada) || (m.valor != null && m.valor <= 0)
}

/**
 * Sello de «agotada» sobre la tarjeta de una muestra ya repartida.
 *
 * <p>Antes esto era una insignia más entre otras cinco, y una muestra agotada se
 * veía prácticamente igual que una llena: en una rejilla de veinte tarjetas
 * había que leer cada una para saber cuáles quedan. Un tubo agotado es el estado
 * más común del listado —toda muestra padre acaba ahí— y distinguirlo de un
 * vistazo es lo que hace utilizable la pantalla.</p>
 *
 * <p>Va <b>encima</b> del contenido y no detrás, que es lo que lo hace legible
 * sobre las insignias de colores. Por eso la opacidad es baja y
 * {@code pointer-events-none}: se ve, pero ni tapa el texto ni se come los
 * clics de los botones que hay debajo.</p>
 */
function SelloAgotada({ fecha }: { fecha?: string | null }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-lg"
      title={fecha
        ? `Consumida por completo el ${new Date(fecha).toLocaleDateString('es-MX')}`
        : 'Consumida por completo'}
    >
      {/* Rayado diagonal: da la textura de «fuera de inventario» sin competir
          con el texto. */}
      <div
        className="absolute inset-0 opacity-[0.10] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(45deg, currentColor 0 1px, transparent 1px 9px)',
        }}
      />
      <span
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-[18deg]
                   whitespace-nowrap text-[2.1rem] font-black uppercase tracking-[0.18em]
                   text-slate-700/[0.20] dark:text-slate-100/[0.20]"
      >
        Agotada
      </span>
    </div>
  )
}

export function PadreCard({ muestra, numAlicuotas, alicuotasPendientes = 0, trasladoInfo, isExpanded, onToggle, actions, ocultarToggle = false }: PadreCardProps) {
  const isOrigen = trasladoInfo ? trasladoInfo.institucionOrigenId === actions.myInstitucionId : undefined
  const badge = trasladoInfo ? activeBadge(trasladoInfo.estado, isOrigen) : null
  const box   = trasladoInfo ? activeBox(trasladoInfo.estado, isOrigen) : null
  const noEnMiPosesion = muestra.idInstitucionActual != null
    && actions.myInstitucionId != null
    && muestra.idInstitucionActual !== actions.myInstitucionId
  const esMia = muestra.idInstitucion != null
    && muestra.idInstitucion === actions.myInstitucionId

  // El tubo se repartió entero y se desechó. No es una baja —esa es una decisión
  // y define el estado— así que no puede pintarse como tal, pero sí tiene que
  // distinguirse de una muestra con volumen sin leer la tarjeta entera.
  const agotada = estaAgotada(muestra)

  return (
    <div className="relative h-full">
      <Card className={cn(
        'h-full flex flex-col',
        noEnMiPosesion && 'opacity-60',
        // Desaturar es lo que de verdad separa «inventario vivo» de «ya
        // repartido» en una rejilla densa: las insignias de colores de una
        // muestra agotada dejan de competir por la atención con las de una que
        // todavía tiene volumen.
        agotada && 'relative overflow-hidden bg-muted/40 border-slate-400/60 dark:border-slate-500/60 saturate-[.45]',
        trasladoInfo ? activeCardBorder(trasladoInfo.estado, isOrigen) : '',
      )}>
        {agotada && <SelloAgotada fecha={muestra.fechaAgotamiento} />}
        <CardHeader className="pb-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex-1 min-w-0">
              <CardTitle className="text-base font-mono leading-tight">{muestra.etiqueta}</CardTitle>
              <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                <SedeBadge
                  idInstitucion={muestra.idInstitucion}
                  nombreInstitucion={muestra.nombreInstitucion}
                />
                {muestra.fase && (
                  <span
                    className="inline-flex items-center text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-500/40 bg-indigo-500/10 rounded-full px-2 py-0.5"
                    title={`Fase: ${muestra.fase.nombre}`}
                  >
                    {muestra.fase.codigo}
                  </span>
                )}
                {muestra.tipoMuestra && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground border rounded-full px-2 py-0.5">
                    <FlaskConical className="h-2.5 w-2.5" />
                    {muestra.tipoMuestra.nombre}
                  </span>
                )}
                {muestra.tuboMuestra && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground border rounded-full px-2 py-0.5">
                    <TestTube className="h-2.5 w-2.5" />
                    {muestra.tuboMuestra.nombre}
                  </span>
                )}
                {numAlicuotas > 0 && (
                  <span className="inline-flex items-center text-[10px] font-medium text-primary border border-primary/30 bg-primary/5 rounded-full px-2 py-0.5">
                    {numAlicuotas} alícuota{numAlicuotas !== 1 ? 's' : ''}
                  </span>
                )}
                {/* El tubo se vació y se desechó. No es una baja: la baja es una
                    decision —contaminacion, perdida, retiro de consentimiento—
                    y esto es un hecho consumado del uso normal. */}
                {agotada && (
                  <span
                    // Rellena y no de contorno: entre cinco insignias de borde
                    // fino, la que marca el estado más definitivo era la que
                    // menos se veía.
                    className="relative z-20 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-white dark:text-slate-900 bg-slate-600 dark:bg-slate-300 rounded-full px-2 py-0.5"
                    title={muestra.fechaAgotamiento
                      ? `Consumida por completo el ${new Date(muestra.fechaAgotamiento).toLocaleDateString('es-MX')}`
                      : 'Consumida por completo'}
                  >
                    <BatteryLow className="h-2.5 w-2.5" />
                    Agotada
                  </span>
                )}
                {alicuotasPendientes > 0 && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-500/30 bg-amber-500/10 rounded-full px-2 py-0.5"
                    title="Su volumen está reservado y se descontará al asignarles posición"
                  >
                    <Hourglass className="h-2.5 w-2.5" />
                    {alicuotasPendientes} sin ubicar
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              {/* La baja es irreversible y define el estado de la muestra, asi que
                  se antepone a cualquier distintivo de ubicacion: antes, una muestra
                  dada de baja se veia igual que una activa sin posicion asignada. */}
              {muestra.estadoMuestra === 'BAJA' ? (
                <Badge variant="outline" className="border-destructive/40 text-destructive bg-destructive/10 whitespace-nowrap text-xs">
                  Dada de baja
                </Badge>
              ) : trasladoInfo && trasladoInfo.estado === 'ENVIADA' ? (
                <Badge variant="outline" className={`${badge!.cls} whitespace-nowrap text-xs`}>
                  {badge!.label}
                </Badge>
              ) : trasladoInfo && trasladoInfo.estado === 'EN_DEVOLUCION' ? (
                <Badge variant="outline" className={`${badge!.cls} whitespace-nowrap text-xs`}>
                  {badge!.label}
                </Badge>
              ) : noEnMiPosesion && esMia ? (
                <Badge variant="outline" className="border-gray-500/40 text-gray-600 dark:text-gray-400 bg-gray-500/10 text-xs">
                  Fuera
                </Badge>
              ) : noEnMiPosesion && !esMia ? (
                <Badge variant="outline" className="border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10 text-xs">
                  Devuelta
                </Badge>
              ) : muestra.ubicacion ? (
                <Badge variant="outline" className="border-green-500/40 text-green-700 dark:text-green-400 bg-green-500/10 text-xs">
                  En biobanco
                </Badge>
              ) : esVolumenCero(muestra) ? (
                <Badge variant="outline" className="border-slate-500/30 text-slate-500 dark:text-slate-400 bg-slate-500/10 text-xs">
                  Consumida
                </Badge>
              ) : (
                <Badge variant="outline" className="border-orange-500/30 text-orange-600 dark:text-orange-400 bg-orange-500/10 text-xs">
                  Sin ubicación
                </Badge>
              )}
              {!esMia && muestra.idInstitucion != null && (
                <Badge variant="outline" className="border-purple-500/40 text-purple-700 dark:text-purple-400 bg-purple-500/10 text-xs">
                  Externa
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <span className="font-medium">Valor:</span>
              <p className="text-muted-foreground">{muestra.valor != null ? `${muestra.valor} ${muestra.unidad ?? ''}` : '—'}</p>
            </div>
            <div>
              <span className="font-medium">Recolección:</span>
              <p className="text-muted-foreground">{formatDate(muestra.fechaRecoleccion)}</p>
            </div>
          </div>

          <div className="text-sm">
            <span className="font-medium">Participante:</span>
            <p className="text-muted-foreground truncate">
              {muestra.paciente ? `${muestra.paciente.folio} — ${muestra.paciente.nombreCompleto}` : '—'}
            </p>
            {muestra.paciente && muestra.paciente.activo === false && (
              <span className="inline-flex items-center gap-1 text-[10px] text-red-700 dark:text-red-400 border border-red-500/40 bg-red-500/10 rounded-full px-2 py-0.5 mt-1">
                <Ban className="h-2.5 w-2.5" />
                En cuarentena (participante inactivo)
              </span>
            )}
          </div>

          {trasladoInfo && trasladoInfo.estado === 'ENVIADA' ? (
            <div className={`text-sm rounded-md border px-2 py-1.5 ${box!.wrap}`}>
              <span className={`font-medium ${box!.title}`}>En tránsito:</span>
              <p className={`text-xs mt-0.5 ${box!.body}`}>Pendiente de recepción</p>
            </div>
          ) : trasladoInfo && trasladoInfo.estado === 'EN_DEVOLUCION' ? (
            <div className={`text-sm rounded-md border px-2 py-1.5 ${box!.wrap}`}>
              <span className={`font-medium ${box!.title}`}>{isOrigen ? 'Por recibir:' : 'Devolución:'}</span>
              <p className={`text-xs mt-0.5 ${box!.body}`}>{isOrigen ? 'Pendiente de recepción' : 'En proceso de devolución'}</p>
            </div>
          ) : noEnMiPosesion ? (
            <div className={`text-sm rounded-md border px-2 py-1.5 ${esMia ? 'border-gray-300/40 bg-gray-500/5' : 'border-blue-300/40 bg-blue-500/5'}`}>
              <span className={`font-medium ${esMia ? 'text-gray-500 dark:text-gray-400' : 'text-blue-600 dark:text-blue-400'}`}>Ubicación:</span>
              <p className={`text-xs mt-0.5 ${esMia ? 'text-gray-500 dark:text-gray-400' : 'text-blue-600 dark:text-blue-400'}`}>
                En biobanco de {muestra.nombreInstitucionActual ?? 'otra institución'}
              </p>
            </div>
          ) : muestra.ubicacion ? (
            <div className="text-sm">
              <span className="font-medium">Ubicación:</span>
              <p className="text-muted-foreground text-xs">
                {muestra.ubicacion.codigoCaja} — {etiquetaPosicionCaja(muestra.ubicacion.fila, muestra.ubicacion.columna)}
                {' '}(Piso {muestra.ubicacion.numeroPiso}, {muestra.ubicacion.codigoRefrigerador})
              </p>
            </div>
          ) : (
            <div className="text-sm invisible select-none" aria-hidden>
              <span className="font-medium">Ubicación:</span>
              <p className="text-xs">—</p>
            </div>
          )}

          {muestra.observaciones ? (
            <div className="text-sm">
              <span className="font-medium">Observaciones:</span>
              <p className="text-muted-foreground text-xs mt-1 line-clamp-2">{muestra.observaciones}</p>
            </div>
          ) : (
            <div className="text-sm invisible select-none" aria-hidden>
              <span className="font-medium">Observaciones:</span>
              <p className="text-xs mt-1">—</p>
            </div>
          )}
        </CardContent>

        <MuestraFooter muestra={muestra} trasladoInfo={trasladoInfo} actions={actions} numAlicuotas={numAlicuotas} alicuotasPendientes={alicuotasPendientes} />
      </Card>

      {/* Botón toggle circular — mitad dentro / mitad fuera del borde derecho, centrado */}
      {numAlicuotas > 0 && !ocultarToggle && (
        <button
          onClick={onToggle}
          title={isExpanded ? 'Colapsar alícuotas' : `Ver ${numAlicuotas} alícuota${numAlicuotas !== 1 ? 's' : ''}`}
          className="
            absolute right-0 top-1/2
            translate-x-1/2 -translate-y-1/2
            z-10
            h-7 w-7 rounded-full
            flex items-center justify-center
            bg-background border border-border shadow-sm
            hover:bg-muted transition-colors
          "
        >
          {isExpanded
            ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
            : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          }
        </button>
      )}
    </div>
  )
}

// ── Card alícuota (hijo) — mismo esqueleto que padre, tono atenuado ───────────

interface AlicuotaCardProps {
  muestra: MuestraDetalleDTO
  trasladoInfo: TrasladoInfo | undefined
  actions: SharedActions
  /**
   * Esta alícuota encabeza el lote en lugar de su muestra padre.
   *
   * <p>Ocurre cuando la padre ya se repartió entera. La padre es un registro
   * del tubo del que salieron los viales —casi nunca tiene posición y siempre
   * acaba en cero—, así que dejarla al frente hacía que un lote con cinco
   * viales llenos se viera, de un vistazo, como un lote agotado. Al frente va
   * lo que de verdad queda en el congelador; la padre baja al desplegable con
   * su sello.</p>
   */
  cabeceraDeLote?: {
    /** Cuántas tarjetas más hay en el lote, incluida la padre. */
    restantes: number
    isExpanded: boolean
    onToggle: () => void
    etiquetaPadre: string
  }
}

export function AlicuotaCard({ muestra, trasladoInfo, actions, cabeceraDeLote }: AlicuotaCardProps) {
  const esTrasladada = !!trasladoInfo
  const isOrigen = trasladoInfo ? trasladoInfo.institucionOrigenId === actions.myInstitucionId : undefined
  const badge  = trasladoInfo ? activeBadge(trasladoInfo.estado, isOrigen) : null
  const box    = trasladoInfo ? activeBox(trasladoInfo.estado, isOrigen) : null
  const noEnMiPosesion = muestra.idInstitucionActual != null
    && actions.myInstitucionId != null
    && muestra.idInstitucionActual !== actions.myInstitucionId
  const sinUbicacion = !muestra.ubicacion && !esTrasladada && !noEnMiPosesion && !esVolumenCero(muestra)
  const esPrestada = muestra.idInstitucion != null
    && actions.myInstitucionId != null
    && muestra.idInstitucion !== actions.myInstitucionId

  const tarjeta = (
    <Card className={cn(
      'h-full flex flex-col',
      // Como cabecera deja de vestirse de tarjeta secundaria: es la que
      // representa lo que queda del lote, no un apéndice de la padre.
      cabeceraDeLote ? 'border' : 'border border-dashed bg-muted/20',
      cabeceraDeLote
        ? (noEnMiPosesion && 'opacity-60')
        : (noEnMiPosesion ? 'opacity-50' : 'opacity-80'),
      trasladoInfo
        ? activeCardBorder(trasladoInfo.estado, isOrigen)
        : (cabeceraDeLote ? '' : 'border-muted-foreground/40'),
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className={cn(
              'text-base font-mono leading-tight',
              !cabeceraDeLote && 'text-muted-foreground',
            )}>
              {muestra.etiqueta}
            </CardTitle>
            {/* Encabezar el lote no la convierte en la muestra de origen: de
                dónde salió es parte de su identidad y tiene que seguir a la
                vista sin desplegar nada. */}
            {cabeceraDeLote && (
              <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground"
                 title={`Procede del tubo ${cabeceraDeLote.etiquetaPadre}, ya repartido`}>
                de {cabeceraDeLote.etiquetaPadre}
              </p>
            )}
            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
              {/* Siempre visible: una misma muestra padre puede tener alícuotas
                  generadas por cada institución por la que ha pasado, y ocultar
                  las propias las volvería indistinguibles de las ajenas. */}
              <SedeBadge
                idInstitucion={muestra.idInstitucion}
                nombreInstitucion={muestra.nombreInstitucion}
                mostrarSiempre
                accion="Generada por"
              />
              {muestra.fase && (
                <span
                  className="inline-flex items-center text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-500/40 bg-indigo-500/10 rounded-full px-2 py-0.5"
                  title={`Fase: ${muestra.fase.nombre}`}
                >
                  {muestra.fase.codigo}
                </span>
              )}
              {muestra.numeroEnLote != null ? (
                <span className="inline-flex items-center text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-500/30 bg-amber-500/10 rounded-full px-2 py-0.5">
                  {muestra.numeroLote != null ? `Lote ${muestra.numeroLote} · ` : ''}#{muestra.numeroEnLote}
                </span>
              ) : muestra.numeroAlicuota != null && muestra.totalAlicuotas != null ? (
                <span className="inline-flex items-center text-[10px] font-medium text-amber-600 dark:text-amber-400 border border-amber-500/30 bg-amber-500/10 rounded-full px-2 py-0.5">
                  Alíc. {muestra.numeroAlicuota}/{muestra.totalAlicuotas}
                </span>
              ) : null}
              {/* Hasta que no ocupa un hueco, la alicuota es una promesa contra
                  la padre: su volumen esta reservado pero no descontado. */}
              {muestra.materializada === false && (
                <span
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-amber-700 dark:text-amber-300 border border-amber-500/40 bg-amber-500/15 rounded-full px-2 py-0.5"
                  title="Asigne una posición para descontar su volumen de la muestra padre"
                >
                  <Hourglass className="h-2.5 w-2.5" />
                  Pendiente de ubicar
                </span>
              )}
              {muestra.tuboMuestra && (
                <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground border rounded-full px-2 py-0.5">
                  <TestTube className="h-2.5 w-2.5" />
                  {muestra.tuboMuestra.nombre}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            {trasladoInfo && trasladoInfo.estado === 'ENVIADA' ? (
              <Badge variant="outline" className={`${badge!.cls} whitespace-nowrap text-xs`}>
                {badge!.label}
              </Badge>
            ) : trasladoInfo && trasladoInfo.estado === 'EN_DEVOLUCION' ? (
              <Badge variant="outline" className={`${badge!.cls} whitespace-nowrap text-xs`}>
                {badge!.label}
              </Badge>
            ) : noEnMiPosesion && !esPrestada ? (
              <Badge variant="outline" className="border-gray-500/40 text-gray-600 dark:text-gray-400 bg-gray-500/10 text-xs">
                Fuera
              </Badge>
            ) : noEnMiPosesion && esPrestada ? (
              <Badge variant="outline" className="border-blue-500/40 text-blue-600 dark:text-blue-400 bg-blue-500/10 text-xs">
                Devuelta
              </Badge>
            ) : sinUbicacion ? (
              <Badge variant="outline" className="border-orange-500/30 text-orange-600 dark:text-orange-400 bg-orange-500/10 text-xs">
                Sin ubicación
              </Badge>
            ) : esVolumenCero(muestra) && !muestra.ubicacion ? (
              <Badge variant="outline" className="border-slate-500/30 text-slate-500 dark:text-slate-400 bg-slate-500/10 text-xs">
                Consumida
              </Badge>
            ) : (
              <Badge variant="outline" className="border-green-400 text-green-700 bg-green-50 text-xs">
                En biobanco
              </Badge>
            )}
            {esPrestada && (
              <Badge variant="outline" className="border-purple-500/40 text-purple-700 dark:text-purple-400 bg-purple-500/10 text-xs">
                Externa
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div>
            <span className="font-medium">Volumen:</span>
            <p className="text-muted-foreground">{muestra.valor != null ? `${muestra.valor} ${muestra.unidad ?? ''}` : '—'}</p>
          </div>
          <div>
            <span className="font-medium">Recolección:</span>
            <p className="text-muted-foreground">{formatDate(muestra.fechaRecoleccion)}</p>
          </div>
        </div>

        <div className="text-sm">
          <span className="font-medium">Participante:</span>
          <p className="text-muted-foreground truncate">
            {muestra.paciente ? `${muestra.paciente.folio} — ${muestra.paciente.nombreCompleto}` : '—'}
          </p>
        </div>

        {trasladoInfo && trasladoInfo.estado === 'ENVIADA' ? (
          <div className={`text-sm rounded-md border px-2 py-1.5 ${box!.wrap}`}>
            <span className={`font-medium ${box!.title}`}>En tránsito:</span>
            <p className={`text-xs mt-0.5 ${box!.body}`}>Pendiente de recepción</p>
          </div>
        ) : trasladoInfo && trasladoInfo.estado === 'EN_DEVOLUCION' ? (
          <div className={`text-sm rounded-md border px-2 py-1.5 ${box!.wrap}`}>
            <span className={`font-medium ${box!.title}`}>{isOrigen ? 'Por recibir:' : 'Devolución:'}</span>
            <p className={`text-xs mt-0.5 ${box!.body}`}>{isOrigen ? 'Pendiente de recepción' : 'En proceso de devolución'}</p>
          </div>
        ) : noEnMiPosesion ? (
          <div className={`text-sm rounded-md border px-2 py-1.5 ${!esPrestada ? 'border-gray-300/40 bg-gray-500/5' : 'border-blue-300/40 bg-blue-500/5'}`}>
            <span className={`font-medium ${!esPrestada ? 'text-gray-500 dark:text-gray-400' : 'text-blue-600 dark:text-blue-400'}`}>Ubicación:</span>
            <p className={`text-xs mt-0.5 ${!esPrestada ? 'text-gray-500 dark:text-gray-400' : 'text-blue-600 dark:text-blue-400'}`}>
              En biobanco de {muestra.nombreInstitucionActual ?? 'otra institución'}
            </p>
          </div>
        ) : muestra.ubicacion ? (
          <div className="text-sm">
            <span className="font-medium">Ubicación:</span>
            <p className="text-muted-foreground text-xs">
              {muestra.ubicacion.codigoCaja} — {etiquetaPosicionCaja(muestra.ubicacion.fila, muestra.ubicacion.columna)}
              {' '}(Piso {muestra.ubicacion.numeroPiso}, {muestra.ubicacion.codigoRefrigerador})
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-xs text-orange-600 dark:text-orange-400 bg-orange-500/10 border border-orange-500/20 rounded-md px-2 py-1.5">
            <MapPinOff className="h-3.5 w-3.5 shrink-0" />
            <span>Sin posición asignada — edita para asignar una caja</span>
          </div>
        )}

        {/* Placeholder observaciones para igualar altura */}
        <div className="text-sm invisible select-none" aria-hidden>
          <span className="font-medium">Observaciones:</span>
          <p className="text-xs mt-1">—</p>
        </div>
      </CardContent>

      <MuestraFooter muestra={muestra} trasladoInfo={trasladoInfo} actions={actions} />
    </Card>
  )

  if (!cabeceraDeLote) return tarjeta

  // Mismo botón y misma posición que en la padre: quien encabeza el lote es
  // quien lleva el desplegable, sea la padre o esta.
  return (
    <div className="relative h-full">
      {tarjeta}
      {cabeceraDeLote.restantes > 0 && (
        <button
          onClick={cabeceraDeLote.onToggle}
          title={cabeceraDeLote.isExpanded
            ? 'Colapsar el resto del lote'
            : `Ver el resto del lote (${cabeceraDeLote.restantes}), incluido el tubo de origen`}
          className="
            absolute right-0 top-1/2
            translate-x-1/2 -translate-y-1/2
            z-10
            h-7 w-7 rounded-full
            flex items-center justify-center
            bg-background border border-border shadow-sm
            hover:bg-muted transition-colors
          "
        >
          {cabeceraDeLote.isExpanded
            ? <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
            : <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          }
        </button>
      )}
    </div>
  )
}

// ── Helpers para la vista de detalle ─────────────────────────────────────────

function tubeStatusBadge(m: MuestraDetalleDTO, trasladoInfo: TrasladoInfo | undefined, myInstId?: number) {
  const noEnMiPosesion = m.idInstitucionActual != null && myInstId != null && m.idInstitucionActual !== myInstId
  const esMia = m.idInstitucion != null && m.idInstitucion === myInstId
  if (m.estadoMuestra === 'BAJA') return { label: 'Baja', cls: 'bg-destructive/10 text-destructive border-destructive/30' }
  if (m.estadoMuestra === 'ENTREGADA') return { label: 'Entregada', cls: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/30' }
  if (m.estadoMuestra === 'CONSUMIDA') return { label: 'Consumida', cls: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/30' }
  if (trasladoInfo?.estado === 'ENVIADA') return { label: 'Tránsito', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' }
  if (trasladoInfo?.estado === 'EN_DEVOLUCION') return { label: 'Devolución', cls: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30' }
  if (noEnMiPosesion && esMia) return { label: 'Fuera', cls: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/30' }
  if (noEnMiPosesion && !esMia) return { label: 'Devuelta', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30' }
  if (m.ubicacion) return { label: 'Almacenada', cls: 'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/30' }
  if (esVolumenCero(m)) return { label: 'Consumida', cls: 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border-slate-500/30' }
  return { label: 'Sin ubicación', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' }
}

function StatChip({ icon: Icon, label, value, accent }: {
  icon: React.ElementType; label: string; value: number; accent?: 'green' | 'amber'
}) {
  const colors = accent === 'green'
    ? 'text-green-700 dark:text-green-400 bg-green-500/10 border-green-500/30'
    : accent === 'amber'
      ? 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/30'
      : 'text-foreground/80 bg-muted/50 border-border'
  return (
    <div className={cn('flex items-center gap-2 rounded-lg border px-3 py-2', colors)}>
      <Icon className="h-4 w-4 shrink-0" />
      <p className="text-lg font-bold leading-tight">{value}</p>
      <p className="text-xs font-medium opacity-80">{label}</p>
    </div>
  )
}

// ── Componente principal ──────────────────────────────────────────────────────

export function MuestrasTab() {
  const userUuid = useAuthStore((s) => s.user?.uuid) ?? ''
  const myInstitucionId = useAuthStore((s) => s.user?.institucion?.id)
  const puedeTraslado = useAuthStore((s) => s.hasPermiso('TRASLADOS_CREAR'))
  const puedeEntregar = useAuthStore((s) => s.hasPermiso('ENTREGAS_CREAR'))
  const puedeCancelarTraslado = useAuthStore((s) => s.hasPermiso('TRASLADOS_CANCELAR'))
  const puedeEliminarDocs = useAuthStore((s) => s.hasPermiso('DOCUMENTOS_ELIMINAR'))
  const puedeDarBaja = useAuthStore((s) => s.hasPermiso('MUESTRAS_DAR_BAJA'))
  const canUploadMuestra = useAuthStore((s) => s.hasPermiso('DOCUMENTOS_SUBIR'))
  const puedeImprimir = useAuthStore((s) => s.hasPermiso('MUESTRAS_IMPRIMIR'))
  const puedeEscanear = useAuthStore((s) => s.hasPermiso('MUESTRAS_ESCANEAR'))
  const puedeEditarMuestra = useAuthStore((s) => s.hasPermiso('MUESTRAS_EDITAR'))

  const [searchTerm, setSearchTerm] = useState('')
  const [, setExpandedIds] = useState<Set<number>>(new Set())
  const [isMuestraModalOpen, setIsMuestraModalOpen] = useState(false)
  const [editingMuestra, setEditingMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [docMuestraId, setDocMuestraId] = useState<number | null>(null)
  const [ubicacion3DMuestra, setUbicacion3DMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [trasladandoMuestras, setTrasladandoMuestras] = useState<MuestraDetalleDTO[]>([])
  const [pendingTraslado, setPendingTraslado] = useState<MuestraDetalleDTO[] | null>(null)
  // Pestaña inicial del modal unificado (transferencia a institución o préstamo a persona).
  const [transferModo, setTransferModo] = useState<'TRANSFERENCIA' | 'PRESTAMO'>('TRANSFERENCIA')
  const [historialMuestra, setHistorialMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [resultadosMuestra, setResultadosMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [generarAlicuotasMuestra, setGenerarAlicuotasMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [ubicarLoteMuestra, setUbicarLoteMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [alicuotarConProtocoloMuestra, setAlicuotarConProtocoloMuestra] = useState<MuestraDetalleDTO | null>(null)
  const [filtros, setFiltros] = useState<FiltrosMuestra>(FILTROS_VACIOS)
  const [hideDevueltasHuerfanas, setHideDevueltasHuerfanas] = useState(true)
  const [incluirHistorico, setIncluirHistorico] = useState(false)
  /** Por qué extremo del listado se entra: lo más reciente o lo más antiguo. */
  const [ancla, setAncla] = useState<AnclaListado>('INICIO')
  /** Salto pedido que aún espera a que llegue el tramo correspondiente. */
  const [saltoPendiente, setSaltoPendiente] = useState<'inicio' | 'final' | null>(null)

  // ── Búsqueda por etiqueta leída ────────────────────────────────────────────
  const [escanerAbierto, setEscanerAbierto] = useState(false)
  const [errorEscaneo, setErrorEscaneo] = useState<string | null>(null)
  /** Muestra localizada por el último escaneo: se resalta hasta que se toque otra cosa. */
  const [resaltadaId, setResaltadaId] = useState<number | null>(null)
  interface CardSel {
    key: string
    uuidPaciente: string
    idToma?: number | null
    idProtocolo?: number | null
    folio: string
    nombreTipo: string | null
    nombrePaciente: string
  }
  /** Procesamiento (participante×protocolo) abierto en detalle; null = lista. */
  const [cardSel, setCardSel] = useState<CardSel | null>(null)
  /** Muestra (tubo o alícuota) abierta en el drawer lateral derecho. */
  const [drawerMuestra, setDrawerMuestra] = useState<MuestraDetalleDTO | null>(null)
  /** Muestras seleccionadas para acciones masivas (imprimir / trasladar). */
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  /** Muestra cuya posición se está asignando de forma independiente. */
  const [ubicarMuestra, setUbicarMuestra] = useState<MuestraDetalleDTO | null>(null)
  /** Cola de muestras pendientes de ubicar (modo masivo). */
  const [ubicarQueue, setUbicarQueue] = useState<MuestraDetalleDTO[]>([])

  const detailRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (!cardSel) return
    const el = detailRef.current
    if (!el) return
    const hidden: HTMLElement[] = []
    let node: HTMLElement | null = el
    while (node) {
      const parent: HTMLElement | null = node.parentElement
      if (!parent) break
      for (const sibling of Array.from(parent.children)) {
        if (sibling === node || sibling === el) continue
        const s = sibling as HTMLElement
        if (s.style.display !== 'none') {
          s.dataset.hiddenByDetail = s.style.display
          s.style.display = 'none'
          hidden.push(s)
        }
      }
      if (parent.classList.contains('gap-6')) break
      node = parent
    }
    return () => {
      hidden.forEach((s) => { s.style.display = s.dataset.hiddenByDetail ?? ''; delete s.dataset.hiddenByDetail })
    }
  }, [cardSel])

  /*
   * Lo que la pantalla pide al servidor. La búsqueda entra diferida y los tipos
   * ordenados: la clave de caché se arma con este objeto, y un arreglo con los
   * mismos nombres en otro orden sería, para la caché, otra consulta.
   */
  const busquedaDiferida = useValorDiferido(searchTerm)
  const criterios = useMemo<CriteriosListadoMuestras>(() => ({
    incluirHistorico,
    ocultarDevueltasHuerfanas: hideDevueltasHuerfanas,
    busqueda: busquedaDiferida.trim(),
    fechaDesde: filtros.fechaDesde,
    fechaHasta: filtros.fechaHasta,
    tipos: [...filtros.tipos].sort((a, b) => a.localeCompare(b, 'es')),
    sexo: filtros.sexo,
    folioDesde: filtros.folioDesde,
    folioHasta: filtros.folioHasta,
    idsFase: [...filtros.idsFase].sort((a, b) => a - b),
  }), [incluirHistorico, hideDevueltasHuerfanas, busquedaDiferida, filtros])

  const criteriosResumen = useMemo<CriteriosResumen>(() => ({
    incluirHistorico,
    busqueda: busquedaDiferida.trim(),
    fechaDesde: filtros.fechaDesde,
    fechaHasta: filtros.fechaHasta,
    tipos: [...filtros.tipos].sort((a, b) => a.localeCompare(b, 'es')),
    sexo: filtros.sexo,
    folioDesde: filtros.folioDesde,
    folioHasta: filtros.folioHasta,
    idsFase: [...filtros.idsFase].sort((a, b) => a - b),
  }), [incluirHistorico, busquedaDiferida, filtros])

  const resumenQuery = useResumenProcedimientos(criteriosResumen)
  const resumenCards = resumenQuery.data ?? []

  // Cuando la búsqueda parece una etiqueta y el resumen devuelve exactamente
  // un resultado, entrar automáticamente al detalle de esa toma.
  const autoEntradaHecha = useRef<string | null>(null)
  useEffect(() => {
    const term = busquedaDiferida.trim()
    if (!term || !term.includes('/') || resumenCards.length !== 1 || cardSel) {
      if (!term) autoEntradaHecha.current = null
      return
    }
    if (autoEntradaHecha.current === term) return
    autoEntradaHecha.current = term

    const rc = resumenCards[0]
    const groupKey = rc.idToma != null
      ? `t${rc.idToma}`
      : (rc.idProtocolo != null ? `p${rc.idProtocolo}` : 'legacy')
    setCardSel({
      key: `${rc.uuidPaciente}/${groupKey}`,
      uuidPaciente: rc.uuidPaciente,
      idToma: rc.idToma,
      idProtocolo: rc.idProtocolo,
      folio: rc.folioPaciente,
      nombreTipo: rc.nombreTipo ?? null,
      nombrePaciente: rc.nombrePaciente,
    })
    // Marcar para resaltar la muestra cuando cargue el detalle.
    etiquetaPendienteDeResaltar.current = term
  }, [busquedaDiferida, resumenCards, cardSel])

  // Una vez que el detalle carga, buscar la muestra cuya etiqueta coincide,
  // resaltarla y abrir su drawer de detalles.
  const etiquetaPendienteDeResaltar = useRef<string | null>(null)

  const criteriosDetalle = useMemo<CriteriosDetalleProcedimiento | null>(() => {
    if (!cardSel) return null
    return {
      ...criterios,
      uuidPaciente: cardSel.uuidPaciente,
      ...(cardSel.idToma != null
        ? { idToma: cardSel.idToma }
        : { idProtocolo: cardSel.idProtocolo ?? undefined }),
    }
  }, [cardSel, criterios])

  const detalleQuery = useDetalleProcedimiento(criteriosDetalle, 100)
  const isLoading = cardSel ? detalleQuery.isLoading : resumenQuery.isLoading

  const muestras = useMemo(
    () => (detalleQuery.data?.pages ?? []).flatMap((p) => [...p.muestras, ...p.alicuotas]),
    [detalleQuery.data],
  )

  // Cuando el detalle carga tras auto-entrada por etiqueta, localizar la
  // muestra buscada, resaltarla y programar la apertura del drawer.
  useEffect(() => {
    const label = etiquetaPendienteDeResaltar.current
    if (!label || !muestras.length) return
    const normalizado = label.toLowerCase()
    const encontrada = muestras.find((m) => m.etiqueta.toLowerCase() === normalizado)
    if (!encontrada) return
    etiquetaPendienteDeResaltar.current = null
    setResaltadaId(encontrada.id)
    pendienteDeLocalizar.current = { id: encontrada.id, abrirEdicion: false, abrirDrawer: true }
  }, [muestras])

  const totalMuestras = resumenCards.length
  const huerfanasDevueltasCount = 0
  const { data: traslados = [] } = useGetAllTraslados()
  const { data: tiposActivos = [] } = useGetTiposMuestraActivos()
  const alicuotarTuboMutation = useAlicuotarTubo()
  const deleteMuestraMutation = useDeleteMuestra()
  const darBajaMutation = useDarDeBajaMuestra()
  const cancelarPrestamoMutation = useCancelarPrestamo()
  const { data: impresoras = [] } = useListarImpresoras({ enabled: puedeImprimir })
  const { data: configuracionesEtiqueta = [] } = useGetConfiguracionesActivas({ enabled: puedeImprimir })
  const imprimirEtiquetaMut = useImprimirEtiqueta()
  const imprimirAlicuotasMut = useImprimirAlicuotas()
  const imprimirLoteMut = useImprimirLoteCompleto()

  const [browserPrintData, setBrowserPrintData] = useState<PrintableLabelBatchDTO | null>(null)
  // Lote a acomodar sobre los carriles del rollo antes de mandarlo a la Zebra.
  const [acomodoRollo, setAcomodoRollo] = useState<PrintableLabelBatchDTO | null>(null)
  const [enviandoAcomodo, setEnviandoAcomodo] = useState(false)

  const [selectedPrinter, setSelectedPrinter] = useState<string>(() =>
    localStorage.getItem('zebra-printer-name') ?? ''
  )
  const handleSelectPrinter = (val: string) => {
    setSelectedPrinter(val)
    localStorage.setItem('zebra-printer-name', val)
  }

  const configPredeterminada = configuracionesEtiqueta.find((c) => c.predeterminada)
  const [selectedConfigId, setSelectedConfigId] = useState<number | undefined>(undefined)
  const resolvedConfigId = selectedConfigId ?? configPredeterminada?.id


  const trasladosActivos = useMemo(() => {
    // Solo ENVIADA y EN_DEVOLUCION representan tránsito real: RECIBIDA significa
    // que el destino ya tiene la muestra físicamente y puede operar sobre ella
    // (incluyendo prestarla a un tercer eslabón de la cadena de custodia).
    // Preferimos el traslado más reciente si hay varios activos para la misma muestra.
    const ESTADOS_ACTIVOS: EstadoActivo[] = ['ENVIADA', 'EN_DEVOLUCION']
    const map = new Map<number, TrasladoInfo>()
    const ordenados = [...traslados].sort(
      (a, b) => new Date(b.fechaTraslado).getTime() - new Date(a.fechaTraslado).getTime()
    )
    ordenados.forEach((t) => {
      if ((ESTADOS_ACTIVOS as string[]).includes(t.estado) && !map.has(t.muestra.id)) {
        map.set(t.muestra.id, {
          idTraslado: t.id,
          institucionNombre: t.institucionDestino.nombre,
          estado: t.estado as EstadoActivo,
          institucionOrigenId: t.institucionOrigen.id,
          institucionDestinoId: t.institucionDestino.id,
        })
      }
    })
    return map
  }, [traslados])

  // Separar padres de alícuotas — alícuotas cuyo padre no está visible se tratan como cards independientes
  const { padres, alicuotasByPadre } = useMemo(() => {
    const all = muestras ?? []
    const padresArr: MuestraDetalleDTO[] = []
    const byPadre = new Map<number, MuestraDetalleDTO[]>()
    const padreIds = new Set(all.filter((m) => m.idMuestraPadre == null).map((m) => m.id))

    all.forEach((m) => {
      if (m.idMuestraPadre == null) {
        padresArr.push(m)
      } else if (padreIds.has(m.idMuestraPadre)) {
        const hijos = byPadre.get(m.idMuestraPadre) ?? []
        hijos.push(m)
        byPadre.set(m.idMuestraPadre, hijos)
      } else {
        padresArr.push(m)
      }
    })

    /*
     * Fusión por Lote. Un lote del nuevo flujo puede salir de varios tubos
     * (p. ej. 2 tubos × 6 → 1…12): cada tubo es una muestra padre distinta, pero
     * las alícuotas pertenecen al mismo Lote. Para que el listado no las muestre
     * desglosadas 6+6, el primer padre del lote —en el orden del listado— encabeza
     * y las alícuotas de sus hermanos se pliegan bajo él, numeradas por
     * `numeroEnLote`. Las alícuotas sin lote (flujo anterior / carga masiva legada)
     * siguen colgando de su propio padre, así que nada cambia para ellas.
     */
    const headByLote = new Map<number, number>()
    const padresFusionados: MuestraDetalleDTO[] = []
    padresArr.forEach((p) => {
      const hijos = byPadre.get(p.id) ?? []
      const idLote = hijos.find((a) => a.idLote != null)?.idLote ?? null
      if (idLote == null) { padresFusionados.push(p); return }
      const headId = headByLote.get(idLote)
      if (headId == null) {
        headByLote.set(idLote, p.id)
        padresFusionados.push(p)
      } else {
        const headHijos = byPadre.get(headId) ?? []
        byPadre.set(headId, headHijos.concat(hijos))
        byPadre.delete(p.id)
      }
    })

    byPadre.forEach((hijos) =>
      hijos.sort((a, b) => {
        // Dentro de un lote manda numeroEnLote (1…N continuo entre tubos);
        // sin lote, el hueco dentro del tubo.
        if (a.numeroEnLote != null && b.numeroEnLote != null) return a.numeroEnLote - b.numeroEnLote
        return (a.numeroAlicuota ?? 0) - (b.numeroAlicuota ?? 0)
      })
    )

    return { padres: padresFusionados, alicuotasByPadre: byPadre }
  }, [muestras])

  /*
   * Cards de procesamiento: una por (participante × protocolo). Cada card lleva
   * sus TUBOS PRIMARIOS (las padres, T1…TN) y sus ALÍCUOTAS AGRUPADAS POR LOTE
   * (L1, L2…, numeradas 1…N). Las muestras heredadas sin protocolo (carga masiva
   * previa) caen en una card «sin protocolo» por participante, agrupando las
   * alícuotas por su padre como antes.
   */
  interface CardProcesamiento {
    key: string
    uuid: string
    folio: string
    nombreTipo: string | null
    idToma: number | null
    idProtocolo: number | null
    padres: MuestraDetalleDTO[]
    lotes: Map<number, MuestraDetalleDTO[]>
    huerfanas: MuestraDetalleDTO[]
  }
  const cards = useMemo<CardProcesamiento[]>(() => {
    const all = muestras ?? []
    const map = new Map<string, CardProcesamiento>()
    for (const m of all) {
      const uuid = m.paciente?.uuid ?? 'sin'
      const groupKey = m.idToma != null ? `t${m.idToma}` : (m.idProtocolo != null ? `p${m.idProtocolo}` : 'legacy')
      const key = `${uuid}/${groupKey}`
      let card = map.get(key)
      if (!card) {
        card = {
          key, uuid, folio: m.paciente?.folio ?? '—',
          nombreTipo: m.nombreProtocolo ?? null, idToma: m.idToma ?? null, idProtocolo: m.idProtocolo ?? null,
          padres: [], lotes: new Map(), huerfanas: [],
        }
        map.set(key, card)
      }
      if (m.idMuestraPadre == null) {
        card.padres.push(m)
      } else if (m.idLote != null) {
        const l = card.lotes.get(m.idLote) ?? []
        l.push(m)
        card.lotes.set(m.idLote, l)
      } else {
        card.huerfanas.push(m)
      }
    }
    for (const card of map.values()) {
      card.padres.sort((a, b) => (a.ordenTubo ?? 999) - (b.ordenTubo ?? 999))
      card.lotes.forEach((alis) =>
        alis.sort((a, b) => (a.numeroEnLote ?? 999) - (b.numeroEnLote ?? 999)))
    }
    return [...map.values()]
  }, [muestras])

  /**
   * Receta del lote que ya existe para la muestra que se va a alicuotar.
   *
   * Se lee de las propias alícuotas y no de la muestra padre: la padre lleva el
   * tipo y tubo con los que SE REGISTRÓ, pero el lote puede haberlo creado otra
   * institución con su propia receta. Las alícuotas son el lote.
   *
   * Si no hay alícuotas, no hay lote que completar y el modal pide la receta.
   */
  const loteDeLaMuestraAGenerar = useMemo(() => {
    if (!generarAlicuotasMuestra) return null
    const hijas = alicuotasByPadre.get(generarAlicuotasMuestra.id) ?? []
    const referencia = hijas.find((a) => a.tipoMuestra && a.tuboMuestra)
    if (!referencia?.tipoMuestra || !referencia?.tuboMuestra) return null
    return { tipo: referencia.tipoMuestra, tubo: referencia.tuboMuestra }
  }, [generarAlicuotasMuestra, alicuotasByPadre])

  /*
   * Qué tarjetas se despliegan solas por efecto de la búsqueda.
   *
   * El filtrado ya lo hizo el servidor: estas padres están en la lista porque
   * coinciden ellas o alguna de sus alícuotas. Lo que no viene del servidor es
   * CUÁL de las dos cosas pasó, y sin saberlo una padre que solo coincide por
   * una alícuota se mostraría plegada, dejando al usuario mirando una tarjeta
   * que no dice nada de lo que buscó. Eso sí se puede averiguar aquí, porque
   * las alícuotas del tramo cargado vienen con él.
   */
  const expandidasPorBusqueda = useMemo(() => {
    const term = busquedaDiferida.trim().toLowerCase()
    const porBusqueda = new Set<number>()
    if (!term) return porBusqueda

    padres.forEach((m) => {
      if (coincide(m, term)) return
      if ((alicuotasByPadre.get(m.id) ?? []).some((a) => coincide(a, term))) {
        porBusqueda.add(m.id)
      }
    })
    return porBusqueda
  }, [padres, alicuotasByPadre, busquedaDiferida])

  /*
   * Las padres que solo coinciden por una alicuota se despliegan solas.
   *
   * Se siembra en el estado en lugar de calcularlo en el render: si `isExpanded`
   * fuera derivado, el boton de plegar dejaria de responder en esas tarjetas
   * —al quitarla de expandedIds seguiria expandida por la busqueda—. Sembrandolo,
   * el toggle vuelve a mandar y el usuario puede cerrarla si quiere.
   */
  useEffect(() => {
    if (expandidasPorBusqueda.size === 0) return
    setExpandedIds((prev) => {
      const faltantes = [...expandidasPorBusqueda].filter((id) => !prev.has(id))
      if (faltantes.length === 0) return prev   // sin cambios: React no re-renderiza
      const next = new Set(prev)
      faltantes.forEach((id) => next.add(id))
      return next
    })
  }, [expandidasPorBusqueda])

  /** Si la pantalla está pidiendo algo concreto o mirando el listado completo. */
  const hayCriterios = busquedaDiferida.trim().length > 0 || contarFiltrosActivos(filtros) > 0

  // ── Recorrido del listado ──────────────────────────────────────────────────

  const listaRef = useRef<HTMLDivElement | null>(null)
  const centinelaArriba = useRef<HTMLDivElement | null>(null)
  const centinelaAbajo = useRef<HTMLDivElement | null>(null)
  /** Alto del contenedor justo antes de anteponer un tramo. */
  const altoPrevio = useRef<number | null>(null)

  const contenedor = useCallback(() => contenedorDesplazable(listaRef.current), [])

  const {
    hasNextPage = false, hasPreviousPage = false,
    isFetchingNextPage = false, isFetchingPreviousPage = false,
    fetchNextPage = () => {}, fetchPreviousPage = () => {},
  } = cardSel ? detalleQuery : ({} as any)

  const cargarSiguientes = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const cargarAnteriores = useCallback(() => {
    if (!hasPreviousPage || isFetchingPreviousPage) return
    /*
     * Anteponer tarjetas empuja hacia abajo lo que se está leyendo. Se anota el
     * alto de ahora para devolver la vista a su sitio en cuanto el contenedor
     * crezca; sin esto, acercarse al borde superior da un tirón y se pierde de
     * vista la tarjeta que se estaba mirando.
     */
    altoPrevio.current = contenedor()?.scrollHeight ?? null
    fetchPreviousPage()
  }, [hasPreviousPage, isFetchingPreviousPage, fetchPreviousPage, contenedor])

  useLayoutEffect(() => {
    const previo = altoPrevio.current
    if (previo == null) return
    altoPrevio.current = null
    const caja = contenedor()
    if (!caja) return
    const crecimiento = caja.scrollHeight - previo
    if (crecimiento > 0) caja.scrollTop += crecimiento
  }, [detalleQuery.data, contenedor])

  useEffect(() => {
    const arriba = centinelaArriba.current
    const abajo = centinelaAbajo.current
    if (!abajo) return

    const caja = contenedor()
    const observador = new IntersectionObserver(
      (entradas) => entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return
        if (entrada.target === abajo) cargarSiguientes()
        else cargarAnteriores()
      }),
      {
        // El elemento que desplaza de verdad. Con `null` se mediría contra la
        // ventana, que en esta aplicación no se mueve: el contenido vive dentro
        // de un contenedor con desbordamiento propio.
        root: caja === document.scrollingElement ? null : caja,
        // Se pide el siguiente tramo antes de llegar al borde, para que la
        // lista no se quede en blanco al final del desplazamiento.
        rootMargin: '400px',
      },
    )

    observador.observe(abajo)
    /*
     * El centinela de arriba solo se vigila cuando la vista ya se asentó: recién
     * saltado al final está en pantalla, y observarlo traería de vuelta,
     * tramo a tramo, justo lo que se acaba de dejar atrás.
     */
    if (arriba && saltoPendiente === null) observador.observe(arriba)

    return () => observador.disconnect()
  }, [cargarSiguientes, cargarAnteriores, contenedor, saltoPendiente, padres.length])

  const irAlInicio = useCallback(() => {
    if (ancla === 'INICIO') {
      contenedor()?.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setAncla('INICIO')
    setSaltoPendiente('inicio')
  }, [ancla, contenedor])

  const irAlFinal = useCallback(() => {
    if (ancla === 'FINAL') {
      const caja = contenedor()
      caja?.scrollTo({ top: caja.scrollHeight, behavior: 'smooth' })
      return
    }
    /*
     * El final no se alcanza recorriendo la lista: el servidor lo resuelve en
     * una sola consulta pidiendo el tramo por el otro extremo. Por eso saltar a
     * lo más antiguo cuesta lo mismo con cien muestras que con cien mil.
     */
    setAncla('FINAL')
    setSaltoPendiente('final')
  }, [ancla, contenedor])

  // El salto espera a que llegue el tramo del otro extremo: desplazarse antes
  // movería la lista anterior, que sigue en pantalla mientras la nueva carga.
  useEffect(() => {
    if (!saltoPendiente || detalleQuery.isFetching || detalleQuery.isPlaceholderData) return
    const caja = contenedor()
    if (!caja) return
    caja.scrollTo({
      top: saltoPendiente === 'inicio' ? 0 : caja.scrollHeight,
      behavior: 'smooth',
    })
    setSaltoPendiente(null)
  }, [saltoPendiente, detalleQuery.isFetching, detalleQuery.isPlaceholderData, contenedor])

  // Cambiar de criterios es empezar otra lista: se vuelve al ancla de entrada y
  // al principio, porque el tramo donde estaba el usuario ya no significa nada.
  useEffect(() => {
    setAncla('INICIO')
    contenedor()?.scrollTo({ top: 0 })
  }, [criterios, contenedor])

  const handleEdit = (m: MuestraDetalleDTO) => { setEditingMuestra(m); setIsMuestraModalOpen(true) }

  // ── Escaneo: de la etiqueta al formulario de edición ───────────────────────

  const buscarPorEtiqueta = useBuscarMuestraPorEtiqueta()

  /**
   * La muestra recién localizada, en espera de que la fila exista en el DOM.
   *
   * Hace falta un paso intermedio porque entre resolver la etiqueta y poder
   * hacer scroll pasan varios renders: puede que haya que encender el histórico
   * —lo que vuelve a pedir la lista al servidor—, limpiar el filtro de texto y
   * desplegar la muestra padre. Intentar el scroll en el mismo tick no encuentra
   * nada. Este efecto reintenta cuando la lista cambia.
   */
  const pendienteDeLocalizar = useRef<{ id: number; abrirEdicion: boolean; abrirDrawer: boolean } | null>(null)

  const resolverEtiqueta = useCallback((codigo: string): void => {
    void (async () => {
    setErrorEscaneo(null)
    try {
      const res = await buscarPorEtiqueta.mutateAsync(codigo)
      const m = res.muestra

      if (res.requiereHistorico) setIncluirHistorico(true)
      setHideDevueltasHuerfanas(false)
      setSearchTerm('')

      // Navegar al card de la toma/protocolo: usa los campos de navegación del
      // DTO y cae a los de la propia muestra si el backend aún no los devuelve.
      const idToma = res.idToma ?? m.idToma ?? null
      const idProto = res.idProtocolo ?? m.idProtocolo ?? null
      const uuid = res.uuidPaciente ?? m.paciente?.uuid
      const folio = res.folioPaciente ?? m.paciente?.folio ?? ''
      const nombre = res.nombrePaciente ?? m.paciente?.nombreCompleto ?? ''
      const tipo = res.nombreTipo ?? m.nombreProtocolo ?? null

      if (uuid) {
        const groupKey = idToma != null
          ? `t${idToma}`
          : (idProto != null ? `p${idProto}` : 'legacy')
        setCardSel({
          key: `${uuid}/${groupKey}`,
          uuidPaciente: uuid,
          idToma,
          idProtocolo: idProto,
          folio,
          nombreTipo: tipo,
          nombrePaciente: nombre,
        })
      }

      setResaltadaId(m.id)
      pendienteDeLocalizar.current = { id: m.id, abrirEdicion: false, abrirDrawer: true }
      setEscanerAbierto(false)
      toast.success(`Muestra ${m.etiqueta} localizada`)
    } catch (e: any) {
      const msg = e?.response?.data?.message
        ?? 'No se pudo resolver la etiqueta leída.'
      setErrorEscaneo(msg)
      if (!escanerAbierto) toast.error(msg)
    }
    })()
  }, [buscarPorEtiqueta, puedeEditarMuestra, escanerAbierto])

  // Lector conectado: funciona con el listado a la vista, sin abrir nada.
  useLectorCodigos({
    activo: puedeEscanear && !escanerAbierto && !isMuestraModalOpen,
    onLectura: resolverEtiqueta,
  })

  const temporizadorEdicion = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sin array de dependencias a propósito: se reintenta en cada render hasta que
  // la fila aparece. El temporizador NO se limpia aquí — este efecto vuelve a
  // correr constantemente y su limpieza cancelaría el diálogo antes de abrirlo.
  useEffect(() => {
    const pendiente = pendienteDeLocalizar.current
    if (!pendiente) return

    const nodo = document.querySelector<HTMLElement>(`[data-muestra-id="${pendiente.id}"]`)
    if (!nodo) return   // aún no está pintada; el próximo render lo reintenta

    pendienteDeLocalizar.current = null
    nodo.scrollIntoView({ behavior: 'smooth', block: 'center' })

    if (!pendiente.abrirEdicion && !pendiente.abrirDrawer) return
    temporizadorEdicion.current = setTimeout(() => {
      const encontrada = muestras?.find((m) => m.id === pendiente.id)
      if (!encontrada) return
      if (pendiente.abrirDrawer) setDrawerMuestra(encontrada)
      else handleEdit(encontrada)
    }, 550)
  })

  // Cancelar solo al desmontar: si el usuario sale de la tab a medio camino, no
  // debe abrirse un diálogo sobre otra pantalla.
  useEffect(() => () => {
    if (temporizadorEdicion.current) clearTimeout(temporizadorEdicion.current)
  }, [])
  const handleDelete = (id: number) => { deleteMuestraMutation.mutate(id) }
  const handleDarBaja = (id: number, motivo: string) => {
    if (!motivo || motivo.trim().length === 0) return
    darBajaMutation.mutate({ id, motivo: motivo.trim() })
  }
  const handleModalClose = () => { setIsMuestraModalOpen(false); setEditingMuestra(null) }

  const asignarPosicion = useAsignarPosicionMuestra()
  const handleUbicarIndependiente = async (idPosicionCaja: number) => {
    if (!ubicarMuestra) return
    try {
      await asignarPosicion.mutateAsync({ id: ubicarMuestra.id, data: { idPosicionCaja } })
      toast.success(`Posición asignada a ${ubicarMuestra.etiqueta}`)
      if (ubicarQueue.length > 0) {
        const remaining = ubicarQueue.filter((m) => m.id !== ubicarMuestra.id)
        setUbicarQueue(remaining)
        if (remaining.length > 0) {
          setUbicarMuestra(remaining[0])
          return
        }
        toast.success('Todas las muestras de la selección han sido ubicadas')
      }
      setUbicarMuestra(null)
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? err?.message ?? 'Error al asignar posición')
    }
  }

  const handleUbicarSeleccion = () => {
    if (selectedIds.size === 0) return
    const allMuestras = [...padres, ...padres.flatMap((p) => alicuotasByPadre.get(p.id) ?? [])]
    const elegibles = allMuestras.filter((m) =>
      selectedIds.has(m.id) && !m.ubicacion && !esVolumenCero(m)
      && m.estadoMuestra !== 'BAJA' && m.estadoMuestra !== 'PRESTADA'
      && !trasladosActivos.has(m.id)
    )
    if (elegibles.length === 0) {
      toast.info('No hay muestras elegibles para ubicar en la selección')
      return
    }
    setUbicarQueue(elegibles)
    setUbicarMuestra(elegibles[0])
  }

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  const handlePrintSeleccion = async () => {
    if (selectedIds.size === 0) return
    if (!resolvedConfigId) { toast.error('No hay configuración de etiqueta.'); return }
    try {
      const batches = await Promise.all(
        [...selectedIds].map((id) => getLabelDataEtiqueta(id, resolvedConfigId))
      )
      const merged: PrintableLabelBatchDTO = {
        configuracion: batches[0].configuracion,
        etiquetas: batches.flatMap((b) => b.etiquetas),
      }
      if (isBrowserPrint) {
        setBrowserPrintData(merged)
      } else {
        const imp = selectedPrinter || impresoras[0]
        if (!imp) { toast.error('No hay impresoras disponibles.'); return }
        if (merged.etiquetas.some((e) => e.id != null)) {
          setAcomodoRollo(merged)
        } else {
          setBrowserPrintData(merged)
        }
      }
      toast.success(`${merged.etiquetas.length} etiqueta(s) preparadas`)
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? err?.message ?? 'Error al preparar etiquetas')
    }
  }

  const handleTrasladarSeleccion = () => {
    if (selectedIds.size === 0) return
    const allMuestras = [...padres, ...padres.flatMap((p) => alicuotasByPadre.get(p.id) ?? [])]
    const seleccionadas = allMuestras.filter((m) =>
      selectedIds.has(m.id) && !esVolumenCero(m)
      && m.estadoMuestra !== 'BAJA' && m.estadoMuestra !== 'PRESTADA'
      && !trasladosActivos.has(m.id)
    )
    if (seleccionadas.length === 0) {
      toast.info('No hay muestras elegibles para trasladar en la selección')
      return
    }
    setPendingTraslado(seleccionadas)
  }

  const handleTrasladoClick = (m: MuestraDetalleDTO) => setPendingTraslado([m])
  const handleEntregarClick = (m: MuestraDetalleDTO) => { setTransferModo('PRESTAMO'); setTrasladandoMuestras([m]) }
  const handleConfirmTraslado = () => {
    if (pendingTraslado) { setTransferModo('TRANSFERENCIA'); setTrasladandoMuestras(pendingTraslado); setPendingTraslado(null) }
  }

  const handleCancelarEnvio = async (idTraslado: number, motivo: string) => {
    await cancelarPrestamoMutation.mutateAsync({
      idTraslado,
      data: { uuidUsuario: userUuid, motivo: motivo ?? 'Cancelación desde el panel de muestras' },
    })
  }

  const isBrowserPrint = selectedPrinter === '__browser__'

  const handlePrintEtiqueta = async (id: number) => {
    if (!resolvedConfigId) { toast.error('No hay configuración de etiqueta. Cree una en Configuración > Etiquetas.'); return }
    if (isBrowserPrint) {
      try {
        const data = await getLabelDataEtiqueta(id, resolvedConfigId)
        setBrowserPrintData(data)
      } catch (err: any) {
        toast.error(err?.response?.data?.message ?? err?.message ?? 'Error al obtener datos de etiqueta')
      }
      return
    }
    const imp = selectedPrinter || impresoras[0]
    if (!imp) { toast.error('No hay impresoras disponibles. Verifique la conexión.'); return }
    try {
      await imprimirEtiquetaMut.mutateAsync({ idMuestra: id, impresora: imp, configuracionId: resolvedConfigId })
      toast.success('Etiqueta enviada a la impresora')
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.message ?? 'Error al imprimir'
      toast.error(msg)
    }
  }

  /**
   * En rollo, antes de imprimir un lote se abre el acomodo por carriles.
   *
   * La Zebra avanza el papel por filas completas: mandar el lote directo deja en
   * blanco los carriles sobrantes de la última fila, y esos troqueles se pierden.
   * Pasar por el acomodo permite decidir en qué carril cae cada etiqueta.
   */
  const abrirAcomodoRollo = async (
    cargar: () => Promise<PrintableLabelBatchDTO>,
  ): Promise<boolean> => {
    try {
      const data = await cargar()
      if (data.etiquetas.some((e) => e.id == null)) return false
      setAcomodoRollo(data)
      return true
    } catch {
      return false
    }
  }

  const handlePrintAlicuotas = async (id: number) => {
    if (!resolvedConfigId) { toast.error('No hay configuración de etiqueta. Cree una en Configuración > Etiquetas.'); return }
    if (isBrowserPrint) {
      try {
        const data = await getLabelDataAlicuotas(id, resolvedConfigId)
        setBrowserPrintData(data)
      } catch (err: any) {
        toast.error(err?.response?.data?.message ?? err?.message ?? 'Error al obtener datos de etiquetas')
      }
      return
    }
    const imp = selectedPrinter || impresoras[0]
    if (!imp) { toast.error('No hay impresoras disponibles. Verifique la conexión.'); return }

    if (await abrirAcomodoRollo(() => getLabelDataAlicuotas(id, resolvedConfigId))) return

    // Si no se pudo preparar el acomodo, se imprime en secuencia como antes.
    try {
      const total = await imprimirAlicuotasMut.mutateAsync({ idMuestraPadre: id, impresora: imp, configuracionId: resolvedConfigId })
      toast.success(`${total} etiqueta(s) enviada(s) a la impresora`)
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.message ?? 'Error al imprimir'
      toast.error(msg)
    }
  }

  const handlePrintLoteCompleto = async (id: number) => {
    if (!resolvedConfigId) { toast.error('No hay configuración de etiqueta. Cree una en Configuración > Etiquetas.'); return }
    if (isBrowserPrint) {
      try {
        const data = await getLabelDataLoteCompleto(id, resolvedConfigId)
        setBrowserPrintData(data)
      } catch (err: any) {
        toast.error(err?.response?.data?.message ?? err?.message ?? 'Error al obtener datos de etiquetas')
      }
      return
    }
    const imp = selectedPrinter || impresoras[0]
    if (!imp) { toast.error('No hay impresoras disponibles. Verifique la conexión.'); return }

    if (await abrirAcomodoRollo(() => getLabelDataLoteCompleto(id, resolvedConfigId))) return

    try {
      const total = await imprimirLoteMut.mutateAsync({ idMuestraPadre: id, impresora: imp, configuracionId: resolvedConfigId })
      toast.success(`${total} etiqueta(s) enviada(s) a la impresora (padre + alícuotas)`)
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? err?.message ?? 'Error al imprimir lote'
      toast.error(msg)
    }
  }

  /** Manda a la Zebra el acomodo que el operador armó en la cuadrícula. */
  const enviarAcomodo = async (slots: (number | null)[], marcoDepuracion: boolean) => {
    if (!acomodoRollo) return
    const imp = selectedPrinter || impresoras[0]
    if (!imp) { toast.error('No hay impresoras disponibles. Verifique la conexión.'); return }

    setEnviandoAcomodo(true)
    try {
      const ids = slots.map((s) => (s === null ? null : acomodoRollo.etiquetas[s].id ?? null))
      const total = await imprimirAcomodado(imp, ids, resolvedConfigId, marcoDepuracion)
      toast.success(`${total} etiqueta(s) enviada(s) a la impresora`)
      setAcomodoRollo(null)
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? err?.message ?? 'Error al imprimir')
    } finally {
      setEnviandoAcomodo(false)
    }
  }

  const actions: SharedActions = {
    puedeTraslado,
    puedeEntregar,
    puedeCancelarTraslado,
    puedeEliminarDocs,
    puedeDarBaja,
    userUuid,
    canUpload: canUploadMuestra,
    myInstitucionId,
    onEdit: handleEdit,
    onTrasladoClick: handleTrasladoClick,
    onEntregarClick: handleEntregarClick,
    onCancelarEnvio: (id: number, motivo: string) => void handleCancelarEnvio(id, motivo),
    onHistorial: setHistorialMuestra,
    onDocumentos: setDocMuestraId,
    onResultados: setResultadosMuestra,
    onGenerarAlicuotas: setGenerarAlicuotasMuestra,
    onAlicuotarTubo: (m) => alicuotarTuboMutation.mutate({ idPadre: m.id }),
    onAlicuotarConProtocolo: setAlicuotarConProtocoloMuestra,
    onUbicarLote: setUbicarLoteMuestra,
    onDelete: handleDelete,
    onDarBaja: handleDarBaja,
    onPrintEtiqueta: (id: number) => void handlePrintEtiqueta(id),
    onPrintAlicuotas: (id: number) => void handlePrintAlicuotas(id),
    onPrintLoteCompleto: (id: number) => void handlePrintLoteCompleto(id),
    onVerUbicacion3D: setUbicacion3DMuestra,
    onUbicar: setUbicarMuestra,
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    )
  }

  return (
    <div ref={detailRef} className="space-y-4">
      {!cardSel && (<>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold">Muestras biológicas</h2>
          <p className="text-muted-foreground text-sm">Gestiona el registro, ubicación y traslados de muestras</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[12rem] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por etiqueta, participante, tipo..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setResaltadaId(null) }}
            className="pl-10"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => { setSearchTerm(''); setResaltadaId(null) }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-muted"
              title="Limpiar búsqueda"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {puedeEscanear && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => { setErrorEscaneo(null); setEscanerAbierto(true) }}
            className="text-xs"
            title="Leer la etiqueta con la cámara."
          >
            <ScanLine className="h-3.5 w-3.5 mr-1" />
            Escanear
          </Button>
        )}
        {huerfanasDevueltasCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => setHideDevueltasHuerfanas((prev) => !prev)}
            className={`text-xs ${hideDevueltasHuerfanas ? 'text-muted-foreground' : 'text-blue-600 dark:text-blue-400 border-blue-500/30'}`}
            title={hideDevueltasHuerfanas
              ? `Mostrar ${huerfanasDevueltasCount} alícuota(s) huérfana(s) devuelta(s)`
              : 'Ocultar alícuotas huérfanas devueltas'}
          >
            {hideDevueltasHuerfanas ? <Eye className="h-3.5 w-3.5 mr-1" /> : <EyeOff className="h-3.5 w-3.5 mr-1" />}
            {hideDevueltasHuerfanas ? `Mostrar devueltas (${huerfanasDevueltasCount})` : 'Ocultar devueltas'}
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={() => setIncluirHistorico((prev) => !prev)}
          className={`text-xs ${incluirHistorico ? 'text-teal-600 dark:text-teal-400 border-teal-500/30' : 'text-muted-foreground'}`}
          title={incluirHistorico
            ? 'Ocultar muestras que solo estuvieron prestadas en el pasado'
            : 'Incluir muestras que estuvieron prestadas y fueron devueltas'}
        >
          <History className="h-3.5 w-3.5 mr-1" />
          {incluirHistorico ? 'Ocultar histórico' : 'Mostrar histórico'}
        </Button>

        <FiltrosMuestrasPanel
          filtros={filtros}
          onChange={setFiltros}
          tiposMuestra={tiposActivos}
        />
      </div>
      </>)}

      {/*
        Todo el listado cuelga de este nodo: desde él se localiza el contenedor
        que realmente desplaza, que no es la ventana sino el área principal de
        la aplicación.
      */}
      <div ref={listaRef} className="space-y-4">
        {/* Centinela superior: al asomarse trae las tarjetas más recientes. */}
        <div ref={centinelaArriba} aria-hidden className="h-px" />

        {!cardSel && resumenCards.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-8">
              <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {!hayCriterios
                  ? 'No hay muestras registradas'
                  : contarFiltrosActivos(filtros) > 0
                    ? 'Ninguna muestra cumple los filtros'
                    : 'No se encontraron resultados'}
              </h3>
              <p className="text-muted-foreground text-center mb-4">
                {!hayCriterios
                  ? 'Aún no hay muestras. Ve a la pestaña «Procesar» para generar las muestras de un participante a partir de un protocolo.'
                  : contarFiltrosActivos(filtros) > 0
                    ? 'Ajuste o quite los filtros para ver más resultados.'
                    : 'Intente con otros términos de búsqueda.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          (() => {
            if (!cardSel) {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {resumenCards.map((rc) => {
                    const key = `${rc.uuidPaciente}/${rc.idToma != null ? `t${rc.idToma}` : (rc.idProtocolo != null ? `p${rc.idProtocolo}` : 'legacy')}`
                    return (
                      <button
                        key={key}
                        onClick={() => setCardSel({
                          key,
                          uuidPaciente: rc.uuidPaciente,
                          idToma: rc.idToma,
                          idProtocolo: rc.idProtocolo,
                          folio: rc.folioPaciente,
                          nombreTipo: rc.nombreTipo ?? null,
                          nombrePaciente: rc.nombrePaciente,
                        })}
                        className="text-left rounded-lg border bg-card p-4 transition-all hover:border-primary/60 hover:shadow-md group"
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 group-hover:bg-primary/20 transition-colors">
                            <TestTube className="h-4 w-4 text-primary" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <span className="font-semibold text-sm">Folio {rc.folioPaciente}</span>
                            <Badge variant="secondary" className="ml-2 text-[10px]">{rc.nombreTipo ?? 'Sin protocolo'}</Badge>
                            {rc.fase && (
                              <span
                                className="ml-2 inline-flex items-center text-[10px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-500/40 bg-indigo-500/10 rounded-full px-2 py-0.5"
                                title={`Fase: ${rc.fase.nombre}`}
                              >
                                {rc.fase.codigo}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground truncate">{rc.nombrePaciente}</p>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <TestTube className="h-3 w-3" /> {rc.tubos} tubo{rc.tubos !== 1 ? 's' : ''}
                          </div>
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <FlaskConical className="h-3 w-3" /> {rc.alicuotas} alícuota{rc.alicuotas !== 1 ? 's' : ''}
                          </div>
                          <div className="flex items-center gap-1.5 text-green-600 dark:text-green-400">
                            <Boxes className="h-3 w-3" /> {rc.almacenadas} almacenada{rc.almacenadas !== 1 ? 's' : ''}
                          </div>
                          {rc.pendientes > 0 && (
                            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                              <MapPinOff className="h-3 w-3" /> {rc.pendientes} pendiente{rc.pendientes !== 1 ? 's' : ''}
                            </div>
                          )}
                        </div>
                        <p className="mt-3 text-xs font-medium text-primary group-hover:underline">Ver desglose →</p>
                      </button>
                    )
                  })}
                </div>
              )
            }

            const cardDet = cards[0] ?? null
            if (!cardDet) {
              return detalleQuery.isLoading ? (
                <div className="flex items-center justify-center py-12 text-muted-foreground gap-2">
                  <Loader2 className="h-5 w-5 animate-spin" /> Cargando desglose…
                </div>
              ) : (
                <div className="flex flex-col items-center py-8">
                  <Button variant="ghost" size="sm" onClick={() => { setCardSel(null); setSelectedIds(new Set()) }}>
                    <ChevronLeft className="h-4 w-4 mr-1" /> Volver al listado
                  </Button>
                </div>
              )
            }
            const alicuotasTodas = [...cardDet.lotes.values()].flat().concat(cardDet.huerfanas)
            const totalAlic = alicuotasTodas.length
            const almacenadas = [...cardDet.padres, ...alicuotasTodas].filter((m) => m.ubicacion).length
            const sinUbicacion = [...cardDet.padres, ...alicuotasTodas].filter((m) =>
              !m.ubicacion && m.estadoMuestra !== 'BAJA' && m.estadoMuestra !== 'PRESTADA'
              && !esVolumenCero(m) && !trasladosActivos.has(m.id)
            ).length
            const lotesOrdenados = [...cardDet.lotes.entries()]
              .sort((a, b) => (a[1][0]?.numeroLote ?? 0) - (b[1][0]?.numeroLote ?? 0))
            const participanteNombre = cardSel.nombrePaciente

            return (
              <div className="space-y-4">
                {/* Breadcrumb */}
                <nav className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <button onClick={() => { setCardSel(null); setSelectedIds(new Set()) }} className="hover:text-foreground transition-colors">Biobanco</button>
                  <span className="text-muted-foreground/50">›</span>
                  <button onClick={() => { setCardSel(null); setSelectedIds(new Set()) }} className="hover:text-foreground transition-colors">Muestras</button>
                  <span className="text-muted-foreground/50">›</span>
                  <span className="text-foreground font-medium truncate">Folio {cardSel.folio}</span>
                </nav>

                {/* Header */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => { setCardSel(null); setSelectedIds(new Set()) }}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-xl font-bold">Folio {cardSel.folio}</h2>
                        <Badge variant="secondary" className="text-xs">{cardSel.nombreTipo ?? 'Sin protocolo'}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{participanteNombre}</p>
                    </div>
                  </div>
                </div>

                {/* Toolbar */}
                <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2.5">
                  {configuracionesEtiqueta.length > 0 && (
                    <Select
                      value={resolvedConfigId != null ? String(resolvedConfigId) : ''}
                      onValueChange={(val) => setSelectedConfigId(val ? Number(val) : undefined)}
                    >
                      <SelectTrigger size="sm" className="w-auto max-w-[180px] gap-1.5">
                        <Tag className="h-4 w-4 text-violet-600 shrink-0" />
                        <SelectValue placeholder="Etiqueta" />
                      </SelectTrigger>
                      <SelectContent>
                        {configuracionesEtiqueta.map((cfg) => (
                          <SelectItem key={cfg.id} value={String(cfg.id)}>
                            {cfg.nombre}{cfg.predeterminada ? ' *' : ''}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {puedeImprimir && (
                    <Select
                      value={selectedPrinter || (impresoras.length > 0 ? impresoras[0] : '__browser__')}
                      onValueChange={handleSelectPrinter}
                    >
                      <SelectTrigger size="sm" className="w-auto max-w-[220px] gap-1.5">
                        <Printer className="h-4 w-4 text-sky-600 shrink-0" />
                        <SelectValue placeholder="Impresora" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__browser__">Impresora estándar (navegador)</SelectItem>
                        {impresoras.map((imp) => (
                          <SelectItem key={imp} value={imp}>{imp}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  <div className="h-5 w-px bg-border mx-0.5 hidden sm:block" />
                  {selectedIds.size === 0 ? (
                    <Button variant="ghost" size="sm" onClick={() => {
                      const todas = [...cardDet.padres, ...alicuotasTodas]
                      const elegibles = todas.filter((m) =>
                        !esVolumenCero(m) && m.estadoMuestra !== 'BAJA' && m.estadoMuestra !== 'PRESTADA' && !trasladosActivos.has(m.id)
                      )
                      setSelectedIds(new Set(elegibles.map((m) => m.id)))
                    }}>
                      <CheckSquare className="h-3.5 w-3.5 mr-1.5" /> Seleccionar todo
                    </Button>
                  ) : (
                    <>
                      <span className="text-xs font-medium text-primary">{selectedIds.size} seleccionadas</span>
                      <Button variant="ghost" size="sm" onClick={() => {
                        const todas = [...cardDet.padres, ...alicuotasTodas]
                        const elegibles = todas.filter((m) =>
                          !esVolumenCero(m) && m.estadoMuestra !== 'BAJA' && m.estadoMuestra !== 'PRESTADA' && !trasladosActivos.has(m.id)
                        )
                        setSelectedIds(new Set(elegibles.map((m) => m.id)))
                      }}>
                        <CheckSquare className="h-3.5 w-3.5 mr-1.5" /> Todas
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>
                        <Square className="h-3.5 w-3.5 mr-1.5" /> Ninguna
                      </Button>
                      {puedeImprimir && (
                        <Button variant="outline" size="sm" onClick={handlePrintSeleccion}>
                          <Printer className="h-3.5 w-3.5 mr-1.5" /> Imprimir selección
                        </Button>
                      )}
                      {puedeTraslado && (
                        <Button variant="outline" size="sm" onClick={handleTrasladarSeleccion}
                          className="text-amber-600 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/10">
                          <ArrowRightFromLine className="h-3.5 w-3.5 mr-1.5" /> Trasladar selección
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={handleUbicarSeleccion}
                        className="text-blue-600 dark:text-blue-400 border-blue-500/30 hover:bg-blue-500/10">
                        <MapPin className="h-3.5 w-3.5 mr-1.5" /> Ubicar selección
                      </Button>
                    </>
                  )}
                </div>

                {/* Stats */}
                <div className="flex flex-wrap gap-3">
                  <StatChip icon={TestTube} label="Tubos" value={cardDet.padres.length} />
                  <StatChip icon={FlaskConical} label="Alícuotas" value={totalAlic} />
                  <StatChip icon={Boxes} label="Almacenadas" value={almacenadas} accent="green" />
                  {sinUbicacion > 0 && (
                    <StatChip icon={MapPinOff} label="Sin ubicación" value={sinUbicacion} accent="amber" />
                  )}
                </div>

                {/* Tubes section — simplified cards */}
                {cardDet.padres.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-muted-foreground">Tubos primarios</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {cardDet.padres.map((p) => {
                        const alis = alicuotasTodas.filter((a) => a.idMuestraPadre === p.id)
                        const badge = tubeStatusBadge(p, trasladosActivos.get(p.id), myInstitucionId)
                        const isSelected = selectedIds.has(p.id)
                        const selMode = selectedIds.size > 0
                        const tInfo = trasladosActivos.get(p.id)
                        const noEnMiPos = p.idInstitucionActual != null && myInstitucionId != null && p.idInstitucionActual !== myInstitucionId
                        const isPrest = p.estadoMuestra === 'PRESTADA'
                        const noEdit = isPrest || noEnMiPos || (p.idInstitucion != null && myInstitucionId != null && p.idInstitucion !== myInstitucionId)
                        const puedeEnv = !tInfo && !noEnMiPos && puedeTraslado && p.estadoMuestra !== 'BAJA' && !esVolumenCero(p)
                        const sinUbic = !p.ubicacion && p.estadoMuestra !== 'BAJA' && !noEnMiPos && !isPrest && !esVolumenCero(p) && !tInfo
                        return (
                          <MarcoLocalizada key={p.id} id={p.id} resaltada={resaltadaId === p.id}>
                            <div
                              onClick={() => selMode ? toggleSelect(p.id) : setDrawerMuestra(p)}
                              className={cn(
                                'relative rounded-lg border transition-all hover:border-primary/60 hover:shadow-sm bg-card group cursor-pointer flex',
                                estaAgotada(p) && 'opacity-60 saturate-[.5]',
                                isSelected && 'ring-2 ring-primary border-primary/60',
                              )}
                            >
                              {/* Left: content */}
                              <div className="flex-1 p-3 min-w-0">
                                {/* Row 1: checkbox + etiqueta + badge */}
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); toggleSelect(p.id) }}
                                    className="p-0.5 rounded hover:bg-muted transition-colors shrink-0"
                                  >
                                    {isSelected
                                      ? <CheckSquare className="h-4 w-4 text-primary" />
                                      : <Square className="h-4 w-4 text-muted-foreground/50 group-hover:text-muted-foreground" />
                                    }
                                  </button>
                                  <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
                                    {p.ubicacion ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); actions.onVerUbicacion3D(p) }}
                                        className="font-mono text-sm font-semibold truncate text-primary hover:underline inline-flex items-center gap-1"
                                        title="Ver ubicación 3D"
                                      >
                                        {p.etiqueta}
                                        <SquareArrowOutUpRight className="h-3 w-3 shrink-0 opacity-60" />
                                      </button>
                                    ) : (
                                      <span className="font-mono text-sm font-semibold truncate">{p.etiqueta}</span>
                                    )}
                                    {/* Status badge — clickable */}
                                    {sinUbic ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); actions.onUbicar(p) }}
                                        title="Asignar posición"
                                        className="shrink-0"
                                      >
                                        <Badge variant="outline" className={cn('text-[10px] cursor-pointer hover:bg-amber-500/20', badge.cls)}>
                                          <MapPin className="h-3 w-3 mr-0.5" />{badge.label}
                                        </Badge>
                                      </button>
                                    ) : p.ubicacion ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); actions.onVerUbicacion3D(p) }}
                                        title="Ver ubicación 3D"
                                        className="shrink-0"
                                      >
                                        <Badge variant="outline" className={cn('text-[10px] cursor-pointer hover:bg-green-500/20', badge.cls)}>
                                          <Boxes className="h-3 w-3 mr-0.5" />{badge.label}
                                        </Badge>
                                      </button>
                                    ) : (
                                      <Badge variant="outline" className={cn('text-[10px] shrink-0', badge.cls)}>{badge.label}</Badge>
                                    )}
                                  </div>
                                </div>
                                {/* Row 2: tipo */}
                                <p className="text-xs text-muted-foreground mt-1 truncate pl-6">
                                  {p.tipoMuestra?.nombre ?? '—'}{p.tuboMuestra ? ` · ${p.tuboMuestra.nombre}` : ''}
                                </p>
                                {/* Row 3: fecha + alícuotas count */}
                                <div className="flex items-center justify-between mt-2 pl-6">
                                  <span className="text-xs text-muted-foreground">{formatDate(p.fechaRecoleccion)}</span>
                                  {alis.length > 0 && (
                                    <span className="text-[10px] font-medium text-primary">{alis.length} alíc.</span>
                                  )}
                                </div>
                              </div>
                              {/* Right: vertical quick actions */}
                              <div className="flex flex-col items-center justify-center gap-0.5 border-l border-border/50 px-1.5 py-1" onClick={(e) => e.stopPropagation()}>
                                {!noEdit && (
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => actions.onEdit(p)} title="Editar">
                                    <Edit className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                                {puedeImprimir && (
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => actions.onPrintEtiqueta(p.id)} title="Imprimir etiqueta">
                                    <Printer className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                                {puedeEnv && (
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-amber-600 dark:text-amber-400" onClick={() => actions.onTrasladoClick(p)} title="Trasladar">
                                    <ArrowRightFromLine className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                                {sinUbic && (
                                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-blue-600 dark:text-blue-400" onClick={() => actions.onUbicar(p)} title="Asignar posición">
                                    <MapPin className="h-3.5 w-3.5" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </MarcoLocalizada>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Aliquots table */}
                {(lotesOrdenados.length > 0 || cardDet.huerfanas.length > 0) && (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-muted-foreground">
                      Alícuotas por lote <span className="font-normal text-xs">({totalAlic})</span>
                    </p>
                    <div className="rounded-lg border overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b bg-muted/50">
                              <th className="w-8 px-2 py-2">
                                {(() => {
                                  const elegibles = alicuotasTodas.filter((m) =>
                                    !esVolumenCero(m) && m.estadoMuestra !== 'BAJA' && m.estadoMuestra !== 'PRESTADA' && !trasladosActivos.has(m.id)
                                  )
                                  const todosSeleccionados = elegibles.length > 0 && elegibles.every((m) => selectedIds.has(m.id))
                                  const algunoSeleccionado = !todosSeleccionados && elegibles.some((m) => selectedIds.has(m.id))
                                  return (
                                    <button
                                      className="p-0.5 rounded hover:bg-muted transition-colors"
                                      title={todosSeleccionados ? 'Deseleccionar alícuotas' : 'Seleccionar todas las alícuotas'}
                                      onClick={() => {
                                        if (todosSeleccionados) {
                                          setSelectedIds((prev) => {
                                            const next = new Set(prev)
                                            elegibles.forEach((m) => next.delete(m.id))
                                            return next
                                          })
                                        } else {
                                          setSelectedIds((prev) => {
                                            const next = new Set(prev)
                                            elegibles.forEach((m) => next.add(m.id))
                                            return next
                                          })
                                        }
                                      }}
                                    >
                                      {todosSeleccionados
                                        ? <CheckSquare className="h-4 w-4 text-primary" />
                                        : algunoSeleccionado
                                          ? <MinusSquare className="h-4 w-4 text-primary" />
                                          : <Square className="h-4 w-4 text-muted-foreground/40 hover:text-muted-foreground" />
                                      }
                                    </button>
                                  )
                                })()}
                              </th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Etiqueta</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Lote</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Volumen</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs hidden sm:table-cell">Recolección</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs hidden md:table-cell">Ubicación</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs">Estado</th>
                              <th className="text-left px-3 py-2 font-medium text-muted-foreground text-xs w-24">Acciones</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y">
                            {[...lotesOrdenados.flatMap(([, alis]) => alis), ...cardDet.huerfanas].map((a) => {
                              const aBadge = tubeStatusBadge(a, trasladosActivos.get(a.id), myInstitucionId)
                              const ubic = a.ubicacion
                              const isSelected = selectedIds.has(a.id)
                              const selMode = selectedIds.size > 0
                              const aTInfo = trasladosActivos.get(a.id)
                              const aNoEnMiPos = a.idInstitucionActual != null && myInstitucionId != null && a.idInstitucionActual !== myInstitucionId
                              const aIsPrest = a.estadoMuestra === 'PRESTADA'
                              const aNoEdit = aIsPrest || aNoEnMiPos || (a.idInstitucion != null && myInstitucionId != null && a.idInstitucion !== myInstitucionId)
                              const aPuedeEnv = !aTInfo && !aNoEnMiPos && puedeTraslado && a.estadoMuestra !== 'BAJA' && !esVolumenCero(a)
                              const aSinUbic = !a.ubicacion && a.estadoMuestra !== 'BAJA' && !aNoEnMiPos && !aIsPrest && !esVolumenCero(a) && !aTInfo
                              return (
                                <tr
                                  key={a.id}
                                  data-muestra-id={a.id}
                                  onClick={() => selMode ? toggleSelect(a.id) : setDrawerMuestra(a)}
                                  className={cn(
                                    'cursor-pointer hover:bg-muted/50 transition-colors group',
                                    resaltadaId === a.id && 'ring-2 ring-primary ring-inset',
                                    isSelected && 'bg-primary/5',
                                  )}
                                >
                                  <td className="px-2 py-2" onClick={(e) => { e.stopPropagation(); toggleSelect(a.id) }}>
                                    <button className="p-0.5 rounded hover:bg-muted transition-colors">
                                      {isSelected
                                        ? <CheckSquare className="h-4 w-4 text-primary" />
                                        : <Square className="h-4 w-4 text-muted-foreground/40 group-hover:text-muted-foreground" />
                                      }
                                    </button>
                                  </td>
                                  <td className="px-3 py-2 whitespace-nowrap">
                                    {a.ubicacion ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); actions.onVerUbicacion3D(a) }}
                                        className="font-mono text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
                                        title="Ver ubicación 3D"
                                      >
                                        {a.etiqueta}
                                        <SquareArrowOutUpRight className="h-3 w-3 shrink-0 opacity-60" />
                                      </button>
                                    ) : (
                                      <span className="font-mono text-xs font-medium">{a.etiqueta}</span>
                                    )}
                                  </td>
                                  <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">
                                    {a.numeroLote != null ? `L${a.numeroLote} · #${a.numeroEnLote}` : '—'}
                                  </td>
                                  <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">
                                    {a.valor != null ? `${a.valor} ${a.unidad ?? ''}` : '—'}
                                  </td>
                                  <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap hidden sm:table-cell">
                                    {formatDate(a.fechaRecoleccion)}
                                  </td>
                                  <td className="px-3 py-2 text-xs hidden md:table-cell">
                                    {ubic ? (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); actions.onVerUbicacion3D(a) }}
                                        className="text-primary hover:underline truncate max-w-[160px] inline-flex items-center gap-1"
                                        title={`${ubic.codigoRefrigerador} · P${ubic.numeroPiso} · ${ubic.codigoCaja} · ${etiquetaPosicionCaja(ubic.fila, ubic.columna)}`}
                                      >
                                        {ubic.codigoCaja} · {etiquetaPosicionCaja(ubic.fila, ubic.columna)}
                                      </button>
                                    ) : (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); if (aSinUbic) actions.onUbicar(a) }}
                                        className={cn(
                                          'text-amber-600 dark:text-amber-400',
                                          aSinUbic && 'hover:underline cursor-pointer',
                                        )}
                                        title={aSinUbic ? 'Asignar posición' : undefined}
                                        disabled={!aSinUbic}
                                      >
                                        Sin asignar
                                      </button>
                                    )}
                                  </td>
                                  <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                                    {aSinUbic ? (
                                      <button onClick={() => actions.onUbicar(a)} title="Asignar posición">
                                        <Badge variant="outline" className={cn('text-[10px] cursor-pointer hover:bg-amber-500/20', aBadge.cls)}>
                                          <MapPin className="h-3 w-3 mr-0.5" />{aBadge.label}
                                        </Badge>
                                      </button>
                                    ) : ubic ? (
                                      <button onClick={() => actions.onVerUbicacion3D(a)} title="Ver ubicación 3D">
                                        <Badge variant="outline" className={cn('text-[10px] cursor-pointer hover:bg-green-500/20', aBadge.cls)}>
                                          <Boxes className="h-3 w-3 mr-0.5" />{aBadge.label}
                                        </Badge>
                                      </button>
                                    ) : (
                                      <Badge variant="outline" className={cn('text-[10px]', aBadge.cls)}>{aBadge.label}</Badge>
                                    )}
                                  </td>
                                  <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                                    <div className="flex items-center gap-0.5">
                                      {!aNoEdit && (
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => actions.onEdit(a)} title="Editar">
                                          <Edit className="h-3 w-3" />
                                        </Button>
                                      )}
                                      {puedeImprimir && (
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => actions.onPrintEtiqueta(a.id)} title="Imprimir">
                                          <Printer className="h-3 w-3" />
                                        </Button>
                                      )}
                                      {aPuedeEnv && (
                                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-amber-600 dark:text-amber-400" onClick={() => actions.onTrasladoClick(a)} title="Trasladar">
                                          <ArrowRightFromLine className="h-3 w-3" />
                                        </Button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })()
        )}

        {/* Centinela inferior: al asomarse trae el tramo siguiente. */}
        <div ref={centinelaAbajo} aria-hidden className="h-px" />

        {(isFetchingNextPage || isFetchingPreviousPage) && (
          <div className="flex items-center justify-center gap-2 py-3 text-xs text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Cargando más muestras…
          </div>
        )}

        {!cardSel && resumenCards.length > 0 && (
          <p className="pb-2 text-center text-xs text-muted-foreground">
            {resumenCards.length} procesamiento{resumenCards.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/*
        Solo aparece cuando hay más de un tramo: con una lista que cabe entera
        en pantalla, un mando para saltar a sus extremos sobra.
      */}
      {(hasNextPage || hasPreviousPage) && (
        <NavegadorListado
          onInicio={irAlInicio}
          onFinal={irAlFinal}
          cargando={detalleQuery.isFetching}
          cargadas={padres.length}
          total={totalMuestras}
        />
      )}

      <EscanearEtiquetaModal
        open={escanerAbierto}
        onOpenChange={(v) => { setEscanerAbierto(v); if (!v) setErrorEscaneo(null) }}
        onCodigo={resolverEtiqueta}
        errorBusqueda={errorEscaneo}
        buscando={buscarPorEtiqueta.isPending}
      />

      <MuestraFormModal
        open={isMuestraModalOpen}
        onOpenChange={handleModalClose}
        muestra={editingMuestra}
      />
      <UbicarLoteModal
        open={ubicarLoteMuestra !== null}
        onOpenChange={(open) => !open && setUbicarLoteMuestra(null)}
        muestra={ubicarLoteMuestra}
      />

      <GenerarAlicuotasModal
        loteExistente={loteDeLaMuestraAGenerar}
        open={generarAlicuotasMuestra !== null}
        onOpenChange={(open) => !open && setGenerarAlicuotasMuestra(null)}
        muestra={generarAlicuotasMuestra}
      />

      <AlicuotarConProtocoloDialog
        open={alicuotarConProtocoloMuestra !== null}
        onOpenChange={(open) => !open && setAlicuotarConProtocoloMuestra(null)}
        muestra={alicuotarConProtocoloMuestra}
      />
      {/* Confirmación antes de abrir el modal de traslado */}
      <AlertDialog open={pendingTraslado !== null} onOpenChange={(open) => !open && setPendingTraslado(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingTraslado?.length === 1
                ? `¿Iniciar traslado de ${pendingTraslado[0].etiqueta}?`
                : `¿Iniciar traslado de ${pendingTraslado?.length} muestras?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingTraslado?.length === 1 ? (
                <>
                  Vas a trasladar la muestra <strong>{pendingTraslado[0].etiqueta}</strong> a otra institución.
                  Al confirmar, la muestra quedará en estado <strong>En tránsito</strong> y su
                  posición actual en caja se liberará automáticamente.
                </>
              ) : (
                <>
                  Vas a trasladar <strong>{pendingTraslado?.length} muestras</strong> a otra institución.
                  Se generará un préstamo individual por cada muestra. Las posiciones en caja se
                  liberarán automáticamente.
                </>
              )}
              {' '}¿Desea continuar?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmTraslado}
              className="bg-amber-600 text-white hover:bg-amber-700"
            >
              Sí, continuar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TrasladarMuestraModal
        open={trasladandoMuestras.length > 0}
        onOpenChange={(open) => !open && setTrasladandoMuestras([])}
        muestras={trasladandoMuestras}
        defaultModo={transferModo}
      />
      <HistorialTrasladosModal
        open={historialMuestra !== null}
        onOpenChange={(open) => !open && setHistorialMuestra(null)}
        muestra={historialMuestra}
      />
      <UbicacionMuestra3DModal
        open={ubicacion3DMuestra !== null}
        onOpenChange={(open) => !open && setUbicacion3DMuestra(null)}
        idMuestra={ubicacion3DMuestra?.id ?? null}
        etiqueta={ubicacion3DMuestra?.etiqueta}
      />
      <DocumentosDialog
        open={docMuestraId !== null}
        onOpenChange={(open) => !open && setDocMuestraId(null)}
        entidad="muestra"
        muestraId={docMuestraId ?? 0}
        titulo="Documentos de la muestra"
        descripcion="Sube y consulta los archivos adjuntos a esta muestra biológica."
        usuarioUUID={userUuid}
        canDelete={puedeEliminarDocs}
        canUpload={canUploadMuestra}
      />

      {/* Sheet — Estudios de calidad (EstudiosMuestra) */}
      <Sheet
        open={resultadosMuestra !== null}
        onOpenChange={(open) => !open && setResultadosMuestra(null)}
      >
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          <SheetHeader className="mb-4">
            <SheetTitle className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4 text-primary" />
              Estudios de calidad
            </SheetTitle>
            <SheetDescription>
              Muestra: <span className="font-mono font-medium">{resultadosMuestra?.etiqueta}</span>
              {resultadosMuestra?.paciente && (
                <> — {resultadosMuestra.paciente.nombreCompleto}</>
              )}
            </SheetDescription>
          </SheetHeader>

          {resultadosMuestra && (
            <div className="px-4 pb-8">
              <EstudiosMuestraPanel muestra={resultadosMuestra} />
            </div>
          )}
        </SheetContent>
      </Sheet>

      {browserPrintData && (
        <PrintableLabelsView
          open={true}
          etiquetas={browserPrintData.etiquetas}
          configuracion={browserPrintData.configuracion}
          onClose={() => setBrowserPrintData(null)}
        />
      )}

      {acomodoRollo && (
        <AcomodoCarrilesDialog
          open={true}
          etiquetas={acomodoRollo.etiquetas}
          carriles={acomodoRollo.configuracion.carrilesRolloEfectivo || acomodoRollo.configuracion.carrilesRollo || 1}
          onClose={() => setAcomodoRollo(null)}
          onImprimir={enviarAcomodo}
          imprimiendo={enviandoAcomodo}
        />
      )}

      <SeleccionPosicionCajaModal
        open={ubicarMuestra !== null}
        onOpenChange={(open) => { if (!open) { setUbicarMuestra(null); setUbicarQueue([]) } }}
        temperatura={ubicarMuestra?.tipoMuestra?.temperatura}
        tipoMuestraId={ubicarMuestra?.tipoMuestra?.id}
        onConfirm={({ idPosicionCaja }) => handleUbicarIndependiente(idPosicionCaja)}
      />

      <MuestraDrawer
        muestra={drawerMuestra}
        onClose={() => setDrawerMuestra(null)}
        trasladoInfo={drawerMuestra ? trasladosActivos.get(drawerMuestra.id) : undefined}
        actions={actions}
        numAlicuotas={drawerMuestra
          ? (alicuotasByPadre.get(drawerMuestra.id) ?? []).length
          : 0}
        alicuotasPendientes={drawerMuestra
          ? (alicuotasByPadre.get(drawerMuestra.id) ?? []).filter((a) => a.materializada === false).length
          : 0}
      />

    </div>
  )
}
