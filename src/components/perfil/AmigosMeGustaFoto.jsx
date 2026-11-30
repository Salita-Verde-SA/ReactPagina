import { textoAmigosMeGusta } from '../../utils/interaccionesFoto'
import AvataresApilados from '../ui/AvataresApilados'
import '../../css/paginas/perfil.css'
import '../../css/paginas/interaccionesFoto.css'

/**
 * Pila de amigos (seguimiento mutuo) a los que les gustó la foto activa: hasta 3 avatares, "+N" y el texto "A Ana y 4
 * amigos más les gustó". Es texto, no un control: no abre ninguna lista. El servidor ya filtró (amigos mutuos del visor,
 * sin bloqueos); sin ninguno no dibuja nada. En pantallas angostas el texto se oculta a la vista y queda como nombre
 * accesible del conjunto.
 */
function AmigosMeGustaFoto({ amigos }) {
  const texto = textoAmigosMeGusta(amigos?.muestra, amigos?.cantidad)
  if (!texto) return null
  return (
    <div className="perfil-visor__amigos">
      <AvataresApilados personas={amigos.muestra} total={amigos.cantidad} nombre={texto} tamanio="sm" />
      <span className="perfil-visor__amigos-texto" aria-hidden="true">
        {texto}
      </span>
    </div>
  )
}

export default AmigosMeGustaFoto
