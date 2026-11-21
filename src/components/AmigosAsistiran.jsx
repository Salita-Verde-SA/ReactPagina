/** Etiqueta accesible: "Vale, Tomi y 2 más van". */
function etiqueta(amigos) {
  const nombres = amigos.map((a) => a.alt).filter(Boolean)
  if (nombres.length === 0) return undefined
  const visibles = nombres.slice(0, 2)
  const resto = nombres.length - visibles.length
  let lista = visibles[0]
  if (resto > 0) lista = `${visibles.join(', ')} y ${resto} más`
  else if (visibles.length > 1) lista = `${visibles[0]} y ${visibles[1]}`
  return `${lista} ${nombres.length === 1 ? 'va' : 'van'}`
}

/** Pila de avatares de amigos que asistirán (hasta 4 + burbuja "+N"). Se alimenta con datos reales en la Fase 6. */
function AmigosAsistiran({ amigos = [] }) {
  const limiteAmigos = 4
  const amigosVisibles = amigos.slice(0, limiteAmigos)
  const amigosOcultos = amigos.length - limiteAmigos
  return (
    <div className="Amigos-que-asistiran" role="group" aria-label={etiqueta(amigos)}>
      {amigosVisibles.map((amigo) => (
        <img key={amigo.id ?? amigo.src} src={amigo.src} alt={amigo.alt} />
      ))}
      {amigosOcultos > 0 && <div className="circulo-amigos-adicionales" aria-hidden="true">+{amigosOcultos}</div>}
    </div>
  )
}

export default AmigosAsistiran
