/** "3 amigos van a eventos de acá · 5 fueron" (solo lo que sea mayor que 0). Vacío si ambos son 0. */
export function textoAmigos({ van = 0, fueron = 0 } = {}) {
  const partes = []
  if (van > 0) partes.push(`${van} ${van === 1 ? 'amigo va' : 'amigos van'} a eventos de acá`)
  if (fueron > 0) {
    partes.push(
      van > 0 ? `${fueron} ${fueron === 1 ? 'fue' : 'fueron'}` : `${fueron} ${fueron === 1 ? 'amigo fue' : 'amigos fueron'} a eventos de acá`
    )
  }
  return partes.join(' · ')
}
