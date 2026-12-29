/**
 * Plantillas prediseñadas para reportes.
 *
 * Cada plantilla es un DisenoReporte listo para usar. Quien crea un reporte
 * elige una de estas en la galería en vez de empezar con una hoja en blanco;
 * después la personaliza en el editor.
 *
 * Las medidas están en milímetros (el contrato del diseñador) y usan hoja
 * tamaño carta vertical, que es el estándar del IMSS.
 */

import type { DisenoReporte, Elemento, BandaDiseno } from '../types'
import type { TipoReporte } from '../types.api'

// ── Helpers ─────────────────────────────────────────────────────────────────

let _seq = 0
function id() { return `tpl_${(++_seq).toString(36)}` }

function texto(
  x: number, y: number, ancho: number, alto: number,
  contenido: string,
  opciones: Partial<{ tamanoPt: number; negrita: boolean; color: string; alineacion: 'left' | 'center' | 'right' | 'justify'; z: number; interlineado: number }> = {},
): Elemento {
  return {
    id: id(), tipo: 'texto' as const,
    xMm: x, yMm: y, anchoMm: ancho, altoMm: alto,
    z: opciones.z ?? 1,
    contenido,
    tamanoPt: opciones.tamanoPt ?? 10,
    negrita: opciones.negrita ?? false,
    color: opciones.color ?? '#111111',
    alineacion: opciones.alineacion ?? 'left',
    interlineado: opciones.interlineado,
  }
}

function linea(
  x: number, y: number, ancho: number,
  opciones: Partial<{ color: string; grosor: number; z: number }> = {},
): Elemento {
  return {
    id: id(), tipo: 'figura' as const,
    xMm: x, yMm: y, anchoMm: ancho, altoMm: 0.3,
    z: opciones.z ?? 0,
    forma: 'linea' as const,
    colorBorde: opciones.color ?? '#c8d1da',
    grosorBordeMm: opciones.grosor ?? 0.3,
  }
}

function rect(
  x: number, y: number, ancho: number, alto: number,
  opciones: Partial<{ relleno: string; colorBorde: string; grosor: number; radio: number; z: number }> = {},
): Elemento {
  return {
    id: id(), tipo: 'figura' as const,
    xMm: x, yMm: y, anchoMm: ancho, altoMm: alto,
    z: opciones.z ?? 0,
    forma: 'rectangulo' as const,
    relleno: opciones.relleno,
    colorBorde: opciones.colorBorde,
    grosorBordeMm: opciones.grosor,
    radioMm: opciones.radio,
  }
}

function datos(
  x: number, y: number, ancho: number, alto: number,
  clave: string,
  opciones: Partial<{ desbordamiento: 'crecer' | 'ajustar' | 'recortar'; z: number; estilo: Elemento extends { estilo?: infer S } ? S : never }> = {},
): Elemento {
  return {
    id: id(), tipo: 'datos' as const,
    xMm: x, yMm: y, anchoMm: ancho, altoMm: alto,
    z: opciones.z ?? 1,
    clave,
    desbordamiento: opciones.desbordamiento ?? 'crecer',
  }
}

function lista(
  x: number, y: number, ancho: number, alto: number,
  clave: string,
  opciones: Partial<{ desbordamiento: 'crecer' | 'recortar'; z: number }> = {},
): Elemento {
  return {
    id: id(), tipo: 'lista' as const,
    xMm: x, yMm: y, anchoMm: ancho, altoMm: alto,
    z: opciones.z ?? 1,
    clave,
    desbordamiento: opciones.desbordamiento ?? 'crecer',
  }
}

function imagen(
  x: number, y: number, ancho: number, alto: number,
  opciones: Partial<{ z: number; descripcion: string }> = {},
): Elemento {
  return {
    id: id(), tipo: 'imagen' as const,
    xMm: x, yMm: y, anchoMm: ancho, altoMm: alto,
    z: opciones.z ?? 1,
    url: '',
    descripcion: opciones.descripcion ?? 'Logo institucional',
  }
}

function encabezado(altoMm: number, elementos: Elemento[]): BandaDiseno {
  return { activo: true, altoMm, elementos }
}

function pie(altoMm: number, elementos: Elemento[]): BandaDiseno {
  return { activo: true, altoMm, elementos }
}

// ── Interfaz pública ────────────────────────────────────────────────────────

export interface PlantillaPredefinida {
  id: string
  nombre: string
  descripcion: string
  tipoReporte: TipoReporte
  miniatura: 'lab' | 'clinico' | 'somato' | 'resumen' | 'expediente'
  diseno: () => DisenoReporte
}

// ── Encabezado y pie comunes ────────────────────────────────────────────────

function encabezadoInstitucional(): BandaDiseno {
  return encabezado(22, [
    imagen(10, 3, 18, 16, { descripcion: 'Logo institucional' }),
    texto(32, 4, 120, 6, '{{institucion.nombre}}', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
    texto(32, 11, 120, 5, '{{institucion.direccion}}', { tamanoPt: 8, color: '#5a6b78' }),
    linea(10, 20, 196),
  ])
}

function pieInstitucional(): BandaDiseno {
  return pie(14, [
    linea(10, 1, 196),
    texto(10, 3, 100, 4, 'Documento generado el {{fecha.emision}}', { tamanoPt: 7.5, color: '#8a9baa' }),
    texto(110, 3, 96, 4, 'Página {{pagina.actual}} de {{pagina.total}}', { tamanoPt: 7.5, color: '#8a9baa', alineacion: 'right' }),
    texto(10, 8, 196, 4, 'Confidencial — Solo para uso del participante y del personal médico autorizado.', { tamanoPt: 6.5, color: '#a0adb8', alineacion: 'center' }),
  ])
}

// ── 1. Resultados de laboratorio ────────────────────────────────────────────

function laboratorio(): DisenoReporte {
  _seq = 0
  return {
    version: 1,
    tamano: 'CARTA',
    orientacion: 'vertical',
    margenes: { superiorMm: 18, derechoMm: 15, inferiorMm: 16, izquierdoMm: 15 },
    encabezado: encabezadoInstitucional(),
    pie: pieInstitucional(),
    paginas: [{
      id: id(),
      flujo: true,
      elementos: [
        texto(0, 0, 186, 8, 'Resultados de laboratorio', { tamanoPt: 14, negrita: true, color: '#1a2b3f' }),

        rect(0, 12, 186, 24, { relleno: '#f5f7fa', radio: 2 }),
        texto(6, 15, 85, 5, 'Participante', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(6, 20, 85, 6, '{{participante.nombre_completo}}', { tamanoPt: 10, negrita: true, color: '#1a2b3f' }),
        texto(6, 27, 85, 5, 'CURP: {{participante.curp}}', { tamanoPt: 8, color: '#5a6b78' }),
        texto(100, 15, 80, 5, 'Fecha de toma', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(100, 20, 80, 6, '{{fecha.toma}}', { tamanoPt: 10, color: '#1a2b3f' }),
        texto(100, 27, 80, 5, 'Folio: {{folio}}', { tamanoPt: 8, color: '#5a6b78' }),

        lista(0, 42, 186, 180, 'bloque.examenes.listado', { desbordamiento: 'crecer' }),
      ],
    }],
  }
}

// ── 2. Reporte clínico ──────────────────────────────────────────────────────

function clinico(): DisenoReporte {
  _seq = 0
  return {
    version: 1,
    tamano: 'CARTA',
    orientacion: 'vertical',
    margenes: { superiorMm: 18, derechoMm: 15, inferiorMm: 16, izquierdoMm: 15 },
    encabezado: encabezadoInstitucional(),
    pie: pieInstitucional(),
    paginas: [{
      id: id(),
      flujo: true,
      elementos: [
        texto(0, 0, 186, 8, 'Reporte clínico', { tamanoPt: 14, negrita: true, color: '#1a2b3f' }),

        rect(0, 12, 90, 30, { relleno: '#f5f7fa', radio: 2 }),
        texto(6, 15, 78, 5, 'Participante', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(6, 20, 78, 6, '{{participante.nombre_completo}}', { tamanoPt: 10, negrita: true, color: '#1a2b3f' }),
        texto(6, 27, 78, 5, '{{participante.sexo}} · {{participante.edad}} años', { tamanoPt: 8, color: '#5a6b78' }),
        texto(6, 33, 78, 5, 'CURP: {{participante.curp}}', { tamanoPt: 8, color: '#5a6b78' }),

        rect(96, 12, 90, 30, { relleno: '#f5f7fa', radio: 2 }),
        texto(102, 15, 78, 5, 'Datos de la consulta', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(102, 20, 78, 6, '{{fecha.toma}}', { tamanoPt: 10, color: '#1a2b3f' }),
        texto(102, 27, 78, 5, 'Folio: {{folio}}', { tamanoPt: 8, color: '#5a6b78' }),

        texto(0, 50, 186, 6, 'Resultados', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
        linea(0, 57, 186),
        lista(0, 60, 186, 150, 'bloque.examenes.listado', { desbordamiento: 'crecer' }),

        texto(0, 220, 186, 6, 'Observaciones', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
        linea(0, 227, 186),
        rect(0, 230, 186, 25, { colorBorde: '#dde5e9', grosor: 0.2, radio: 2 }),

        texto(10, 262, 80, 5, '____________________________', { tamanoPt: 9, color: '#5a6b78', alineacion: 'center' }),
        texto(10, 268, 80, 5, 'Firma del médico', { tamanoPt: 8, color: '#8a9baa', alineacion: 'center' }),
        texto(96, 262, 80, 5, '____________________________', { tamanoPt: 9, color: '#5a6b78', alineacion: 'center' }),
        texto(96, 268, 80, 5, 'Cédula profesional', { tamanoPt: 8, color: '#8a9baa', alineacion: 'center' }),
      ],
    }],
  }
}

// ── 3. Somatometría ─────────────────────────────────────────────────────────

function somatometria(): DisenoReporte {
  _seq = 0
  return {
    version: 1,
    tamano: 'CARTA',
    orientacion: 'vertical',
    margenes: { superiorMm: 18, derechoMm: 15, inferiorMm: 16, izquierdoMm: 15 },
    encabezado: encabezadoInstitucional(),
    pie: pieInstitucional(),
    paginas: [{
      id: id(),
      flujo: true,
      elementos: [
        texto(0, 0, 186, 8, 'Evaluación somatométrica', { tamanoPt: 14, negrita: true, color: '#1a2b3f' }),

        rect(0, 12, 186, 24, { relleno: '#f5f7fa', radio: 2 }),
        texto(6, 15, 85, 5, 'Participante', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(6, 20, 85, 6, '{{participante.nombre_completo}}', { tamanoPt: 10, negrita: true, color: '#1a2b3f' }),
        texto(6, 27, 85, 5, '{{participante.sexo}} · {{participante.edad}} años', { tamanoPt: 8, color: '#5a6b78' }),
        texto(100, 15, 80, 5, 'Fecha de evaluación', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(100, 20, 80, 6, '{{fecha.toma}}', { tamanoPt: 10, color: '#1a2b3f' }),

        texto(0, 42, 186, 6, 'Mediciones', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
        linea(0, 49, 186),
        lista(0, 52, 186, 120, 'bloque.examenes.listado', { desbordamiento: 'crecer' }),

        texto(0, 180, 186, 6, 'Interpretación', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
        linea(0, 187, 186),
        rect(0, 190, 186, 30, { colorBorde: '#dde5e9', grosor: 0.2, radio: 2 }),
        texto(6, 194, 174, 22, 'Escriba aquí las observaciones sobre los resultados del participante.', { tamanoPt: 9, color: '#8a9baa' }),
      ],
    }],
  }
}

// ── 4. Resumen ejecutivo ────────────────────────────────────────────────────

function resumen(): DisenoReporte {
  _seq = 0
  return {
    version: 1,
    tamano: 'CARTA',
    orientacion: 'vertical',
    margenes: { superiorMm: 18, derechoMm: 15, inferiorMm: 16, izquierdoMm: 15 },
    encabezado: encabezadoInstitucional(),
    pie: pieInstitucional(),
    paginas: [{
      id: id(),
      flujo: true,
      elementos: [
        texto(0, 0, 186, 8, 'Resumen de estudios', { tamanoPt: 14, negrita: true, color: '#1a2b3f' }),
        texto(0, 9, 186, 5, 'Panorama general del estado de salud del participante', { tamanoPt: 9, color: '#5a6b78' }),

        rect(0, 18, 90, 28, { relleno: '#f5f7fa', radio: 2 }),
        texto(6, 21, 78, 5, 'Participante', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(6, 26, 78, 6, '{{participante.nombre_completo}}', { tamanoPt: 10, negrita: true, color: '#1a2b3f' }),
        texto(6, 33, 78, 5, '{{participante.sexo}} · {{participante.edad}} años', { tamanoPt: 8, color: '#5a6b78' }),
        texto(6, 39, 78, 5, 'CURP: {{participante.curp}}', { tamanoPt: 8, color: '#5a6b78' }),

        rect(96, 18, 90, 28, { relleno: '#f5f7fa', radio: 2 }),
        texto(102, 21, 78, 5, 'Período evaluado', { tamanoPt: 7.5, color: '#8a9baa' }),
        texto(102, 26, 78, 6, '{{fecha.toma}}', { tamanoPt: 10, color: '#1a2b3f' }),

        texto(0, 54, 186, 6, 'Estudios realizados', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
        linea(0, 61, 186),
        datos(0, 64, 186, 180, 'bloque.examenes.listado', { desbordamiento: 'crecer' }),
      ],
    }],
  }
}

// ── 5. Expediente completo ──────────────────────────────────────────────────

function expediente(): DisenoReporte {
  _seq = 0
  return {
    version: 1,
    tamano: 'CARTA',
    orientacion: 'vertical',
    margenes: { superiorMm: 18, derechoMm: 15, inferiorMm: 16, izquierdoMm: 15 },
    margenesFlujo: { arribaMm: 18, derechaMm: 16, abajoMm: 18, izquierdaMm: 16 },
    encabezado: encabezadoInstitucional(),
    pie: pieInstitucional(),
    paginas: [
      {
        id: id(),
        flujo: true,
        elementos: [
          texto(0, 0, 184, 10, 'Expediente del participante', { tamanoPt: 16, negrita: true, color: '#1a2b3f' }),
          texto(0, 11, 184, 5, 'Documento integral con todos los estudios realizados', { tamanoPt: 9, color: '#5a6b78' }),
          linea(0, 19, 184),

          rect(0, 24, 184, 36, { relleno: '#f5f7fa', radio: 2 }),
          texto(6, 28, 85, 5, 'Datos del participante', { tamanoPt: 8, negrita: true, color: '#5a6b78' }),
          texto(6, 34, 85, 6, '{{participante.nombre_completo}}', { tamanoPt: 11, negrita: true, color: '#1a2b3f' }),
          texto(6, 41, 85, 5, '{{participante.sexo}} · {{participante.edad}} años', { tamanoPt: 9, color: '#374553' }),
          texto(6, 48, 85, 5, 'CURP: {{participante.curp}}', { tamanoPt: 8, color: '#5a6b78' }),
          texto(100, 28, 78, 5, 'Contacto', { tamanoPt: 8, negrita: true, color: '#5a6b78' }),
          texto(100, 34, 78, 5, '{{participante.telefono}}', { tamanoPt: 9, color: '#374553' }),
          texto(100, 41, 78, 5, '{{participante.correo}}', { tamanoPt: 9, color: '#374553' }),

          texto(0, 68, 184, 6, 'Estudios y resultados', { tamanoPt: 12, negrita: true, color: '#1a2b3f' }),
          linea(0, 75, 184),
          lista(0, 78, 184, 160, 'bloque.examenes.listado', { desbordamiento: 'crecer' }),
        ],
      },
    ],
  }
}

// ── Catálogo ────────────────────────────────────────────────────────────────

export const PLANTILLAS_PREDEFINIDAS: PlantillaPredefinida[] = [
  {
    id: 'lab',
    nombre: 'Resultados de laboratorio',
    descripcion: 'Tabla de resultados con barra de rangos. Ideal para entregar al participante.',
    tipoReporte: 'EXAMENES',
    miniatura: 'lab',
    diseno: laboratorio,
  },
  {
    id: 'clinico',
    nombre: 'Reporte clínico',
    descripcion: 'Datos del participante, resultados, observaciones y firma del médico.',
    tipoReporte: 'ESTUDIO',
    miniatura: 'clinico',
    diseno: clinico,
  },
  {
    id: 'somato',
    nombre: 'Evaluación somatométrica',
    descripcion: 'Mediciones antropométricas con espacio para interpretación.',
    tipoReporte: 'SOMATOMETRIA',
    miniatura: 'somato',
    diseno: somatometria,
  },
  {
    id: 'resumen',
    nombre: 'Resumen de estudios',
    descripcion: 'Panorama general compacto con todos los estudios en una vista.',
    tipoReporte: 'AGREGADO',
    miniatura: 'resumen',
    diseno: resumen,
  },
  {
    id: 'expediente',
    nombre: 'Expediente completo',
    descripcion: 'Documento integral multi-página con toda la información del participante.',
    tipoReporte: 'EXPEDIENTE',
    miniatura: 'expediente',
    diseno: expediente,
  },
]
