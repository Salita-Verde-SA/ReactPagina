import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useDialogo } from '../../hooks/useDialogo'
import { useEsMovil } from '../../hooks/useEsMovil'
import BotonCircular from './BotonCircular'
import '../../css/ui/filtrosMovil.css'

/**
 * Hoja de vidrio con título y contenido libre: inferior en móvil, diálogo centrado desde 768 px (mismas clases que
 * `HojaFiltros`). Foco atrapado, Escape y clic en el fondo cierran, y el foco vuelve a quien la abrió.
 */
function HojaDialogo({ titulo, onCerrar, children }) {
  const movil = useEsMovil()
  const ref = useDialogo(true, onCerrar)

  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = ''
    }
  }, [])

  return createPortal(
    <div
      className={`ui-hoja__fondo${movil ? '' : ' ui-hoja__fondo--centrada'}`}
      onClick={(e) => e.target === e.currentTarget && onCerrar()}
    >
      <div ref={ref} role="dialog" aria-modal="true" aria-label={titulo} className={`ui-hoja ui-vidrio${movil ? '' : ' ui-hoja--centrada'}`}>
        <div className="ui-hoja__cabecera">
          <h2>{titulo}</h2>
          <BotonCircular etiqueta={`Cerrar ${titulo.toLowerCase()}`} icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
        </div>
        <div className="ui-hoja__cuerpo">{children}</div>
      </div>
    </div>,
    document.body
  )
}

export default HojaDialogo
