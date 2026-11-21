import Boton from './ui/Boton'
import CargaRumble from './ui/CargaRumble'
import '../css/ui/estadoConsulta.css'

/**
 * Estado de una consulta de lista: cargando, error (con "Reintentar") o vacío.
 * Devuelve `null` cuando hay datos que mostrar.
 */
function EstadoConsulta({ cargando, error, vacio, mensajeVacio, onReintentar, textoCarga = 'Cargando eventos…', children }) {
  if (cargando) {
    return (
      <div className="estado-consulta">
        <CargaRumble etiqueta={textoCarga} mostrarEtiqueta />
      </div>
    )
  }
  if (error) {
    return (
      <div className="estado-consulta" role="alert">
        <p>{error}</p>
        <Boton variante="secundario" onClick={onReintentar}>
          Reintentar
        </Boton>
      </div>
    )
  }
  if (vacio) {
    return (
      <div className="estado-consulta">
        <p>{mensajeVacio}</p>
        {children}
      </div>
    )
  }
  return null
}

export default EstadoConsulta
