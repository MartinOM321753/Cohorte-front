# Diseño del sistema por fases

Documento de diseño para introducir el concepto de **fase** en el sistema IMSS Cohorte. Está pensado para cerrar contrato con backend antes de implementar. Hoy el sistema vive hardcoded en F4; esto lo convierte en un sistema plurifase que puede cargar históricos (F1, F2, F3) y seguir creciendo (F5, F6…).

---

## 1. Decisiones acordadas

| Tema | Decisión |
|---|---|
| Modelo de fase | **Catálogo editable** (entidad con metadatos, no enum) |
| Edición de fase del participante | **Inmutable salvo administrador**, con bitácora |
| Alcance de la fase activa | **Global** al sistema (todas las sedes avanzan juntas) |
| Analítica | **Comparación lado a lado** (varias fases como series del mismo gráfico) |
| Protocolos retroactivos | **Reconstruir en el catálogo**, marcados con su fase y `activo=false` |
| Migración | Participantes existentes → **F1** · Muestras, estudios, resultados existentes → **F4** |

---

## 2. Modelo de datos

### 2.1 Entidad `Fase` (nuevo catálogo)

```ts
interface Fase {
  id: number
  uuid: string
  codigo: string          // "F1", "F2", "F3", "F4", "F5"...
  nombre: string          // "Fase 1 - Reclutamiento original"
  descripcion?: string
  orden: number           // orden de presentación
  fechaInicio?: string    // ISO date, orientativa para históricos
  fechaFin?: string       // ISO date, null si es la fase en curso
  activa: boolean         // la fase "actual" del sistema. Único registro con true.
  fechaRegistro: string
  fechaActualizacion: string
}
```

Restricciones:

- `codigo` único en toda la tabla.
- Exactamente **un** registro con `activa=true` en todo momento (constraint a nivel de aplicación / trigger).
- Soft-delete: no se eliminan fases, se dejan inactivas.

### 2.2 Campos agregados a entidades existentes

| Entidad | Campo nuevo | Semántica |
|---|---|---|
| `Paciente` | `idFaseIngreso: number` (not null) | Fase en la que el participante entró al estudio. Inmutable salvo admin. |
| `Muestra` | `idFase: number` (not null) | Fase en la que se recolectó la muestra. |
| `EstudioMedico` | `idFase: number` (not null) | Fase en la que se realizó el estudio. |
| `ResultadoExamen` | `idFase: number` (not null) | Fase a la que pertenece el resultado. |
| `Protocolo` | `idFase: number` (not null) | Fase a la que pertenece el recetario. |
| `Cita` | `idFase: number` (not null) | Útil para reportes. |

**Derivadas (no llevan campo propio)**:

- Lotes, alícuotas y muestras hijas → heredan la fase de la muestra padre.
- Resultados de estudios médicos → heredan la fase del `EstudioMedico` padre.

### 2.3 DTOs

Cada DTO de request/response relevante incorpora:

```ts
// Request DTOs: campo opcional; si se omite, backend usa la fase activa.
idFase?: number

// Response DTOs: campo poblado siempre, con objeto resumen.
fase: { id: number; codigo: string; nombre: string }
```

Casos puntuales:

- `PacienteRequestDTO` → `idFaseIngreso?: number`, con mismo default.
- `PacienteResumenDTO` → incluir `faseIngreso: { codigo, nombre }`.
- `MuestraDetalleDTO`, `EstudioListDTO`, `EstudioMedico`, `ResultadoExamen`, `Protocolo` → incluir objeto `fase`.

---

## 3. Comportamiento del sistema

### 3.1 Fase activa del sistema

- Un único registro en `Fase` con `activa=true`.
- Default para **toda captura nueva** que no especifique `idFase`.
- Cambiarla es una operación administrativa (ver endpoints).
- No se puede desactivar sin activar otra (constraint).

### 3.2 Asignación de la fase al capturar

| Escenario | Regla |
|---|---|
| Captura diaria normal | El backend asigna la fase activa automáticamente si el request no manda `idFase`. El frontend ni la muestra. |
| Carga histórica (importador) | El usuario elige explícitamente la fase en la pantalla de importación. El request manda `idFase`. |
| Ingreso manual con override | Solo para usuarios con permiso `FASE_OVERRIDE`. En la UI aparece un selector de fase. |

### 3.3 Edición de la fase

- **Participante** (`idFaseIngreso`): inmutable para usuarios normales. Admin puede corregirla con un endpoint específico que registra en bitácora.
- **Muestra / Estudio / Resultado / Protocolo / Cita** (`idFase`): editable con permiso `FASE_OVERRIDE`. También queda en bitácora.

### 3.4 Prefijo de etiqueta de muestras

Hoy el código tiene el literal `"F4"` en:

- `src/features/biobanco/components/MuestraFormModal.tsx:334` — texto de ayuda `{prefijo}/{folio}/F4`
- `src/features/biobanco/components/ProtocolosTab.tsx:253` — ejemplo `…F4-T{N}`
- `src/features/biobanco/components/EscanearEtiquetaModal.tsx:265` — placeholder `C1/001103/F4`
- `src/features/biobanco/api/biobanco.api.ts:1022` — comentario que menciona el formato

Debe pasar a `{prefijo}/{folio}/{codigoFase}`, donde `codigoFase` viene de la fase de la muestra. **El backend es quien genera la etiqueta**; el frontend solo lo muestra.

Implicación: el prefijo F1/F2/F3 vendrá en etiquetas de muestras históricas y en etiquetas de nuevas alícuotas derivadas de muestras históricas.

### 3.5 Protocolos retroactivos

- Reconstruir cada protocolo histórico como registro en el catálogo `Protocolo` con `idFase` correspondiente y `activo=false`.
- No aparecen en los dropdowns de captura diaria (filtro `activo=true AND idFase = faseActiva.id`).
- Aparecen en la pantalla del importador histórico y en consultas de biobanco al navegar muestras pasadas.

### 3.6 Analítica (gráficas)

- Vista por defecto: multi-serie con una serie por fase (colores distintos por fase, código en la leyenda).
- Filtro multi-select de fases: por default todas; el usuario puede quitar fases que no quiera comparar.
- Las series de fases con `activa=false` se pintan con estilo discreto (línea punteada o color atenuado) para distinguir el histórico del vivo.

---

## 4. Endpoints nuevos en backend

### 4.1 Catálogo de fases

```
GET    /api/fases                     → lista todas (ordenadas por `orden`)
GET    /api/fases/activa              → la fase activa actual
GET    /api/fases/{id}                → detalle
POST   /api/fases                     → crear (admin)
PUT    /api/fases/{id}                → editar nombre/descripcion/fechas (admin)
POST   /api/fases/{id}/activar        → marca ésta como activa, desactiva la anterior (admin, bitácora)
```

### 4.2 Override de fase (admin)

```
PUT    /api/pacientes/{uuid}/fase-ingreso         → cambia faseIngreso, bitácora
PUT    /api/muestras/{uuid}/fase                  → cambia fase de la muestra, bitácora
PUT    /api/estudios/{id}/fase                    → cambia fase del estudio, bitácora
PUT    /api/resultados-examen/{uuid}/fase         → cambia fase del resultado, bitácora
PUT    /api/protocolos/{id}/fase                  → cambia fase del protocolo, bitácora
```

Payload mínimo:

```json
{ "idFase": 3, "motivo": "Corrección de carga histórica" }
```

### 4.3 Filtros en endpoints existentes

Todos los endpoints de listado deben aceptar `idFase` como query param (opcional, multi-valor):

```
GET /api/pacientes?idFase=1,2
GET /api/muestras?idFase=4
GET /api/estudios?idFase=3,4
GET /api/resultados-examen?idFase=1,2,3,4
GET /api/protocolos?idFase=1
```

### 4.4 Analítica

El endpoint que alimenta las gráficas debe:

- Agrupar los puntos por `fase.codigo`.
- Devolver una estructura multi-serie: `{ series: [{ fase: {...}, puntos: [...] }, ...] }`.
- Aceptar filtro `idFase` multi-valor.

---

## 5. Plan de migración de datos

Orden de ejecución (script o Liquibase):

1. **Crear tabla `fase`** con 4 registros:

   | id | codigo | nombre | orden | activa |
   |----|--------|--------|-------|--------|
   | 1 | F1 | Fase 1 – Cohorte original | 1 | false |
   | 2 | F2 | Fase 2 | 2 | false |
   | 3 | F3 | Fase 3 | 3 | false |
   | 4 | F4 | Fase 4 – En curso | 4 | **true** |

2. **Agregar columnas** `idFase`/`idFaseIngreso` a cada entidad, inicialmente nullable.

3. **Poblar los campos**:
   - `paciente.idFaseIngreso = 1` (F1) para **todos** los registros existentes (son participantes reclutados en la cohorte original).
   - `muestra.idFase = 4` (F4) para todas las muestras existentes.
   - `estudio_medico.idFase = 4` (F4) para todos los estudios existentes.
   - `resultado_examen.idFase = 4` (F4) para todos los resultados existentes.
   - `protocolo.idFase = 4` (F4) para todos los protocolos existentes (los actuales son de F4).
   - `cita.idFase = 4` (F4) para todas las citas existentes.

4. **Agregar constraints**: `NOT NULL`, FK a `fase.id`.

5. **Sanity checks post-migración**:
   - `SELECT COUNT(*) FROM paciente WHERE idFaseIngreso IS NULL` → 0.
   - Conteos de registros por fase cuadrados con los esperados.
   - Un solo registro en `fase` con `activa=true`.

6. **Regenerar etiquetas** (opcional, si el formato ya estaba guardado con "F4" literal): dejarlas como están, el prefijo literal es correcto para las muestras ya existentes.

---

## 6. Implicaciones de UI (frontend)

Trabajo del lado frontend que depende de que los endpoints estén listos:

### 6.1 Nuevas pantallas / componentes

- **Configuración → Fases**: pantalla admin con CRUD del catálogo y botón "Activar esta fase".
- **Importador histórico**: pantalla nueva para cargar participantes/muestras/estudios/resultados con selector de fase.
- **Drawer de override de fase**: componente reutilizable para que admin corrija la fase de un registro.

### 6.2 Cambios en pantallas existentes

- **Participantes**: badge con la fase de ingreso en cada fila; filtro de fase en la tabla; detalle del participante muestra "Ingresó en F1" visible.
- **Muestras / Estudios / Resultados**: badge con la fase en cada fila; filtro multi-select de fase.
- **Protocolos**: badge con la fase; filtro de fase; el selector de protocolo en la captura diaria filtra a la fase activa.
- **Analítica**: multi-serie por fase como se describe en 3.6.
- **Biobanco**: al navegar cajas/refrigeradores, mostrar la fase de cada muestra (útil para auditoría visual).

### 6.3 Hardcodes "F4" a eliminar

Listados en §3.4. Reemplazar por lectura de la fase del registro, no de un literal.

### 6.4 Tipos frontend

- Crear `src/features/fases/` (api, hooks, types, components, pages).
- Agregar `Fase`, `FaseRequestDTO` en `src/types/api.ts`.
- Agregar `idFase` / `fase` en todos los DTOs enumerados en §2.3.

---

## 7. Permisos (RBAC)

Nuevos permisos a definir en el backend y reflejar en frontend:

| Permiso | Qué permite |
|---|---|
| `FASES_LEER` | Ver catálogo de fases (todo usuario autenticado) |
| `FASES_GESTIONAR` | Crear/editar fases, activar una fase |
| `FASE_OVERRIDE` | Cambiar la fase de un registro ya creado (participante, muestra, estudio, resultado, protocolo) |
| `IMPORTAR_HISTORICO` | Usar la pantalla de carga histórica (asignar fases distintas a la activa) |

---

## 8. Orden sugerido de implementación

Cuando backend esté listo, el frontend sigue este orden (cada paso entregable por separado):

1. Tipos y API client (`src/types/api.ts`, `src/features/fases/`).
2. Pantalla admin de catálogo de fases.
3. Badge/visualización de fase en listas existentes (solo lectura).
4. Filtros de fase en listas.
5. Cambios en la analítica (multi-serie por fase).
6. Eliminación de los literales "F4" en biobanco.
7. Drawer de override de fase (admin).
8. Pantalla de importador histórico.

---

## 9. Preguntas abiertas para backend

- ¿El cambio de fase activa debe disparar algún trabajo asíncrono (notificaciones, recalcular dashboards, etc.)?
- ¿Se requieren reportes por fase ya existentes que haya que adaptar?
- ¿La bitácora actual puede recibir los eventos nuevos (`FASE_ACTIVADA`, `FASE_OVERRIDE_*`) o requiere nuevos tipos de acción?
- ¿Se quiere un endpoint de "resumen por fase" para dashboards (total participantes, total muestras, etc.)?
- ¿Las etiquetas de muestras futuras cambiarían formato si se cambia la fase activa, o las muestras ya recolectadas conservan su prefijo? (Recomendación: conservar el prefijo tal cual se generó, nunca re-etiquetar.)

---

**Estado del documento**: propuesta inicial para revisión con el equipo de backend. Cualquier cambio acordado se refleja aquí antes de iniciar implementación.
