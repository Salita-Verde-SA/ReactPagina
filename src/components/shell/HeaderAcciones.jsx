import { Link } from 'react-router-dom'
import Icono from '../ui/Icono'
import MenuUsuario from './MenuUsuario'
import { useNoLeidas } from '../../hooks/useNoLeidas'
import { useNoLeidosChat } from '../../hooks/useNoLeidosChat'
import { etiquetaNoLeidos, textoContador } from '../../utils/chat'
import { etiquetaCarrito } from './etiquetasHeader'

/** Foto de perfil o marcador cuando no hay foto. */
function Avatar({ foto }) {
  return foto ? <img className="ui-avatar" src={foto} alt="" /> : <span className="ui-avatar ui-avatar--vacio" aria-hidden="true" />
}

/**
 * Acciones de la derecha del header. Escritorio: amigos, chat, carrito (solo con entradas), notificaciones y avatar con desplegable.
 * Móvil: solo notificaciones (buscar a la izquierda; chat, carrito y avatar en la barra inferior). Anónimo: "Ingresar".
 */
function HeaderAcciones({
  movil,
  usuario,
  foto,
  cantidadCarrito,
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
  const mensajesSinLeer = useNoLeidosChat(Boolean(usuario) && !movil)
  const etiquetaNotificaciones = noLeidas > 0 ? `Notificaciones, ${noLeidas} sin leer` : 'Notificaciones'
  return (
    <div className="ui-header__acciones">
      {!movil && usuario && (
        <Link to="/conexiones" className="ui-circular ui-circular--sm ui-circular--plano" aria-label="Amigos" onClick={onCerrar}>
          <Icono nombre="amigos" />
        </Link>
      )}
      {!movil && usuario && (
        <Link to="/mensajes" className="ui-circular ui-circular--sm ui-circular--plano" aria-label={etiquetaNoLeidos(mensajesSinLeer)} title="Mensajes" onClick={onCerrar}>
          <Icono nombre="enviar" />
          {mensajesSinLeer > 0 && (
            <span className="ui-contador" aria-hidden="true">
              {textoContador(mensajesSinLeer)}
            </span>
          )}
        </Link>
      )}
      {/* Carrito minimalista: solo aparece cuando hay entradas (el acceso fijo está en el menú de la cuenta) */}
      {!movil && usuario && cantidadCarrito > 0 && (
        <Link to="/carrito" className="ui-circular ui-circular--sm ui-circular--plano" aria-label={etiquetaCarrito(cantidadCarrito)} onClick={onCerrar}>
          <Icono nombre="carrito" />
          <span className="ui-contador" aria-hidden="true">
            {cantidadCarrito > 99 ? '99+' : cantidadCarrito}
          </span>
        </Link>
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
        movil ? null : (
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
        )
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
