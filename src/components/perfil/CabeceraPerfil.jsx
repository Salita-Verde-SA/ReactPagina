import { Link } from 'react-router-dom'
import Avatar from '../ui/Avatar'
import BotonCircular from '../ui/BotonCircular'
import Icono from '../ui/Icono'
import Insignia from '../ui/Insignia'
import BioPerfil from './BioPerfil'
import NombreUsuario from '../ui/NombreUsuario'
import '../../css/paginas/perfil.css'

/**
 * Cabecera de perfil (propio y ajeno): avatar grande, nombre, @usuario, insignia de gerente, contadores
 * como enlaces y la acción principal en una ranura.
 *
 * - `onCambiarFoto`: si existe, el avatar es un botón "Cambiar foto de perfil" (perfil propio).
 * - `verificado`: tick de cuenta verificada junto al @usuario.
 * - `bio`: presentación (texto plano, máx. 3 líneas) bajo el @usuario.
 * - `seguidoPor`: ranura bajo la bio (`SeguidoPor`, solo perfiles ajenos).
 * - `usuarioEditor`: nodo que reemplaza la línea `@usuario` (edición en el lugar).
 * - `accion`: ranura de la acción principal (`Boton` de editar perfil o `BotonSeguir`).
 */
function CabeceraPerfil({
  nombre,
  username,
  foto,
  esGerente = false,
  estado,
  estadisticas,
  hrefSeguidores,
  hrefSeguidos,
  accion,
  usuarioEditor,
  onCompartir,
  onCambiarFoto,
  bio,
  verificado = false,
  seguidoPor,
}) {
  const avatar = <Avatar src={foto} nombre={nombre} tamanio="lg" estado={estado} />
  const valor = (dato) => (estadisticas.cargando ? '…' : dato)

  return (
    <header className="perfil-cabecera">
      {onCambiarFoto ? (
        <button type="button" className="perfil-cabecera__avatar perfil-cabecera__avatar--editable" onClick={onCambiarFoto} aria-label="Cambiar foto de perfil">
          {avatar}
          <span className="perfil-cabecera__lapiz" aria-hidden="true">
            <Icono nombre="camara" />
          </span>
        </button>
      ) : (
        <div className="perfil-cabecera__avatar">{avatar}</div>
      )}

      <div className="perfil-cabecera__info">
        <div className="perfil-cabecera__nombre">
          <h1>{nombre}</h1>
          {esGerente && (
            <Insignia>
              <Icono nombre="escudo" tamanio={14} /> Administrador
            </Insignia>
          )}
        </div>
        <div className="perfil-cabecera__usuario-fila">
          {usuarioEditor ?? (
            username && (
              <p className="perfil-cabecera__usuario">
                <NombreUsuario verificado={verificado} tamanio="md">
                  @{username}
                </NombreUsuario>
              </p>
            )
          )}
        </div>
        <BioPerfil bio={bio} />
        {seguidoPor}

        <div className="perfil-cabecera__stats">
          {hrefSeguidores ? (
            <Link to={hrefSeguidores} className="perfil-stat">
              <strong>{valor(estadisticas.seguidores)}</strong> Seguidores
            </Link>
          ) : (
            <span className="perfil-stat">
              <strong>{valor(estadisticas.seguidores)}</strong> Seguidores
            </span>
          )}
          {hrefSeguidos ? (
            <Link to={hrefSeguidos} className="perfil-stat">
              <strong>{valor(estadisticas.seguidos)}</strong> Siguiendo
            </Link>
          ) : (
            <span className="perfil-stat">
              <strong>{valor(estadisticas.seguidos)}</strong> Siguiendo
            </span>
          )}
          {estadisticas.checkIns !== null && estadisticas.checkIns !== undefined && (
            <span className="perfil-stat">
              <strong>{valor(estadisticas.checkIns)}</strong> Check-ins
            </span>
          )}
        </div>

        <div className="perfil-cabecera__acciones">
          {accion}
          {/* Cuadrado solo con ícono: así "Editar perfil", "Organizar perfil" y Compartir entran en una fila en el celular */}
          {onCompartir && <BotonCircular etiqueta="Compartir perfil" icono="compartir" tamanio="sm" onClick={onCompartir} />}
        </div>
      </div>
    </header>
  )
}

export default CabeceraPerfil
