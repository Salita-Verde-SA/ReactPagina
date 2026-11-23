import Alerta from '../ui/Alerta'
import Boton from '../ui/Boton'
import Carrusel from '../ui/Carrusel'
import EstadoVacio from '../ui/EstadoVacio'
import FichaLugar from '../ui/FichaLugar'
import SeccionCabecera from '../ui/SeccionCabecera'
import { perfilSecciones } from '../../utils/textos'
import { useMasPaginas } from './useMasPaginas'
import '../../css/paginas/perfil.css'

const claveLugar = (lugar) => lugar.id

/**
 * Sección de lugares del perfil: "Lugares que sigo" (`lugares`, con "Ver más") o "Lugares donde más fui"
 * (`frecuentes`: `{ lugar, veces }`, sin paginar). Vacía: pista accionable en el perfil propio y nada en el ajeno.
 */
function SeccionLugaresPerfil({ titulo, lugares, frecuentes, hayMas = false, propia = false, vacio, cargarMas }) {
  const mas = useMasPaginas(hayMas, cargarMas, claveLugar)
  const fichas = frecuentes
    ? frecuentes.map(({ lugar, veces }) => ({ lugar, detalle: perfilSecciones.veces(veces) }))
    : mas.combinar(lugares ?? []).map((lugar) => ({ lugar }))

  if (fichas.length === 0) {
    if (!propia) return null
    return (
      <section className="ui-seccion perfil-seccion-vacia">
        <SeccionCabecera titulo={titulo} />
        <EstadoVacio icono="pin" texto={vacio?.texto} accion={vacio?.accion ? { texto: vacio.accion, to: vacio.to, variante: 'secundario' } : undefined} />
      </section>
    )
  }

  return (
    <Carrusel titulo={titulo} className="ui-lugares">
      {fichas.map(({ lugar, detalle }) => (
        <FichaLugar key={lugar.id} lugar={lugar} detalle={detalle} />
      ))}
      {!frecuentes && mas.hayMas && (
        <div className="ui-perfil-fila__mas">
          {mas.error && <Alerta variante="error">{perfilSecciones.errorCarga}</Alerta>}
          <Boton onClick={mas.verMas} disabled={mas.cargando}>
            {perfilSecciones.verMas}
          </Boton>
        </div>
      )}
    </Carrusel>
  )
}

export default SeccionLugaresPerfil
