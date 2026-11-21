import { lugaresData, todosLosGeneros } from './catalogos'
import { nombreRangoActivo } from './fechasFiltro'

const dia = (iso) => (iso ? iso.split('-').reverse().slice(0, 2).join('/') : '')

function etiquetaFecha({ desde, hasta }) {
  const rango = nombreRangoActivo({ desde, hasta })
  if (rango === 'hoy') return 'Hoy'
  if (rango === 'finde') return 'Este finde'
  if (desde && hasta) return desde === hasta ? dia(desde) : `${dia(desde)} – ${dia(hasta)}`
  return desde ? `Desde ${dia(desde)}` : `Hasta ${dia(hasta)}`
}

/**
 * Filtros activos como chips removibles: `[{ clave, etiqueta, quitar: [claves a borrar] }]`.
 * Los mismos cinco filtros que cuenta `contarFiltrosActivos` (tipo, género, fechas, precio, localidad).
 */
export function chipsDeFiltros(filtros = {}, localidades = []) {
  const chips = []
  if (filtros.tipoLugar) {
    const etiqueta = lugaresData.find((l) => l.tipoLugar === filtros.tipoLugar)?.label ?? filtros.tipoLugar
    chips.push({ clave: 'tipoLugar', etiqueta, quitar: ['tipoLugar', 'genero'] })
  }
  if (filtros.genero) {
    const etiqueta = todosLosGeneros().find((g) => g.id === filtros.genero)?.label ?? filtros.genero
    chips.push({ clave: 'genero', etiqueta, quitar: ['genero'] })
  }
  if (filtros.desde || filtros.hasta) {
    chips.push({ clave: 'fecha', etiqueta: etiquetaFecha(filtros), quitar: ['desde', 'hasta'] })
  }
  if (filtros.precioMax) {
    chips.push({ clave: 'precioMax', etiqueta: `Hasta $${filtros.precioMax}`, quitar: ['precioMax'] })
  }
  if (filtros.localidad) {
    const etiqueta =
      filtros.localidad === 'TODAS'
        ? 'Todas las localidades'
        : localidades.find((l) => l.id === filtros.localidad)?.nombre ?? filtros.localidad
    chips.push({ clave: 'localidad', etiqueta, quitar: ['localidad'] })
  }
  return chips
}
