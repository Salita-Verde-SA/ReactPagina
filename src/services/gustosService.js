import { api } from './api'
import { armarQuery } from './eventosService'

/** Gustos del usuario autenticado (solo el dueño los ve y los cambia). */
export const GustosService = {
  /** `{ generos, tiposLugar, localidades, precioMax, dias, onboardingVisto }`. */
  obtener: (opciones) => api.get('/usuarios/me/preferencias', opciones),

  /** Reemplaza todo: `{ generos, tiposLugar, localidades, precioMax, dias }` (omitir = guardar vacío). */
  guardar: (datos, opciones) => api.put('/usuarios/me/preferencias', datos, opciones),
}

/** Recomendaciones para la persona autenticada: página de `{ publicacion, motivos: [{ codigo, texto }] }`. */
export function listarRecomendaciones(params = {}, opciones) {
  return api.get(`/recomendaciones${armarQuery(params)}`, opciones)
}
