import '../../css/paginas/perfil.css'

/**
 * Bio del perfil: SIEMPRE como nodo de texto (React lo escapa), respetando los saltos de línea, hasta 3 líneas y
 * sin enlaces automáticos. No renderiza nada si no hay bio.
 */
function BioPerfil({ bio, className = '' }) {
  const texto = typeof bio === 'string' ? bio.trim() : ''
  if (!texto) return null
  return (
    <p className={`perfil-bio ${className}`.trim()} data-testid="bio-perfil">
      {texto}
    </p>
  )
}

export default BioPerfil
