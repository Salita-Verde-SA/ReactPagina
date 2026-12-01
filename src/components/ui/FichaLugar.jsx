import { Link } from 'react-router-dom'
import { lugaresData } from '../../utils/catalogos'
import { urlImagenLugar as urlImagen } from '../../utils/imagenes'
import Icono from './Icono'
import '../../css/paginas/inicio.css'
import '../../css/paginas/perfil.css'
import TickVerificado from './TickVerificado'

/**
 * Ficha de un lugar (círculo con su logo, nombre, tick de verificado y una línea secundaria), enlazada a su
 * página. Es la versión sin video de `CirculoLugar`: se usa en el perfil, donde no hay reproducción al pasar el
 * mouse. Sin logo muestra el ícono del lugar. `detalle` reemplaza la línea del tipo de lugar (p. ej. "3 veces").
 */
function FichaLugar({ lugar, detalle }) {
  const logo = urlImagen(lugar.logo)
  const secundaria = detalle ?? lugaresData.find((l) => l.tipoLugar === lugar.tipo)?.label
  return (
    <Link to={`/lugar/${lugar.id}`} className="ui-lugar">
      <span className="ui-lugar__foto">
        {logo ? <img src={logo} alt="" /> : <span className="ui-lugar__icono"><Icono nombre="edificio" /></span>}
      </span>
      <h3>
        {lugar.nombre}
        {lugar.verificado && <TickVerificado tamanio="sm" className="ui-lugar__tick" />}
      </h3>
      {secundaria && <p>{secundaria}</p>}
    </Link>
  )
}

export default FichaLugar
