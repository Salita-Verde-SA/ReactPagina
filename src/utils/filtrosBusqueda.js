/** Conversión entre los parámetros de la URL de `/buscar` y el objeto de filtros de la API. */

const CLAVES_TEXTO = ['q', 'tipoLugar', 'genero', 'localidad', 'desde', 'hasta', 'precioMax', 'orden']

/** `URLSearchParams` -> filtros (sin vacíos; `page` numérico y >= 0). */
export function filtrosDesdeParams(params) {
  const filtros = {}
  for (const clave of CLAVES_TEXTO) {
    const valor = params.get(clave)?.trim()
    if (valor) filtros[clave] = valor
  }
  const page = params.get('page')
  if (page !== null && /^\d+$/.test(page.trim())) filtros.page = Number(page)
  return filtros
}

/** Filtros -> `URLSearchParams` (sin vacíos ni `page` 0). */
export function paramsDesdeFiltros(filtros = {}) {
  const params = new URLSearchParams()
  for (const clave of CLAVES_TEXTO) {
    const valor = filtros[clave]
    if (valor !== undefined && valor !== null && String(valor).trim() !== '') params.set(clave, String(valor).trim())
  }
  if (Number.isInteger(filtros.page) && filtros.page > 0) params.set('page', String(filtros.page))
  return params
}
