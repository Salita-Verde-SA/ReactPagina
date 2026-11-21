import { BorderBeam } from 'border-beam'
import { useBusqueda } from '../../context/BusquedaContext'
import { useEsperaLarga } from '../../hooks/useEsperaLarga'
import { usePrefiereMenosMovimiento } from '../../hooks/usePrefiereMenosMovimiento'
import { useTemaActual } from '../../hooks/useTemaActual'
import Buscador from './Buscador'
import BuscadorUniversal from './BuscadorUniversal'

/**
 * Buscador con un haz de luz (`BorderBeam` tipo `line`) que solo aparece si la búsqueda tarda más de 2 s
 * y no hay preferencia de movimiento reducido. El efecto es decorativo: el estado real va en `aria-busy`
 * y en un aviso `aria-live`. Con `universal` el campo es el combobox de búsqueda unificada del header.
 */
function BuscadorConHaz({ universal = false, ...props }) {
  const { buscando } = useBusqueda()
  const espera = useEsperaLarga(buscando)
  const reducido = usePrefiereMenosMovimiento()
  const tema = useTemaActual()
  const activo = espera && !reducido
  const Campo = universal ? BuscadorUniversal : Buscador

  return (
    <div className="ui-haz-buscador">
      <BorderBeam size="line" colorVariant="colorful" strength={0.8} theme={tema} active={activo} className="ui-haz">
        <Campo {...props} aria-busy={espera ? 'true' : undefined} />
      </BorderBeam>
      <span className="solo-lectores" aria-live="polite">
        {espera ? 'Buscando…' : ''}
      </span>
    </div>
  )
}

export default BuscadorConHaz
