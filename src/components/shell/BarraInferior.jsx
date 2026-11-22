import { useEffect } from 'react'
import { NavLink, useMatch } from 'react-router-dom'
import Icono from '../ui/Icono'
import { etiquetaCarrito } from './etiquetasHeader'
import { useNoLeidosChat } from '../../hooks/useNoLeidosChat'
import { etiquetaNoLeidos, textoContador } from '../../utils/chat'

/** Alto de la barra + zona segura: lo publican FAB, avisos y página como `--barra-inferior`. */
const ALTO = 'calc(52px + env(safe-area-inset-bottom, 0px))'

function Avatar({ foto }) {
  return foto ? <img className="ui-avatar" src={foto} alt="" /> : <span className="ui-avatar ui-avatar--vacio" aria-hidden="true" />
}

/**
 * Barra inferior fija del celular (< 768 px, con sesión): buscar, chat, carrito y perfil (4 columnas iguales).
 * Buscar abre el campo dentro del header (`buscando` = activo). El carrito siempre está
 * (con contador si hay entradas); el avatar lleva a /perfil. No se oculta al desplazarse.
 */
function BarraInferior({ foto, cantidadCarrito, onCerrar, buscando, onBuscar, buscarRef }) {
  // Dentro de un hilo de chat la barra se oculta: el compositor ocupa el borde inferior (D9 del change chat)
  const enHilo = Boolean(useMatch('/mensajes/:id'))
  const mensajesSinLeer = useNoLeidosChat(true)
  useEffect(() => {
    if (enHilo) return undefined
    const raiz = document.documentElement
    raiz.style.setProperty('--barra-inferior', ALTO)
    return () => raiz.style.removeProperty('--barra-inferior')
  }, [enHilo])

  if (enHilo) return null
  const clase = ({ isActive }) => `ui-barra-inferior__item${isActive ? ' ui-barra-inferior__item--activo' : ''}`
  return (
    <nav className="ui-barra-inferior" aria-label="Barra inferior">
      <button
        type="button"
        ref={buscarRef}
        className={`ui-barra-inferior__item${buscando ? ' ui-barra-inferior__item--activo' : ''}`}
        aria-label="Buscar"
        aria-expanded={buscando}
        onClick={onBuscar}
      >
        <Icono nombre="buscar" />
      </button>
      <NavLink to="/mensajes" className={clase} aria-label={etiquetaNoLeidos(mensajesSinLeer)} onClick={onCerrar}>
        <Icono nombre="enviar" />
        {mensajesSinLeer > 0 && (
          <span className="ui-contador" aria-hidden="true">
            {textoContador(mensajesSinLeer)}
          </span>
        )}
      </NavLink>
      <NavLink to="/carrito" className={clase} aria-label={etiquetaCarrito(cantidadCarrito)} onClick={onCerrar}>
        <Icono nombre="carrito" />
        {cantidadCarrito > 0 && (
          <span className="ui-contador" aria-hidden="true">
            {cantidadCarrito > 99 ? '99+' : cantidadCarrito}
          </span>
        )}
      </NavLink>
      {/* El avatar lleva al perfil; el menú de cuenta se abre desde la hamburguesa del header en /perfil */}
      <NavLink to="/perfil" end id="usuario" className={(p) => `${clase(p)} ui-barra-inferior__perfil`} aria-label="Tu perfil" onClick={onCerrar}>
        <span className="ui-header__avatar">
          <Avatar foto={foto} />
          {/* Presencia propia: mientras haya sesión, siempre en línea */}
          <span className="ui-avatar__estado ui-avatar__estado--en-linea" aria-hidden="true" />
        </span>
        <span className="solo-lectores">En línea</span>
      </NavLink>
    </nav>
  )
}

export default BarraInferior
