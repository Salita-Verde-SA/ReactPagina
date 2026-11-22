import { generosData, lugaresData } from './catalogos'

/** Opciones de la pantalla de gustos. Los valores son los del contrato con el backend. */
export const OPCIONES_GENERO = generosData.map(({ id, label }) => ({ valor: id, etiqueta: label }))
export const OPCIONES_TIPO = lugaresData.map(({ tipoLugar, label }) => ({ valor: tipoLugar, etiqueta: label }))
export const OPCIONES_DIA = [
  ['LUNES', 'Lunes'], ['MARTES', 'Martes'], ['MIERCOLES', 'Miércoles'], ['JUEVES', 'Jueves'],
  ['VIERNES', 'Viernes'], ['SABADO', 'Sábado'], ['DOMINGO', 'Domingo'],
].map(([valor, etiqueta]) => ({ valor, etiqueta }))

/** Agrega o quita `valor` de la lista sin mutarla. */
export function alternar(lista, valor) {
  return lista.includes(valor) ? lista.filter((v) => v !== valor) : [...lista, valor]
}

/** Selección inicial a partir de lo que devuelve el servidor (o vacía). */
export function seleccionDesde(datos) {
  return {
    generos: datos?.generos ?? [],
    tiposLugar: datos?.tiposLugar ?? [],
    localidades: datos?.localidades ?? [],
    precioMax: datos?.precioMax ?? null,
    dias: datos?.dias ?? [],
  }
}
