import { useState } from 'react'
import { fototecaTextos } from '../../utils/textos'
import BotonCircular from '../ui/BotonCircular'
import '../../css/paginas/pistaFototeca.css'

const T = fototecaTextos.pista

const clave = (usuarioId) => `pista-fototeca:${usuarioId}`

function estaDescartada(usuarioId) {
  try {
    return window.localStorage.getItem(clave(usuarioId)) === '1'
  } catch {
    return false
  }
}

/**
 * Sugerencia, solo en el perfil propio mientras la Fototeca conserva su nombre por defecto: se puede renombrar. Burbuja
 * de vidrio apagada con cuatro ejemplos (tocar uno la renombra al instante con `onElegir(nombre)`), el texto que abre el
 * cambio de nombre en el lugar (`onEditar`) y una × que la descarta para siempre (localStorage por persona; si el
 * navegador lo bloquea, el descarte vale mientras dure la sesión). Sin animación de entrada.
 */
function PistaFototeca({ usuarioId, onElegir, onEditar }) {
  const [descartada, setDescartada] = useState(() => (usuarioId ? estaDescartada(usuarioId) : true))
  if (!usuarioId || descartada) return null

  const descartar = () => {
    try {
      window.localStorage.setItem(clave(usuarioId), '1')
    } catch {
      // sin almacenamiento: se oculta igual hasta recargar
    }
    setDescartada(true)
  }

  return (
    <div className="perfil-pista">
      <div className="perfil-pista__cuerpo">
        <button type="button" className="perfil-pista__texto" aria-label={T.cambiar} onClick={onEditar}>
          {T.texto}
        </button>
        <ul className="perfil-pista__ejemplos" aria-label={T.ejemplos}>
          {T.nombres.map((nombre) => (
            <li key={nombre}>
              <button type="button" className="perfil-pista__ejemplo" aria-label={T.llamarla(nombre)} onClick={() => onElegir(nombre)}>
                {nombre}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <BotonCircular etiqueta={T.descartar} icono="cerrar" tamanio="sm" className="ui-circular--plano perfil-pista__cerrar" onClick={descartar} />
    </div>
  )
}

export default PistaFototeca
