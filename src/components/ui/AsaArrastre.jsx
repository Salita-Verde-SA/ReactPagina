import Icono from './Icono'
import '../../css/ui/reordenar.css'

/**
 * Asa "⋮⋮" para reordenar una fila arrastrando (o con el teclado: Espacio toma, flechas mueven, Espacio suelta, Escape
 * cancela). Recibe las props de `useReordenable().propsAsa(i)`. Área de toque de 44 px, foco visible, `aria-label` obligatorio.
 */
function AsaArrastre({ etiqueta, className = '', ...resto }) {
  if (!etiqueta && import.meta.env.DEV) console.warn('AsaArrastre: falta la prop "etiqueta"')
  return (
    <button type="button" className={`ui-asa ${className}`.trim()} aria-label={etiqueta} {...resto}>
      <Icono nombre="arrastrar" />
    </button>
  )
}

export default AsaArrastre
