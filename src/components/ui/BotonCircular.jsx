import Icono from './Icono'

/** Botón circular con ícono. Exige `etiqueta` (aria-label); en desarrollo avisa si falta. */
function BotonCircular({ etiqueta, icono, tamanio = 'md', className = '', children, ...resto }) {
  if (!etiqueta && import.meta.env.DEV) {
    console.warn('BotonCircular: falta la prop "etiqueta" (nombre accesible del botón)')
  }
  return (
    <button
      type="button"
      className={`ui-circular ui-circular--${tamanio} ${className}`.trim()}
      aria-label={etiqueta}
      {...resto}
    >
      {children ?? <Icono nombre={icono} />}
    </button>
  )
}

export default BotonCircular
