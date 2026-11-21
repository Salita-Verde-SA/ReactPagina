/**
 * Placeholders de carga de listas y tarjetas. Los bloques son decorativos (aria-hidden) y un único
 * role="status" anuncia la carga. Variantes: texto | fila | tarjeta | avatar.
 */
function Esqueleto({ variante = 'texto', lineas = 1, etiqueta = 'Cargando…', className = '' }) {
  return (
    <div role="status" aria-label={etiqueta} className={`ui-esqueleto ui-esqueleto--${variante} ${className}`.trim()}>
      {Array.from({ length: Math.max(1, lineas) }, (_, i) => (
        <span key={i} className={`ui-esqueleto__bloque ui-esqueleto__bloque--${variante}`} aria-hidden="true" />
      ))}
    </div>
  )
}

export default Esqueleto
