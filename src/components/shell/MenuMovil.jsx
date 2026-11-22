import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import BotonCircular from '../ui/BotonCircular'
import Switch from '../ui/Switch'
import SelectorLocalidad from './SelectorLocalidad'
import { enlacesCuenta } from './enlacesCuenta'

/**
 * Menú móvil de vidrio (panel que baja bajo el header). Va en un portal: el backdrop-filter del header
 * crearía un contenedor para `position: fixed`.
 */
function MenuMovil({ usuario, isDarkMode, toggleTheme, localidad, onCerrar, onLogout }) {
  const enlaces = [
    { to: '/', texto: 'Inicio' },
    { to: '/amigos', texto: 'Amigos' },
    { to: '/carrito', texto: 'Carrito' },
    // Perfil no va: el avatar de la barra inferior ya lleva al perfil
    ...enlacesCuenta(usuario).filter(({ to }) => to !== '/perfil'),
  ]
  return createPortal(
    <div className="ui-menu-movil__fondo" onClick={(e) => e.target === e.currentTarget && onCerrar()}>
      <div role="dialog" aria-modal="true" aria-label="Menú" className="ui-menu-movil ui-vidrio-menu">
        <div className="ui-menu-movil__cabecera">
          <SelectorLocalidad {...localidad} />
          <BotonCircular etiqueta="Cerrar menú" icono="cerrar" tamanio="sm" className="ui-circular--plano" onClick={onCerrar} />
        </div>
        <nav aria-label="Principal">
          {enlaces.map(({ to, texto }) => (
            <Link key={to} to={to} onClick={onCerrar}>
              {texto}
            </Link>
          ))}
        </nav>
        <div className="ui-menu-fila">
          <span>Tema claro</span>
          <Switch marcado={!isDarkMode} onCambio={toggleTheme} etiqueta="Tema claro" />
        </div>
        <button type="button" className="ui-menu-movil__salir" onClick={onLogout}>
          Cerrar sesión
        </button>
      </div>
    </div>,
    document.body
  )
}

export default MenuMovil
