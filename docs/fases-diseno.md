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

**Efectos secundarios al activar una nueva fase** (confirmado):

1. **Refrescar dashboards / analítica**: invalidar cachés de agregaciones y disparar recálculo de los endpoints `/dashboard/*` y `/analisis/*` para que incluyan la nueva fase.
2. **Notificación interna** a los servicios suscritos (p. ej. reportes programados, exportadores) para que ajusten su fase por defecto.
3. **Aviso a usuarios**: enviar notificación (correo y/o push según infraestructura disponible) a todos los usuarios activos, informando el cambio de fase. Útil para coordinar al equipo clínico y de laboratorio.

Backend debe dejar esto en una operación transaccional: si cualquiera de los tres pasos falla, la activación se revierte y queda registrado en bitácora.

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

**Regla confirmada**: la etiqueta se fija al momento de rotular la muestra y es inmutable. Si mañana se activa F5, las muestras recolectadas en F4 conservan `/F4` para siempre; nunca se re-etiqueta físicamente. El campo `idFase` de la muestra sí puede cambiarse por admin (con bitácora), pero la cadena de etiqueta impresa no se regenera. Esto protege la trazabilidad física y evita reimprimir rótulos pegados en tubos.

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

### 4.5 Resumen por fase (nuevo)

Endpoint dedicado para dashboards:

```
GET /api/fases/resumen
```

Devuelve una fila por fase con los conteos agregados listos para consumo del dashboard:

```json
{
  "data": [
    {
      "fase": { "id": 1, "codigo": "F1", "nombre": "..." },
      "participantesIngresados": 1240,
      "muestrasRecolectadas": 0,
      "estudiosRealizados": 0,
      "resultadosExamenes": 0,
      "protocolosUsados": 3
    },
    {
      "fase": { "id": 4, "codigo": "F4", "nombre": "..." },
      "participantesIngresados": 0,
      "muestrasRecolectadas": 5230,
      "estudiosRealizados": 1105,
      "resultadosExamenes": 4890,
      "protocolosUsados": 7
    }
  ]
}
```

Alternativa por una sola fase: `GET /api/fases/{id}/resumen`.

Este endpoint es **requisito** del dashboard multi-fase; no reutilizar listados con `?idFase` + conteos en frontend (sería N+1 peticiones y sumas duplicadas).

### 4.6 Filtro `idFase` en endpoints agregados existentes

Los endpoints de dashboard y analítica que ya existen (ver §6.2 para el inventario completo) deben aceptar `idFase` como query param multi-valor y, cuando aplique, agrupar su respuesta por fase. Para los dashboards globales (`/dashboard/stats`, `/dashboard/examenes-calidad`, `/dashboard/biobanco-ocupacion`, etc.), el default sin `idFase` es la **fase activa**, no todas las fases — así el usuario que no toca filtro sigue viendo el estado actual del sistema.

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

#### Inventario de endpoints/pantallas agregadas existentes que hay que adaptar

Resultado del barrido del código (`src/features/dashboard`, `src/features/analisis`, `src/features/reportes`):

**Dashboard** (`src/features/dashboard/hooks/useDashboard.ts`):

| Endpoint | Pantalla / componente | Qué requiere |
|---|---|---|
| `GET /dashboard/stats` | `DashboardPage` tarjetas de totales | Aceptar `?idFase=`; default = fase activa |
| `GET /dashboard/agenda-hoy` | Agenda del día | Solo mostrar fase como badge; sin filtro |
| `GET /dashboard/somatometria-global` | Gráfica longitudinal de somatometría | Agrupar por fase, estructura multi-serie |
| `GET /dashboard/examenes-global` | Gráfica longitudinal de exámenes | Agrupar por fase, estructura multi-serie |
| `GET /dashboard/examenes-calidad` | Tarjeta enRango/fueraDeRango | Aceptar `?idFase=`; default = fase activa |
| `GET /dashboard/biobanco-ocupacion` | Ocupación de refrigeradores | Aceptar `?idFase=`; sumar por fase |
| `GET /dashboard/biobanco-cajas` | Ocupación por caja | Aceptar `?idFase=` |

**Analítica** (`src/features/analisis/hooks/useAnalisis.ts`):

| Endpoint | Pantalla / componente | Qué requiere |
|---|---|---|
| `GET /analisis/instituciones` | Filtros panel | Sin cambios |
| `GET /analisis/metricas` | Filtros panel | Sin cambios |
| `POST /analisis/agregado` | `VistaSerie` | Agrupar por fase, multi-serie |
| `POST /analisis/correlacion` | `VistaCorrelacion` | Permitir filtro `idFase` y color por fase |
| `POST /analisis/dispersion-temporal` | `VistaDispersionTemporal` | Permitir filtro `idFase` y color por fase |
| `POST /analisis/exportar`, `/exportar-crudo` | Exportación | Incluir columna `fase` en el export |
| `GET /analisis/vistas`, `POST /analisis/vistas` | Vistas guardadas | El modelo de vista incluye el filtro de fase persistido |

**Reportes** (`src/features/reportes/`):

El editor de reportes/plantillas (`ReportesPage`, `EditorPlantilla`, `EditorFormula`, `InsertarDatoEnCelda`) no agrega datos por sí mismo, pero sí referencia datos de participantes y resultados. Requiere:

- Al insertar un dato en una celda (`InsertarDatoEnCelda`), permitir filtrar por fase si el reporte es específico de una.
- Al emitir el reporte (`EmitirReporteDialog`), la plantilla puede declarar una fase objetivo.
- Las fórmulas (`FormulasPanel`) que agregan resultados deben admitir el parámetro de fase.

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

## 9. Pendientes por responder desde backend

Las demás preguntas abiertas quedaron resueltas y reflejadas arriba. Lo único que **sigue abierto** y bloquea cerrar el contrato:

- **Bitácora**: ¿la tabla de bitácora actual admite registrar eventos genéricos (acción + payload libre) y ya acepta nuevos códigos como `FASE_ACTIVADA`, `FASE_OVERRIDE_PACIENTE`, `FASE_OVERRIDE_MUESTRA`, `FASE_OVERRIDE_ESTUDIO`, `FASE_OVERRIDE_RESULTADO`, `FASE_OVERRIDE_PROTOCOLO`? ¿O hay un catálogo cerrado que requiere alta explícita de tipos de acción antes de poder usarlos?

Si la respuesta es "catálogo cerrado", backend debe dar de alta esos códigos en la misma migración que crea la tabla `fase`.

---

**Estado del documento**: diseño cerrado del lado producto/frontend; único pendiente es confirmar el mecanismo de bitácora con backend.
