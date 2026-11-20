/** Avatares de amigos que asistirán. Se alimenta con datos reales recién en la Fase 6 (asistencia). */
function AmigosAsistiran({ amigos = [] }) {
  const limiteAmigos = 4
  const amigosVisibles = amigos.slice(0, limiteAmigos)
  const amigosOcultos = amigos.length - limiteAmigos
  return (
    <div className="Amigos-que-asistiran">
      {amigosVisibles.map((amigo) => (
        <img key={amigo.id ?? amigo.src} src={amigo.src} alt={amigo.alt} />
      ))}
      {amigosOcultos > 0 && <div className="circulo-amigos-adicionales">+{amigosOcultos}</div>}
    </div>
  )
}

export default AmigosAsistiran
