import { z } from 'zod'

/** Validación del formulario de catálogo de fases. */
export const faseSchema = z
  .object({
    codigo: z
      .string()
      .trim()
      .min(1, 'El código es requerido')
      .max(8, 'Máximo 8 caracteres')
      .regex(/^[A-Z0-9]+$/, 'Solo letras mayúsculas y números (ej. F1, F4)'),
    nombre: z
      .string()
      .trim()
      .min(1, 'El nombre es requerido')
      .max(100, 'Máximo 100 caracteres'),
    descripcion: z
      .string()
      .trim()
      .max(500, 'Máximo 500 caracteres')
      .optional()
      .or(z.literal('')),
    orden: z
      .number({ invalid_type_error: 'El orden debe ser un número' })
      .int('El orden debe ser entero')
      .min(1, 'El orden mínimo es 1'),
    fechaInicio: z.string().optional().or(z.literal('')),
    fechaFin: z.string().optional().or(z.literal('')),
  })
  .refine(
    (data) => {
      if (!data.fechaInicio || !data.fechaFin) return true
      return data.fechaInicio <= data.fechaFin
    },
    { message: 'La fecha de fin debe ser igual o posterior a la de inicio', path: ['fechaFin'] },
  )

export type FaseFormData = z.infer<typeof faseSchema>

/** Validación del drawer de override de fase (admin). */
export const cambioFaseSchema = z.object({
  idFase: z.number({ invalid_type_error: 'Seleccione una fase' }).int().min(1, 'Seleccione una fase'),
  motivo: z
    .string()
    .trim()
    .min(10, 'Explique el motivo (mínimo 10 caracteres)')
    .max(500, 'Máximo 500 caracteres'),
})

export type CambioFaseFormData = z.infer<typeof cambioFaseSchema>
