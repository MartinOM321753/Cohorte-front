import { useState } from 'react'
import { Check, FileText } from 'lucide-react'

import { cn } from '@/lib/utils'

import {
  PLANTILLAS_PREDEFINIDAS,
  type PlantillaPredefinida,
} from '../lib/plantillas'

/**
 * Miniatura SVG que representa visualmente el esqueleto de cada plantilla.
 * No renderiza el diseño real: dibuja un boceto esquemático que permite
 * distinguir una de otra a golpe de vista.
 */
function Miniatura({ tipo }: { tipo: PlantillaPredefinida['miniatura'] }) {
  const bar = '#c8d1da'
  const block = '#e4e9ef'
  const accent = '#3b7dd8'
  const text = '#8a9baa'

  return (
    <svg viewBox="0 0 120 155" className="h-full w-full" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Hoja */}
      <rect x="0.5" y="0.5" width="119" height="154" rx="3" fill="white" stroke="#dde5e9" strokeWidth="1" />

      {/* Encabezado */}
      <rect x="8" y="8" width="10" height="10" rx="1.5" fill={block} />
      <rect x="22" y="9" width="50" height="3" rx="1" fill={accent} />
      <rect x="22" y="14" width="35" height="2" rx="0.5" fill={text} />
      <line x1="8" y1="22" x2="112" y2="22" stroke={bar} strokeWidth="0.5" />

      {tipo === 'lab' && (<>
        {/* Título */}
        <rect x="8" y="26" width="65" height="4" rx="1" fill="#1a2b3f" />
        {/* Bloque participante */}
        <rect x="8" y="34" width="104" height="18" rx="2" fill="#f5f7fa" />
        <rect x="12" y="37" width="30" height="2" rx="0.5" fill={text} />
        <rect x="12" y="41" width="45" height="3" rx="0.5" fill="#374553" />
        <rect x="12" y="46" width="35" height="2" rx="0.5" fill={text} />
        <rect x="62" y="37" width="25" height="2" rx="0.5" fill={text} />
        <rect x="62" y="41" width="35" height="3" rx="0.5" fill="#374553" />
        {/* Tabla de resultados */}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <g key={i}>
            <rect x="8" y={58 + i * 10} width="104" height="8" rx="1"
                  fill={i === 0 ? '#eef2f7' : i % 2 ? '#fafbfc' : 'white'} />
            <rect x="12" y={60 + i * 10} width={i === 0 ? 30 : 25 + Math.random() * 15} height="2" rx="0.5"
                  fill={i === 0 ? '#5a6b78' : '#374553'} />
            <rect x="52" y={60 + i * 10} width={i === 0 ? 20 : 12 + Math.random() * 8} height="2" rx="0.5"
                  fill={i === 0 ? '#5a6b78' : '#374553'} />
            {i > 0 && (
              <rect x="78" y={60.5 + i * 10} width="30" height="3" rx="1.5" fill={block}>
              </rect>
            )}
          </g>
        ))}
      </>)}

      {tipo === 'clinico' && (<>
        <rect x="8" y="26" width="45" height="4" rx="1" fill="#1a2b3f" />
        {/* Dos tarjetas lado a lado */}
        <rect x="8" y="34" width="50" height="18" rx="2" fill="#f5f7fa" />
        <rect x="12" y="37" width="25" height="2" rx="0.5" fill={text} />
        <rect x="12" y="41" width="40" height="3" rx="0.5" fill="#374553" />
        <rect x="62" y="34" width="50" height="18" rx="2" fill="#f5f7fa" />
        <rect x="66" y="37" width="25" height="2" rx="0.5" fill={text} />
        <rect x="66" y="41" width="35" height="3" rx="0.5" fill="#374553" />
        {/* Sección resultados */}
        <rect x="8" y="58" width="35" height="3" rx="0.5" fill="#1a2b3f" />
        <line x1="8" y1="63" x2="112" y2="63" stroke={bar} strokeWidth="0.5" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x="8" y={66 + i * 9} width="104" height="7" rx="1"
                  fill={i % 2 ? '#fafbfc' : 'white'} />
            <rect x="12" y={68 + i * 9} width={20 + Math.random() * 15} height="2" rx="0.5" fill="#374553" />
          </g>
        ))}
        {/* Firma */}
        <line x1="20" y1="130" x2="55" y2="130" stroke={bar} strokeWidth="0.5" />
        <rect x="25" y="132" width="30" height="2" rx="0.5" fill={text} />
        <line x1="70" y1="130" x2="105" y2="130" stroke={bar} strokeWidth="0.5" />
        <rect x="75" y="132" width="30" height="2" rx="0.5" fill={text} />
      </>)}

      {tipo === 'somato' && (<>
        <rect x="8" y="26" width="72" height="4" rx="1" fill="#1a2b3f" />
        <rect x="8" y="34" width="104" height="18" rx="2" fill="#f5f7fa" />
        <rect x="12" y="37" width="30" height="2" rx="0.5" fill={text} />
        <rect x="12" y="41" width="45" height="3" rx="0.5" fill="#374553" />
        <rect x="62" y="37" width="25" height="2" rx="0.5" fill={text} />
        <rect x="62" y="41" width="35" height="3" rx="0.5" fill="#374553" />
        <rect x="8" y="58" width="35" height="3" rx="0.5" fill="#1a2b3f" />
        <line x1="8" y1="63" x2="112" y2="63" stroke={bar} strokeWidth="0.5" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i}>
            <rect x="8" y={66 + i * 8} width="104" height="6" rx="1"
                  fill={i % 2 ? '#fafbfc' : 'white'} />
            <rect x="12" y={68 + i * 8} width={25 + Math.random() * 10} height="2" rx="0.5" fill="#374553" />
            <rect x="78" y={68 + i * 8} width="30" height="2" rx="1" fill={block} />
          </g>
        ))}
        {/* Interpretación */}
        <rect x="8" y="120" width="40" height="3" rx="0.5" fill="#1a2b3f" />
        <line x1="8" y1="125" x2="112" y2="125" stroke={bar} strokeWidth="0.5" />
        <rect x="8" y="128" width="104" height="16" rx="2" stroke="#dde5e9" strokeWidth="0.5" fill="white" />
      </>)}

      {tipo === 'resumen' && (<>
        <rect x="8" y="26" width="55" height="4" rx="1" fill="#1a2b3f" />
        <rect x="8" y="32" width="85" height="2" rx="0.5" fill={text} />
        <rect x="8" y="38" width="50" height="16" rx="2" fill="#f5f7fa" />
        <rect x="62" y="38" width="50" height="16" rx="2" fill="#f5f7fa" />
        <rect x="12" y="41" width="25" height="2" rx="0.5" fill={text} />
        <rect x="12" y="45" width="35" height="3" rx="0.5" fill="#374553" />
        <rect x="66" y="41" width="25" height="2" rx="0.5" fill={text} />
        <rect x="66" y="45" width="30" height="3" rx="0.5" fill="#374553" />
        <rect x="8" y="60" width="45" height="3" rx="0.5" fill="#1a2b3f" />
        <line x1="8" y1="65" x2="112" y2="65" stroke={bar} strokeWidth="0.5" />
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <g key={i}>
            <rect x="8" y={68 + i * 8} width="104" height="6" rx="1"
                  fill={i === 0 ? '#eef2f7' : i % 2 ? '#fafbfc' : 'white'} />
            <rect x="12" y={70 + i * 8} width={20 + Math.random() * 20} height="2" rx="0.5" fill="#374553" />
          </g>
        ))}
      </>)}

      {tipo === 'expediente' && (<>
        <rect x="8" y="26" width="80" height="5" rx="1" fill="#1a2b3f" />
        <rect x="8" y="33" width="90" height="2" rx="0.5" fill={text} />
        <line x1="8" y1="38" x2="112" y2="38" stroke={bar} strokeWidth="0.5" />
        <rect x="8" y="42" width="104" height="24" rx="2" fill="#f5f7fa" />
        <rect x="12" y="45" width="30" height="2" rx="0.5" fill={text} />
        <rect x="12" y="49" width="50" height="3" rx="0.5" fill="#374553" />
        <rect x="12" y="54" width="35" height="2" rx="0.5" fill={text} />
        <rect x="12" y="58" width="25" height="2" rx="0.5" fill={text} />
        <rect x="66" y="45" width="20" height="2" rx="0.5" fill={text} />
        <rect x="66" y="49" width="35" height="2" rx="0.5" fill="#374553" />
        <rect x="8" y="72" width="50" height="3" rx="0.5" fill="#1a2b3f" />
        <line x1="8" y1="77" x2="112" y2="77" stroke={bar} strokeWidth="0.5" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <g key={i}>
            <rect x="8" y={80 + i * 8} width="104" height="6" rx="1"
                  fill={i % 2 ? '#fafbfc' : 'white'} />
            <rect x="12" y={82 + i * 8} width={20 + Math.random() * 20} height="2" rx="0.5" fill="#374553" />
          </g>
        ))}
      </>)}

      {/* Pie */}
      <line x1="8" y1="145" x2="112" y2="145" stroke={bar} strokeWidth="0.3" />
      <rect x="8" y="147" width="40" height="1.5" rx="0.5" fill={text} />
      <rect x="90" y="147" width="22" height="1.5" rx="0.5" fill={text} />
    </svg>
  )
}

export function GaleriaPlantillas({ onSeleccionar }: {
  onSeleccionar: (plantilla: PlantillaPredefinida | null) => void
}) {
  const [seleccionada, setSeleccionada] = useState<string | null>(null)

  function elegir(p: PlantillaPredefinida | null) {
    setSeleccionada(p?.id ?? null)
    onSeleccionar(p)
  }

  return (
    <div className="space-y-3">
      <p className="text-[12px] text-muted-foreground">
        Elija un diseño base para empezar. Podrá personalizarlo después en el editor.
      </p>

      <div className="grid grid-cols-3 gap-3">
        {/* En blanco */}
        <button
          type="button"
          className={cn(
            'group relative flex flex-col items-center rounded-lg border-2 p-3 text-left transition-colors',
            seleccionada === null
              ? 'border-primary bg-primary/5'
              : 'border-transparent bg-muted/40 hover:border-muted-foreground/20',
          )}
          onClick={() => elegir(null)}
        >
          <div className="flex h-[120px] w-full items-center justify-center rounded bg-muted/60">
            <FileText className="h-8 w-8 text-muted-foreground/50" strokeWidth={1.25} />
          </div>
          <div className="mt-2 w-full">
            <div className="flex items-center gap-1.5">
              {seleccionada === null && <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2.5} />}
              <span className="text-[12px] font-medium">En blanco</span>
            </div>
            <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
              Hoja vacía para diseñar desde cero.
            </p>
          </div>
        </button>

        {PLANTILLAS_PREDEFINIDAS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={cn(
              'group relative flex flex-col items-center rounded-lg border-2 p-3 text-left transition-colors',
              seleccionada === p.id
                ? 'border-primary bg-primary/5'
                : 'border-transparent bg-muted/40 hover:border-muted-foreground/20',
            )}
            onClick={() => elegir(p)}
          >
            <div className="h-[120px] w-full overflow-hidden rounded bg-white">
              <Miniatura tipo={p.miniatura} />
            </div>
            <div className="mt-2 w-full">
              <div className="flex items-center gap-1.5">
                {seleccionada === p.id && <Check className="h-3.5 w-3.5 text-primary" strokeWidth={2.5} />}
                <span className="text-[12px] font-medium">{p.nombre}</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                {p.descripcion}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
