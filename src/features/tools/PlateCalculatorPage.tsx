import { PageHeader } from '../../ui/PageHeader'
import { PlateCalculator } from './PlateCalculator'

/** Ruta /discos — calculadora a pantalla completa. */
export function PlateCalculatorPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        kicker="Focus · Tools"
        title="Discos"
        subtitle="Calcula cuánto cargar por lado."
      />
      <PlateCalculator />
    </div>
  )
}
