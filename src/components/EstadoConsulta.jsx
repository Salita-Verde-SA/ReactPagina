import '../css/components/EstadoConsulta.css'

/**
 * Estado de una consulta de lista: cargando, error (con "Reintentar") o vacío.
 * Devuelve `null` cuando hay datos que mostrar.
 */
function EstadoConsulta({ cargando, error, vacio, mensajeVacio, onReintentar, textoCarga = 'Cargando eventos…', children }) {
  if (cargando) {
    return (
      <div className="estado-consulta" role="status">
        <p>{textoCarga}</p>
      </div>
    )
  }
  if (error) {
    return (
      <div className="estado-consulta" role="alert">
        <p>{error}</p>
        <button type="button" onClick={onReintentar}>
          Reintentar
        </button>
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
