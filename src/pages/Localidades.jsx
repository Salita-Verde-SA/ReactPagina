import { useLocalidad } from '../context/LocalidadContext'
import { useNavigate } from 'react-router-dom'
import CabeceraPagina from '../components/ui/CabeceraPagina'
import Icono from '../components/ui/Icono'
import '../css/paginas/configuracion.css'

function Localidades() {
  const { localidadSeleccionada, localidades, cambiarLocalidad } = useLocalidad()
  const navigate = useNavigate()

  const handleSelectLocalidad = (localidadId) => {
    cambiarLocalidad(localidadId)
    navigate('/')
  }

  return (
    <div className="ui-pagina ui-pagina--estrecha">
      <CabeceraPagina
        titulo="Elegí tu localidad"
        subtitulo="Los eventos se filtran según la localidad seleccionada."
        volverA="/configuracion"
        volverTexto="Volver a Configuración"
      />

      <ul className="localidades-lista">
        {localidades.map((localidad) => {
          const activa = localidadSeleccionada === localidad.id
          return (
            <li key={localidad.id}>
              <button type="button" className="ui-fila-seleccion" aria-pressed={activa} onClick={() => handleSelectLocalidad(localidad.id)}>
                <span className="ui-fila-seleccion__icono">
                  <Icono nombre="pin" />
                </span>
                <span className="ui-fila-seleccion__textos">
                  <strong>{localidad.nombre}</strong>
                  {localidad.alias !== localidad.nombre && <span>{localidad.alias}</span>}
                </span>
                {activa && <Icono nombre="check" className="ui-fila-seleccion__check" />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default Localidades
