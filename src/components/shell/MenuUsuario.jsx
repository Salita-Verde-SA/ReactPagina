import { Link } from 'react-router-dom'
import Switch from '../ui/Switch'
import { enlacesCuenta } from './enlacesCuenta'

/** Desplegable de vidrio del avatar (escritorio): cuenta, tema y cerrar sesión. */
function MenuUsuario({ usuario, isDarkMode, toggleTheme, onCerrar, onLogout }) {
  return (
    <div role="menu" aria-label="Cuenta" className="ui-menu-usuario ui-vidrio">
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
    </div>
  )
}

export default MenuUsuario
