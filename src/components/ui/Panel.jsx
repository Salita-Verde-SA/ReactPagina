/** Superficie plana `--panel` con radio de panel. `as` cambia la etiqueta (section, aside, div...). */
function Panel({ as = 'div', className = '', children, ...resto }) {
  const Elemento = as
  return (
    <Elemento className={`ui-panel ${className}`.trim()} {...resto}>
      {children}
    </Elemento>
  )
}

export default Panel
