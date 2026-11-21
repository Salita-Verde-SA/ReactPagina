import { Link } from 'react-router-dom'
import Icono from '../ui/Icono'
import MenuUsuario from './MenuUsuario'
import { useNoLeidas } from '../../hooks/useNoLeidas'

/** Foto de perfil o marcador cuando no hay foto. */
function Avatar({ foto }) {
  return foto ? <img className="ui-avatar" src={foto} alt="" /> : <span className="ui-avatar ui-avatar--vacio" aria-hidden="true" />
}

/**
 * Acciones de la derecha del header. Escritorio: amigos, carrito, notificaciones y avatar con desplegable.
 * Móvil: buscar (salvo en /buscar), notificaciones y avatar que abre el menú móvil. Anónimo: "Ingresar".
 */
function HeaderAcciones({
  movil,
  usuario,
  foto,
  cantidadCarrito,
  mostrarBuscar,
  buscarAbierto,
  onAlternarBuscar,
  menuAbierto,
  onAlternarMenu,
  botonUsuarioRef,
  menuUsuarioRef,
  isDarkMode,
  toggleTheme,
  onCerrar,
  onLogout,
}) {
  const noLeidas = useNoLeidas(Boolean(usuario))
  const etiquetaNotificaciones = noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'
  const etiquetaCarrito = cantidadCarrito > 0 ? `Carrito, ${cantidadCarrito} ${cantidadCarrito === 1 ? 'entrada' : 'entradas'}` : 'Carrito'
  return (
    <div className="ui-header__acciones">
      {movil && mostrarBuscar && (
        <button
          type="button"
          className="ui-circular ui-circular--sm ui-circular--plano"
          aria-label="Buscar"
          aria-expanded={buscarAbierto}
          onClick={onAlternarBuscar}
        >
          <Icono nombre="buscar" />
        </button>
      )}
      {!movil && usuario && (
        <>
          <Link to="/conexiones" className="ui-circular ui-circular--sm ui-circular--plano" aria-label="Amigos" onClick={onCerrar}>
            <Icono nombre="amigos" />
          </Link>
          <Link to="/carrito" className="ui-circular ui-circular--sm ui-circular--plano" aria-label={etiquetaCarrito} onClick={onCerrar}>
            <Icono nombre="carrito" />
            {cantidadCarrito > 0 && (
              <span className="ui-contador" aria-hidden="true">
                {cantidadCarrito}
              </span>
            )}
          </Link>
        </>
      )}
      {usuario && (
        <Link to="/notificaciones" className="ui-circular ui-circular--sm ui-circular--plano" aria-label={etiquetaNotificaciones} title="Notificaciones" onClick={onCerrar}>
          <Icono nombre="campana" />
          {noLeidas > 0 && (
            <span className="ui-contador" aria-hidden="true">
              {noLeidas > 9 ? '9+' : noLeidas}
            </span>
          )}
        </Link>
      )}
      {usuario ? (
        <div className="ui-header__usuario">
          <button
            type="button"
            id="usuario"
            ref={botonUsuarioRef}
            className="ui-header__avatar"
            aria-label="Tu cuenta"
            aria-haspopup={movil ? 'dialog' : 'menu'}
            aria-expanded={menuAbierto}
            onClick={onAlternarMenu}
          >
            <Avatar foto={foto} />
            {/* Presencia propia: mientras haya sesión, siempre en línea */}
            <span className="ui-avatar__estado ui-avatar__estado--en-linea" aria-hidden="true" />
            <span className="solo-lectores">En línea</span>
          </button>
          {!movil && menuAbierto && (
            <MenuUsuario
              usuario={usuario}
              isDarkMode={isDarkMode}
              toggleTheme={toggleTheme}
              onCerrar={onCerrar}
              onLogout={onLogout}
              anclaRef={botonUsuarioRef}
              menuRef={menuUsuarioRef}
            />
          )}
        </div>
      ) : (
        <>
          <Link to="/login" className="ui-boton ui-boton--primario">
            Ingresar
          </Link>
          {!movil && (
            <Link to="/registro" className="ui-boton ui-boton--fantasma">
              Registrarse
            </Link>
          )}
        </>
      )}
    </div>
  )
}

export default HeaderAcciones
