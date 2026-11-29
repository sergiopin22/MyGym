import { useTheme } from '../../context/ThemeProvider'
import { PageHeader } from '../../ui/PageHeader'
import { PlateCalculator } from './PlateCalculator'

/** Ruta /discos — calculadora a pantalla completa. */
export function PlateCalculatorPage() {
  const { uiLayout } = useTheme()
  const cinematic = uiLayout === 'cinematic'

  return (
    <div
      className={
        cinematic ? 'b-plates-page b-plates-page--fill' : 'space-y-4'
      }
    >
      {cinematic ? null : (
        <PageHeader
          kicker="Focus · Tools"
          title="Discos"
          subtitle="Calcula cuánto cargar por lado."
        />
      )}
      <PlateCalculator />
    </div>
  )
}
