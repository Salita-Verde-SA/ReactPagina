import { useEffect, useState } from 'react'
import { InteraccionesFotoService } from '../services/interaccionesFotoService'

/**
 * El comentario más nuevo que ve esta persona en una foto (una consulta de tamaño 1), para la vista previa bajo la
 * descripción en el visor. `listo` es true cuando ya respondió (con o sin comentario; un error deja la vista previa
 * vacía). Vuelve a pedir al cambiar de foto o de `version` (el visor la sube al cerrar los comentarios, por si se
 * publicó o borró algo). Con `activo: false` no consulta.
 */
export function useUltimoComentarioFoto(duenioId, fotoId, { activo = true, version = 0 } = {}) {
  const habilitado = Boolean(activo && duenioId && fotoId)
  const [estado, setEstado] = useState({ clave: null, ultimo: null })

  useEffect(() => {
    if (!habilitado) return undefined
    const clave = `${duenioId}/${fotoId}`
    let vigente = true
    InteraccionesFotoService.comentarios(duenioId, fotoId, { size: 1 })
      .then((pagina) => vigente && setEstado({ clave, ultimo: pagina?.contenido?.[0] ?? null }))
      .catch(() => vigente && setEstado({ clave, ultimo: null }))
    return () => {
      vigente = false
    }
  }, [habilitado, duenioId, fotoId, version])

  const listo = habilitado && estado.clave === `${duenioId}/${fotoId}`
  return { listo, ultimo: listo ? estado.ultimo : null }
}
