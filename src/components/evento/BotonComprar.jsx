import { BorderBeam } from 'border-beam'
import CtaTalon from './CtaTalon'

/**
 * CTA primario de la compra del detalle: el `CtaTalon` dentro del haz existente (una sola instancia por pantalla).
 * El haz está activo solo si el botón está habilitado y no está confirmando "recién agregado".
 */
function BotonComprar({ tema, ...cta }) {
  const activo = !cta.deshabilitado && !cta.confirmado && !cta.vacio
  return (
    <BorderBeam size="pulse-inner" colorVariant="mono" strength={0.7} theme={tema} active={activo} className="ui-haz ui-haz--cta">
      <CtaTalon {...cta} />
    </BorderBeam>
  )
}

export default BotonComprar
