import { fechaCorta } from '../../utils/fechasUi'

/** Chip de vidrio sobre una foto con la fecha corta ("Hoy", "Sáb 14/09"). No renderiza sin fecha válida. */
function ChipFecha({ fecha, hoy }) {
  const texto = fechaCorta(fecha, hoy)
  if (!texto) return null
  return <span className="ui-chip-fecha">{texto}</span>
}

export default ChipFecha
