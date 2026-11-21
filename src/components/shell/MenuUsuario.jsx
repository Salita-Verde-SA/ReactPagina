import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Switch from '../ui/Switch'
import { enlacesCuenta } from './enlacesCuenta'

/**
 * Desplegable de vidrio del avatar (escritorio): cuenta, tema y cerrar sesión.
 * Va en un portal con `position: fixed` bajo el avatar (`anclaRef`): el header tiene backdrop-filter y,
 * dentro de él, el desenfoque del menú no vería el contenido de la página.
 */
function MenuUsuario({ usuario, isDarkMode, toggleTheme, onCerrar, onLogout, anclaRef, menuRef }) {
  const [posicion, setPosicion] = useState(null)

  useLayoutEffect(() => {
    const medir = () => {
      const r = anclaRef?.current?.getBoundingClientRect()
      if (r) setPosicion({ top: r.bottom + 8, right: window.innerWidth - r.right })
    }
    medir()
    window.addEventListener('resize', medir)
    return () => window.removeEventListener('resize', medir)
  }, [anclaRef])

  return createPortal(
    <div ref={menuRef} role="menu" aria-label="Cuenta" className="ui-menu-usuario ui-vidrio-menu" style={posicion ?? undefined}>
      {enlacesCuenta(usuario).map(({ to, texto }) => (
        <Link key={to} to={to} role="menuitem" onClick={onCerrar}>
          {texto}
        </Link>
      ))}
      <Link to="/carrito" role="menuitem" onClick={onCerrar}>
        Mis planes y carrito
      </Link>
      <div role="none" className="ui-menu-fila">
        <span>Tema claro</span>
        <Switch marcado={!isDarkMode} onCambio={toggleTheme} etiqueta="Tema claro" />
      </div>
      <button type="button" role="menuitem" onClick={onLogout}>
        Cerrar sesión
      </button>
    </div>,
    document.body,
  )
}

export default MenuUsuario
