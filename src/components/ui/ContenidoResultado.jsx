import { LOCALIDADES } from '../../context/LocalidadContext'
import { lugaresData } from '../../utils/catalogos'
import { fechaCorta } from '../../utils/fechasUi'
import { urlImagen, urlPortada } from '../../utils/imagenes'
import { urlFotoUsuario } from '../../utils/usuarios'
import { GRUPOS } from '../../utils/opcionesBusqueda'
import Avatar from './Avatar'
import Icono from './Icono'
import NombreUsuario from './NombreUsuario'

/**
 * Contenido de una fila de resultado universal. Cada tipo tiene su forma (avatar redondo, foto cuadrada
 * redondeada, miniatura cuadrada) y una etiqueta de texto "Persona" / "Lugar" / "Evento": nunca solo color.
 */
function ContenidoResultado({ tipo, item }) {
  const etiqueta = GRUPOS.find((g) => g.tipo === tipo).etiqueta
  let visual
  let titulo
  let detalle

  if (tipo === 'persona') {
    titulo = item.nombre || item.username
    visual = (
      <Avatar src={urlFotoUsuario(item)} nombre={titulo} tamanio="sm" estado={item.estadoActividad} />
    )
    detalle = (
      <>
        <NombreUsuario verificado={item.verificado === true}>@{item.username}</NombreUsuario>
        {item.privada && (
          <span className="ui-universal__candado" aria-hidden="true">
            <Icono nombre="candado" tamanio={12} />
          </span>
        )}
      </>
    )
  } else if (tipo === 'lugar') {
    titulo = item.nombre
    const foto = urlImagen(item.foto)
    const tipoLugar = lugaresData.find((l) => l.tipoLugar === item.tipo)
    const localidad = LOCALIDADES.find((l) => l.id === item.localidad)?.nombre ?? item.localidad
    visual = (
      <span className="ui-universal__foto ui-universal__foto--lugar">
        {foto ? <img src={foto} alt="" /> : <Icono nombre={item.tipo ?? 'pin'} />}
      </span>
    )
    detalle = [tipoLugar?.label, localidad].filter(Boolean).join(' · ')
  } else {
    titulo = item.titulo
    visual = (
      <span className="ui-universal__foto ui-universal__foto--evento">
        <img src={urlPortada({ id: item.id, imagenPortada: item.imagen })} alt="" />
      </span>
    )
    detalle = [fechaCorta(item.fecha), item.lugarNombre].filter(Boolean).join(' · ')
  }

  return (
    <>
      <span className="ui-universal__visual" aria-hidden="true">{visual}</span>
      <span className="ui-universal__textos">
        <strong>{titulo}</strong>
        {detalle ? <span>{detalle}</span> : null}
      </span>
      <span className={`ui-universal__tipo ui-universal__tipo--${tipo}`} aria-hidden="true">
        {etiqueta}
      </span>
    </>
  )
}

export default ContenidoResultado
