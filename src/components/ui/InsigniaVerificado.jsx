import { MetalBadge } from 'metal-fx'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { useSistemaClaro } from '../../hooks/useSistemaClaro'
import { useTemaActual } from '../../hooks/useTemaActual'
import Insignia from './Insignia'

/**
 * Insignia "Lugar verificado". En tema oscuro y con movimiento normal usa el metal líquido de `metal-fx`
 * (solo tiene la prop `children`: sin `theme` ni `paused`). En claro, con movimiento reducido o con el
 * sistema en modo claro, la insignia estática con tokens.
 */
function InsigniaVerificado() {
  const reducido = usePrefiereMenosMovimiento()
  const tema = useTemaActual()
  const sistemaClaro = useSistemaClaro()
  // MetalBadge sigue prefers-color-scheme (no acepta `theme`): con el sistema en claro tomaría el ajuste claro.
  if (tema === 'dark' && !reducido && !sistemaClaro) return (
      <span className="ui-verificado-metal">
        {/* MetalBadge tiene un tamaño fijo pensado para textos cortos ("New", "Pro"): solo lleva la marca */}
        <MetalBadge>✓</MetalBadge>
        <span>Lugar verificado</span>
      </span>
    )
  return <Insignia variante="verificado">Lugar verificado</Insignia>
}

export default InsigniaVerificado
