import { Link } from 'react-router-dom'

/**
 * Botón (o enlace con `to`) con variantes primario | secundario | peligro | fantasma.
 * `presionado` (opcional) define aria-pressed y el estado hundido.
 */
function Boton({ variante = 'secundario', presionado, to, className = '', children, ...resto }) {
  const clase = `ui-boton ui-boton--${variante} ${className}`.trim()
  if (to) {
    return (
      <Link to={to} className={clase} {...resto}>
        {children}
      </Link>
    )
  }
  return (
    <button
      type="button"
      className={clase}
      aria-pressed={presionado === undefined ? undefined : presionado}
      {...resto}
    >
      {children}
    </button>
  )
}

export default Boton
