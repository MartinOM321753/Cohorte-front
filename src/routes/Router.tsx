import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Suspense, lazy } from 'react'
import { ProtectedRoute } from '@/components/routes/ProtectedRoute'
import { AppLayout } from '@/components/layout/AppLayout'
import LoginPage from '@/features/auth/pages/LoginPage'
import ForgotPasswordPage from '@/features/auth/pages/ForgotPasswordPage'
import ResetPasswordPage from '@/features/auth/pages/ResetPasswordPage'
import CambiarContrasenaPage from '@/features/auth/pages/CambiarContrasenaPage'
import { Spinner } from '@/components/ui/spinner'
import { useAuthStore } from '@/stores/authStore'

const LandingPage = lazy(() => import('@/features/landing/pages/LandingPage'))

// Lazy load pages
const DashboardPage         = lazy(() => import('@/features/dashboard/pages/DashboardPage'))
const ExpedientePacientePage= lazy(() => import('@/features/pacientes/pages/ExpedientePacientePage'))
const PacientesPage    = lazy(() => import('@/features/pacientes/pages/PacientesPage'))
const EstudiosPage     = lazy(() => import('@/features/estudios/pages/EstudiosPage'))
const CuestionariosPage = lazy(() => import('@/features/cuestionarios/pages/CuestionariosPage'))
const MisCuestionariosPage = lazy(() => import('@/features/cuestionarios/pages/MisCuestionariosPage'))
const ExamenesPage     = lazy(() => import('@/features/examenes/pages/ExamenesPage'))
const BiobancoPage     = lazy(() => import('@/features/biobanco/pages/BiobancoPage'))
const CatalogosPage    = lazy(() => import('@/features/catalogos/pages/CatalogosPage'))
const ConfiguracionPage= lazy(() => import('@/features/configuracion/pages/ConfiguracionPage'))
const ConfiguracionCitasPage = lazy(() => import('@/features/configuracion/pages/ConfiguracionCitasPage'))
const ConfiguracionEtiquetasPage = lazy(() => import('@/features/configuracion/pages/ConfiguracionEtiquetasPage'))
const ConfiguracionEtiquetasLibresPage = lazy(() => import('@/features/configuracion/pages/ConfiguracionEtiquetasLibresPage'))
const ConfiguracionFoliosPage = lazy(() => import('@/features/configuracion/pages/ConfiguracionFoliosPage'))
const ConfiguracionDocumentosPage = lazy(() => import('@/features/configuracion/pages/ConfiguracionDocumentosPage'))
const ConfiguracionSolicitudesPage = lazy(() => import('@/features/configuracion/pages/ConfiguracionSolicitudesPage'))
const CitasPage        = lazy(() => import('@/features/citas/pages/CitasPage'))
const UsuariosPage     = lazy(() => import('@/features/usuarios/pages/UsuariosPage'))
const InstitucionesPage= lazy(() => import('@/features/instituciones/pages/InstitucionesPage'))
const FasesPage        = lazy(() => import('@/features/fases/pages/FasesPage'))
const ImportarHistoricoPage = lazy(() => import('@/features/fases/pages/ImportarHistoricoPage'))
const PerfilPage       = lazy(() => import('@/features/perfil/pages/PerfilPage'))
const BitacoraAccesosPage  = lazy(() => import('@/features/bitacora/pages/BitacoraAccesosPage'))
const BitacoraAccionesPage = lazy(() => import('@/features/bitacora/pages/BitacoraAccionesPage'))
const CoberturaPage    = lazy(() => import('@/features/cobertura/pages/CoberturaPage'))
const DocumentoViewPage = lazy(() => import('@/features/documentos/pages/DocumentoViewPage'))
const PermisosPage     = lazy(() => import('@/features/permisos/pages/PermisosPage'))
const ReportesPage     = lazy(() => import('@/features/reportes/pages/ReportesPage'))
const EnvioReportesPage = lazy(() => import('@/features/envio-reportes/pages/EnvioReportesPage'))
const AnalisisPage     = lazy(() => import('@/features/analisis/pages/AnalisisPage'))
const DocumentosPublicosPage = lazy(() => import('@/features/documentos-publicos/pages/DocumentosPublicosPage'))
const WhatsAppBotPage  = lazy(() => import('@/features/whatsapp-bot/pages/WhatsAppBotPage'))
const UnauthorizedPage = lazy(() => import('@/features/errors/pages/UnauthorizedPage'))
const NotFoundPage     = lazy(() => import('@/features/errors/pages/NotFoundPage'))

import { permisosFor, resolveHomeRoute } from '@/config/featurePermisos'

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <Spinner className="h-8 w-8" />
    </div>
  )
}

/** Strips trailing slash; if no slash to strip → 404 */
function TrailingSlashOr404() {
  const { pathname, search, hash } = useLocation()
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return <Navigate to={pathname.slice(0, -1) + search + hash} replace />
  }
  return <Navigate to="/404" replace />
}

/** Redirects to the correct home based on permissions after successful auth */
function PermisoBasedHome() {
  const { hasPermiso } = useAuthStore()
  return <Navigate to={resolveHomeRoute(hasPermiso)} replace />
}

export function AppRouter() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        {/* Public routes */}
        <Route
          path="/"
          element={
            <Suspense fallback={<LoadingFallback />}>
              <LandingPage />
            </Suspense>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/404" element={<NotFoundPage />} />
        <Route
          path="/documentos-publicos/:idInstitucion"
          element={
            <Suspense fallback={<LoadingFallback />}>
              <DocumentosPublicosPage />
            </Suspense>
          }
        />

        {/* Password change — requires auth but outside AppLayout */}
        <Route
          path="/cambiar-contrasena"
          element={
            <ProtectedRoute>
              <CambiarContrasenaPage />
            </ProtectedRoute>
          }
        />

        {/* Visualización de documento por etiqueta (escaneo QR/barcode) — fuera de AppLayout */}
        <Route
          path="/documento"
          element={
            <ProtectedRoute requiredPermiso="DOCUMENTOS_DESCARGAR">
              <Suspense fallback={<LoadingFallback />}>
                <DocumentoViewPage />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Protected routes with layout */}
        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          {/* Post-login → permission-aware redirect */}
          <Route path="/home" element={<PermisoBasedHome />} />

          {/* ── Clinical / admin routes ── */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('dashboard')}>
                <Suspense fallback={<LoadingFallback />}>
                  <DashboardPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/pacientes"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('pacientes')}>
                <Suspense fallback={<LoadingFallback />}>
                  <PacientesPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          {/* Expediente 360 — accesible si puede ver expediente */}
          <Route
            path="/pacientes/expediente"
            element={
              <ProtectedRoute requiredPermiso="EXPEDIENTE_VER">
                <Suspense fallback={<LoadingFallback />}>
                  <ExpedientePacientePage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/estudios"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('estudios')}>
                <Suspense fallback={<LoadingFallback />}>
                  <EstudiosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/examenes"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('examenes')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ExamenesPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/analisis"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('analisis')}>
                <Suspense fallback={<LoadingFallback />}>
                  <AnalisisPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/cuestionarios"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('cuestionarios')}>
                <Suspense fallback={<LoadingFallback />}>
                  <CuestionariosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          {/* La pantalla del propio participante. Ruta aparte y no un tab de la de
              arriba: el permiso es otro y el contenido tambien — aqui no hay catalogo
              ni cargas, solo sus cuestionarios. */}
          <Route
            path="/mis-cuestionarios"
            element={
              <ProtectedRoute
                requiredPermiso={permisosFor('misCuestionarios')}
                soloParticipantes
              >
                <Suspense fallback={<LoadingFallback />}>
                  <MisCuestionariosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/biobanco/*"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('biobanco')}>
                <Suspense fallback={<LoadingFallback />}>
                  <BiobancoPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/citas"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('citas')}>
                <Suspense fallback={<LoadingFallback />}>
                  <CitasPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/cobertura"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('cobertura')}>
                <Suspense fallback={<LoadingFallback />}>
                  <CoberturaPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/catalogos"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <ProtectedRoute requiredPermiso={permisosFor('catalogos')}>
                  <Suspense fallback={<LoadingFallback />}>
                    <CatalogosPage />
                  </Suspense>
                </ProtectedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/citas"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionCitasPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/etiquetas"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionEtiquetasPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/etiquetas-libres"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionEtiquetasLibresPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/folios"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionFoliosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/documentos"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionDocumentosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/solicitudes"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ConfiguracionSolicitudesPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reportes"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('reportes')}>
                <Suspense fallback={<LoadingFallback />}>
                  <ReportesPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/envio-reportes"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('envioReportes')}>
                <Suspense fallback={<LoadingFallback />}>
                  <EnvioReportesPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('usuarios')}>
                <Suspense fallback={<LoadingFallback />}>
                  <UsuariosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/instituciones"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('instituciones')}>
                <Suspense fallback={<LoadingFallback />}>
                  <InstitucionesPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/fases"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <ProtectedRoute requiredPermiso={permisosFor('fases')}>
                  <Suspense fallback={<LoadingFallback />}>
                    <FasesPage />
                  </Suspense>
                </ProtectedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/importar-historico"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <ProtectedRoute requiredPermiso={permisosFor('importarHistorico')}>
                  <Suspense fallback={<LoadingFallback />}>
                    <ImportarHistoricoPage />
                  </Suspense>
                </ProtectedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/perfil"
            element={
              <Suspense fallback={<LoadingFallback />}>
                <PerfilPage />
              </Suspense>
            }
          />
          <Route
            path="/permisos"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('permisos')}>
                <Suspense fallback={<LoadingFallback />}>
                  <PermisosPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/whatsapp-bot"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('whatsappBot')}>
                <Suspense fallback={<LoadingFallback />}>
                  <WhatsAppBotPage />
                </Suspense>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/bitacora/accesos"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <ProtectedRoute requiredPermiso={permisosFor('bitacoraAccesos')}>
                  <Suspense fallback={<LoadingFallback />}>
                    <BitacoraAccesosPage />
                  </Suspense>
                </ProtectedRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/configuracion/bitacora/acciones"
            element={
              <ProtectedRoute requiredPermiso={permisosFor('configuracion')}>
                <ProtectedRoute requiredPermiso={permisosFor('bitacoraAcciones')}>
                  <Suspense fallback={<LoadingFallback />}>
                    <BitacoraAccionesPage />
                  </Suspense>
                </ProtectedRoute>
              </ProtectedRoute>
            }
          />
        </Route>

        {/* /landing* → landing is internal, redirect to root */}
        <Route path="/landing/*" element={<Navigate to="/" replace />} />
        <Route path="/landing" element={<Navigate to="/" replace />} />

        {/* Catch all — strip trailing slash first, else 404 */}
        <Route path="*" element={<TrailingSlashOr404 />} />
      </Routes>
    </Router>
  )
}
