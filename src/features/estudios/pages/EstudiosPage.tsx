import { useState, useMemo } from 'react'
import { PageHeader } from '@/components/layout/PageHeader'
import {
  BarraPestanas, PISTA_PESTANAS, Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs'
import { LlenadoEstudioTab } from '../components/LlenadoEstudioTab'
import { CapturaRapidaEstudiosTab } from '../components/CapturaRapidaEstudiosTab'
import { TiposEstudioTab } from '../components/TiposEstudioTab'
import { CargaMasivaTab } from '../components/CargaMasivaTab'
import { CargaDexaTab } from '../components/CargaDexaTab'
import { useAuthStore } from '@/stores/authStore'

export default function EstudiosPage() {
  const hasPermiso = useAuthStore((s) => s.hasPermiso)
  const puedeLlenado = hasPermiso('ESTUDIOS_LLENADO_ACCEDER')
  const puedeCatalogo = hasPermiso('ESTUDIOS_CATALOGO_ACCEDER')
  const puedeCargaMasiva = hasPermiso('ESTUDIOS_CARGA_MASIVA')

  const tabs = useMemo(() => {
    const t: Array<{ value: string; label: string }> = []
    if (puedeLlenado) t.push({ value: 'llenado', label: 'Llenado' })
    if (puedeLlenado) t.push({ value: 'captura-rapida', label: 'Captura rápida' })
    if (puedeCatalogo) t.push({ value: 'catalogos', label: 'Cat. Estudios' })
    if (puedeCargaMasiva) t.push({ value: 'carga-masiva', label: 'Carga masiva' })
    if (puedeCargaMasiva) t.push({ value: 'carga-dexa', label: 'DEXA' })
    return t
  }, [puedeLlenado, puedeCatalogo, puedeCargaMasiva])

  const [activeTab, setActiveTab] = useState<string>(tabs[0]?.value ?? 'llenado')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Estudios médicos"
        subtitle="Registro y gestión de estudios médicos especializados por participante."
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        {/* El numero de columnas va en style y no en una clase de Tailwind:
            `grid-cols-${n}` se construye al vuelo, Tailwind no puede verlo al
            escanear el codigo y la clase nunca llega al CSS. Con dos pestanas
            colaba de casualidad; con tres la barra se descuadra. */}
        {tabs.length > 1 && (
          <BarraPestanas>
          <TabsList className={PISTA_PESTANAS}>
            {tabs.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>
            ))}
          </TabsList>
          </BarraPestanas>
        )}

        {puedeLlenado && (
          <TabsContent value="llenado" className="space-y-4">
            <LlenadoEstudioTab />
          </TabsContent>
        )}

        {puedeLlenado && (
          <TabsContent value="captura-rapida" className="space-y-4">
            <CapturaRapidaEstudiosTab />
          </TabsContent>
        )}

        {puedeCatalogo && (
          <TabsContent value="catalogos" className="space-y-4">
            <TiposEstudioTab />
          </TabsContent>
        )}

        {puedeCargaMasiva && (
          <TabsContent value="carga-masiva" className="space-y-4">
            <CargaMasivaTab />
          </TabsContent>
        )}

        {puedeCargaMasiva && (
          <TabsContent value="carga-dexa" className="space-y-4">
            <CargaDexaTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
