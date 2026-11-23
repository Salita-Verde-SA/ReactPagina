import AvataresApilados from '../ui/AvataresApilados'
import { chatGrupos } from '../../utils/textos'
import { urlFotoGrupo } from '../../utils/grupos'
import '../../css/paginas/chat.css'

/**
 * Identidad de un grupo en la cabecera del hilo: su foto o hasta 3 avatares apilados, el nombre y "{n} personas".
 * Es un único botón que abre la hoja de integrantes.
 */
function CabeceraGrupo({ id, grupo, onAbrir }) {
  const foto = urlFotoGrupo(id, grupo)
  return (
    <button type="button" className="chat-hilo__persona chat-hilo__grupo" onClick={onAbrir} aria-label={`${chatGrupos.verIntegrantes}: ${grupo.nombre}`}>
      {foto ? (
        <img src={foto} alt={grupo.nombre} className="ui-avatar ui-avatar--sm" />
      ) : (
        <AvataresApilados
          personas={grupo.avatares ?? []}
          total={Math.max((grupo.cantidadMiembros ?? 1) - 1, (grupo.avatares ?? []).length)}
          nombre={grupo.nombre}
        />
      )}
      <span className="chat-hilo__grupo-textos">
        <strong>{grupo.nombre}</strong>
        <span>{chatGrupos.personas(grupo.cantidadMiembros ?? 0)}</span>
      </span>
    </button>
  )
}

export default CabeceraGrupo
