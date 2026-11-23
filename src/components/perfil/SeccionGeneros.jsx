import EstadoVacio from '../ui/EstadoVacio'
import SeccionCabecera from '../ui/SeccionCabecera'
import { lugaresData, todosLosGeneros } from '../../utils/catalogos'
import '../../css/paginas/perfil.css'

const ETIQUETA_GENERO = new Map(todosLosGeneros().map(({ id, label }) => [id, label]))
const ETIQUETA_TIPO = new Map(lugaresData.filter((l) => l.tipoLugar).map((l) => [l.tipoLugar, l.label]))

/**
 * "Mis géneros": chips no interactivos con los géneros y tipos de lugar de los gustos (el servidor nunca manda
 * otras preferencias). Un valor fuera del catálogo se muestra tal cual. Vacía: pista en el propio, nada en el ajeno.
 */
function SeccionGeneros({ titulo, generos = [], tiposLugar = [], propia = false, vacio }) {
  const etiquetas = [
    ...generos.map((g) => ETIQUETA_GENERO.get(g) ?? g),
    ...tiposLugar.map((t) => ETIQUETA_TIPO.get(t) ?? t),
  ]
  if (etiquetas.length === 0 && !propia) return null

  return (
    <section className="ui-seccion perfil-generos">
      <SeccionCabecera titulo={titulo} />
      {etiquetas.length === 0 ? (
        <EstadoVacio icono="musica" texto={vacio?.texto} accion={vacio?.accion ? { texto: vacio.accion, to: vacio.to, variante: 'secundario' } : undefined} />
      ) : (
        <ul className="perfil-generos__lista">
          {etiquetas.map((etiqueta, i) => (
            <li key={`${etiqueta}-${i}`} className="ui-chip ui-chip--estatico">
              {etiqueta}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default SeccionGeneros
