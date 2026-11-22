/**
 * Fila de datos clave del evento (cuándo, entrada, edad). Las celdas sin valor no se dibujan y las demás se
 * reparten el ancho. `celdas`: `[{ etiqueta, valor, detalle? }]`.
 */
function DatosClave({ celdas }) {
  const visibles = (celdas ?? []).filter((c) => c.valor)
  if (visibles.length === 0) return null
  return (
    <dl className="ui-datos-clave" style={{ '--celdas': visibles.length }}>
      {visibles.map((celda) => (
        <div key={celda.etiqueta} className="ui-datos-clave__celda">
          <dt>{celda.etiqueta}</dt>
          <dd>
            <span className="ui-datos-clave__valor">{celda.valor}</span>
            {celda.detalle && <span className="ui-datos-clave__detalle">{celda.detalle}</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default DatosClave
