import Icono from '../ui/Icono'

/** Selector de localidad en píldora (barra de escritorio y menú móvil). */
function SelectorLocalidad({ value, localidades, onChange, className = '' }) {
  return (
    <label className={`ui-localidad ${className}`.trim()}>
      <Icono nombre="pin" />
      <select aria-label="Localidad" value={value} onChange={onChange}>
        {localidades.map((localidad) => (
          <option key={localidad.id} value={localidad.id}>
            {localidad.nombre}
          </option>
        ))}
      </select>
    </label>
  )
}

export default SelectorLocalidad
