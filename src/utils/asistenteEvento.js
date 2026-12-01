/**
 * Lógica pura del asistente de evento (`/crear-evento` y `/editar-evento/:id`): estado del formulario, validación por
 * paso, mapeo estado <-> API (inversos entre sí) y los datos de la vista previa. Sin React, sin red y sin reloj: lo que
 * depende de "hoy" recibe `ahora` (un `Date`), así que los tests no dependen de la fecha.
 *
 * El estado guarda lo que escriben los inputs (todo texto, `fecha` = `YYYY-MM-DD`, `hora` = `HH:mm`, ventanas de venta
 * `YYYY-MM-DDTHH:mm`). Las fotos no forman parte del cuerpo del borrador: viven en el servidor (`fotos` = nombres de
 * objeto, con su estado de subida) y se modifican con sus propios endpoints.
 */

export const MAX_FOTOS = 10
export const MAX_TIPOS = 10
export const MAX_GENEROS = 5
export const MAX_NOMBRE_TIPO = 60
export const MAX_DESCRIPCION_TIPO = 120
export const MAXIMO_POR_COMPRA = 20
export const MAXIMO_POR_COMPRA_DEFECTO = 10
export const DIAS_PREVENTA = 7

export const PASOS = [
  { id: 'fotos', etiqueta: 'Fotos' },
  { id: 'datos', etiqueta: 'Datos' },
  { id: 'entradas', etiqueta: 'Entradas y precios' },
  { id: 'revision', etiqueta: 'Revisión' },
]

export const PASO_FOTOS = 1
export const PASO_DATOS = 2
export const PASO_ENTRADAS = 3
export const PASO_REVISION = 4

const aTexto = (valor) => (valor === null || valor === undefined ? '' : String(valor))
const aEntero = (valor) => {
  const n = parseInt(valor, 10)
  return Number.isNaN(n) ? null : n
}
const aNumero = (valor) => {
  if (valor === '' || valor === null || valor === undefined) return null
  const n = Number(valor)
  return Number.isFinite(n) ? n : null
}
const sinVacios = (lista) => (Array.isArray(lista) ? lista.filter((x) => typeof x === 'string' && x.trim()) : [])

/** Fila de tipo de entrada del formulario (`id` solo sirve de clave de lista). */
export function tipoEntradaNuevo(id) {
  return { id, nombre: '', precio: '', cupo: '', maximoPorCompra: '', descripcion: '', ventaDesde: '', ventaHasta: '' }
}

/** Estado de un evento nuevo en `lugar` (los géneros arrancan con los del lugar). */
export function estadoInicial({ lugar = null } = {}) {
  return {
    lugarId: lugar?.id ?? '',
    titulo: '',
    descripcion: '',
    fecha: '',
    hora: '',
    generos: sinVacios(lugar?.generos),
    ubicacionPropia: false,
    direccion: '',
    localidad: '',
    cobraEntrada: false,
    tipos: [],
    cupoTotal: '',
    verificacionEdad: false,
    edadMinima: '',
    esAccesible: false,
    contactoPublico: '',
    tieneColaboradores: false,
    colaboradoresTexto: '',
    capacidad: '',
    aceptaMercadoPago: false,
    generaQrUnico: false,
    fotos: [],
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Fechas (aritmética de calendario sin zona horaria)
// ---------------------------------------------------------------------------------------------------------------------

const dosDigitos = (n) => String(n).padStart(2, '0')

/** `YYYY-MM-DD` de un `Date` según el calendario local. */
export function fechaLocal(fecha) {
  return `${fecha.getFullYear()}-${dosDigitos(fecha.getMonth() + 1)}-${dosDigitos(fecha.getDate())}`
}

/** `YYYY-MM-DDTHH:mm` (local) de una fecha y hora del formulario; `''` si falta alguna. */
export function fechaHoraLocal(fecha, hora) {
  return fecha && hora ? `${fecha}T${hora}` : ''
}

/** Resta `dias` a `YYYY-MM-DDTHH:mm` (o `YYYY-MM-DD`) conservando la hora; `''` si la fecha no es válida. */
export function restarDias(fechaHora, dias) {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}:\d{2}))?/.exec(fechaHora ?? '')
  if (!m) return ''
  const base = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
  base.setUTCDate(base.getUTCDate() - dias)
  const dia = `${base.getUTCFullYear()}-${dosDigitos(base.getUTCMonth() + 1)}-${dosDigitos(base.getUTCDate())}`
  return `${dia}T${m[4] ?? '00:00'}`
}

/** Un tipo "Preventa" cuya venta termina 7 días antes del evento (o sin tope si todavía no hay fecha). */
export function tipoPreventa(id, estado) {
  const evento = fechaHoraLocal(estado.fecha, estado.hora || '00:00')
  return { ...tipoEntradaNuevo(id), nombre: 'Preventa', ventaHasta: estado.fecha ? restarDias(evento, DIAS_PREVENTA) : '' }
}

// ---------------------------------------------------------------------------------------------------------------------
// Validación
// ---------------------------------------------------------------------------------------------------------------------

const TEXTO = {
  fotos: 'Agregá al menos una foto para la portada',
  fotosSubiendo: 'Esperá a que terminen de subir las fotos',
  fotosError: 'Hay fotos que no se subieron: reintentá o quitalas',
  titulo: 'Poné un título',
  fecha: 'Elegí la fecha del evento',
  fechaPasada: 'La fecha no puede ser anterior a hoy',
  hora: 'Elegí la hora',
  lugar: 'Elegí el lugar del evento',
  direccion: 'Escribí la dirección del evento',
  generos: `Elegí hasta ${MAX_GENEROS} géneros`,
  tiposVacio: 'Agregá al menos un tipo de entrada',
  tiposTope: `Hasta ${MAX_TIPOS} tipos de entrada`,
  tipoNombre: 'Poné un nombre',
  tipoNombreLargo: `Hasta ${MAX_NOMBRE_TIPO} caracteres`,
  tipoNombreRepetido: 'Ya hay una entrada con este nombre',
  tipoPrecio: 'El precio tiene que ser mayor a 0',
  tipoCupo: 'El cupo tiene que ser al menos 1',
  tipoMaximo: `El máximo por compra va de 1 a ${MAXIMO_POR_COMPRA}`,
  tipoDescripcion: `Hasta ${MAX_DESCRIPCION_TIPO} caracteres`,
  ventaOrden: 'La venta tiene que terminar después de empezar',
  ventaTarde: 'La venta no puede terminar después del evento',
  ventaDesdeTarde: 'La venta no puede empezar después del evento',
  cupoTotal: 'El cupo tiene que ser un número mayor a 0',
  edad: 'Poné la edad mínima (mayor a 0)',
}

const fotosListas = (estado) => estado.fotos.filter((f) => f.estado === 'lista')

function erroresFotos(estado) {
  if (estado.fotos.some((f) => f.estado === 'subiendo')) return { fotos: TEXTO.fotosSubiendo }
  if (estado.fotos.some((f) => f.estado === 'error')) return { fotos: TEXTO.fotosError }
  if (fotosListas(estado).length === 0) return { fotos: TEXTO.fotos }
  return {}
}

function erroresDatos(estado, ahora) {
  const errores = {}
  if (!estado.lugarId) errores.lugarId = TEXTO.lugar
  if (!estado.titulo.trim()) errores.titulo = TEXTO.titulo
  if (!estado.fecha) errores.fecha = TEXTO.fecha
  else if (ahora && estado.fecha < fechaLocal(ahora)) errores.fecha = TEXTO.fechaPasada
  if (!estado.hora) errores.hora = TEXTO.hora
  if (estado.generos.length > MAX_GENEROS) errores.generos = TEXTO.generos
  if (estado.ubicacionPropia && !estado.direccion.trim()) errores.direccion = TEXTO.direccion
  return errores
}

function erroresTipo(tipo, i, tipos, fechaEvento) {
  const errores = {}
  const nombre = tipo.nombre.trim()
  if (!nombre) errores[`tipos.${i}.nombre`] = TEXTO.tipoNombre
  else if (nombre.length > MAX_NOMBRE_TIPO) errores[`tipos.${i}.nombre`] = TEXTO.tipoNombreLargo
  else if (tipos.findIndex((t) => t.nombre.trim().toLowerCase() === nombre.toLowerCase()) !== i) {
    errores[`tipos.${i}.nombre`] = TEXTO.tipoNombreRepetido
  }
  const precio = aNumero(tipo.precio)
  if (precio === null || precio <= 0) errores[`tipos.${i}.precio`] = TEXTO.tipoPrecio
  if (tipo.cupo !== '' && !(aEntero(tipo.cupo) >= 1)) errores[`tipos.${i}.cupo`] = TEXTO.tipoCupo
  if (tipo.maximoPorCompra !== '') {
    const maximo = aEntero(tipo.maximoPorCompra)
    if (!(maximo >= 1 && maximo <= MAXIMO_POR_COMPRA)) errores[`tipos.${i}.maximoPorCompra`] = TEXTO.tipoMaximo
  }
  if (tipo.descripcion.length > MAX_DESCRIPCION_TIPO) errores[`tipos.${i}.descripcion`] = TEXTO.tipoDescripcion
  if (tipo.ventaDesde && tipo.ventaHasta && tipo.ventaDesde >= tipo.ventaHasta) {
    errores[`tipos.${i}.ventaHasta`] = TEXTO.ventaOrden
  } else if (tipo.ventaHasta && fechaEvento && tipo.ventaHasta > fechaEvento) {
    errores[`tipos.${i}.ventaHasta`] = TEXTO.ventaTarde
  }
  if (tipo.ventaDesde && fechaEvento && tipo.ventaDesde > fechaEvento) errores[`tipos.${i}.ventaDesde`] = TEXTO.ventaDesdeTarde
  return errores
}

function erroresEntradas(estado) {
  const errores = {}
  if (estado.cupoTotal !== '' && !(aEntero(estado.cupoTotal) >= 1)) errores.cupoTotal = TEXTO.cupoTotal
  if (estado.verificacionEdad && !(aEntero(estado.edadMinima) >= 1)) errores.edadMinima = TEXTO.edad
  if (!estado.cobraEntrada) return errores
  if (estado.tipos.length === 0) return { ...errores, tipos: TEXTO.tiposVacio }
  if (estado.tipos.length > MAX_TIPOS) return { ...errores, tipos: TEXTO.tiposTope }
  const fechaEvento = fechaHoraLocal(estado.fecha, estado.hora || '23:59')
  estado.tipos.forEach((tipo, i) => Object.assign(errores, erroresTipo(tipo, i, estado.tipos, estado.fecha ? fechaEvento : '')))
  return errores
}

/** Errores del paso (`campo -> mensaje`); vacío si es válido. El paso 4 reúne los de los tres anteriores. */
export function erroresPaso(paso, estado, ahora = null) {
  switch (paso) {
    case PASO_FOTOS:
      return erroresFotos(estado)
    case PASO_DATOS:
      return erroresDatos(estado, ahora)
    case PASO_ENTRADAS:
      return erroresEntradas(estado)
    case PASO_REVISION:
      return { ...erroresFotos(estado), ...erroresDatos(estado, ahora), ...erroresEntradas(estado) }
    default:
      return {}
  }
}

export const pasoValido = (paso, estado, ahora = null) => Object.keys(erroresPaso(paso, estado, ahora)).length === 0

/** Primer paso (1..3) con errores, o 4 si todo está completo: a dónde lleva "Continuar" en un borrador. */
export function primerPasoIncompleto(estado, ahora = null) {
  for (const paso of [PASO_FOTOS, PASO_DATOS, PASO_ENTRADAS]) {
    if (!pasoValido(paso, estado, ahora)) return paso
  }
  return PASO_REVISION
}

const ETIQUETA_CAMPO = {
  fotos: 'Fotos',
  lugarId: 'Lugar',
  titulo: 'Título',
  fecha: 'Fecha y hora',
  hora: 'Fecha y hora',
  generos: 'Géneros',
  direccion: 'Dirección',
  tipos: 'Tipos de entrada',
  cupoTotal: 'Cupo total',
  edadMinima: 'Edad mínima',
}

/** Paso al que pertenece un campo de error (`fotos`, `titulo`, `tipos.0.precio`...). */
export function pasoDeCampo(campo) {
  if (campo === 'fotos' || campo === 'imagenes') return PASO_FOTOS
  if (/^(tipos|tiposEntrada|cupoTotal|edadMinima|cobraEntrada|entradasTotales)/.test(campo)) return PASO_ENTRADAS
  return PASO_DATOS
}

/** Lista de faltantes de la revisión: `{ campo, paso, etiqueta }` sin repetir etiqueta, en el orden de los pasos. */
export function faltantes(estado, ahora = null) {
  const vistos = new Set()
  const lista = []
  for (const campo of Object.keys(erroresPaso(PASO_REVISION, estado, ahora))) {
    const etiqueta = campo.startsWith('tipos.') ? 'Tipos de entrada' : ETIQUETA_CAMPO[campo] ?? campo
    if (vistos.has(etiqueta)) continue
    vistos.add(etiqueta)
    lista.push({ campo, paso: pasoDeCampo(campo), etiqueta })
  }
  return lista.sort((a, b) => a.paso - b.paso)
}

// ---------------------------------------------------------------------------------------------------------------------
// Mapeo estado -> API
// ---------------------------------------------------------------------------------------------------------------------

const conSegundos = (fechaHora) => (fechaHora && fechaHora.length === 16 ? `${fechaHora}:00` : fechaHora || null)

function tiposParaApi(estado) {
  if (!estado.cobraEntrada) return []
  return estado.tipos.map((t) => ({
    nombre: t.nombre.trim(),
    precio: aNumero(t.precio),
    cupo: t.cupo === '' ? null : aEntero(t.cupo),
    maximoPorCompra: t.maximoPorCompra === '' ? null : aEntero(t.maximoPorCompra),
    descripcion: t.descripcion.trim() || null,
    ventaDesde: conSegundos(t.ventaDesde),
    ventaHasta: conSegundos(t.ventaHasta),
  }))
}

/** Entradas a la venta: la suma de los cupos por tipo si los hay; si no, el cupo total escrito (0 = sin límite). */
export function entradasTotales(estado) {
  if (estado.cobraEntrada) {
    const porTipo = estado.tipos.reduce((suma, t) => suma + (aEntero(t.cupo) > 0 ? aEntero(t.cupo) : 0), 0)
    if (porTipo > 0) return porTipo
  }
  return aEntero(estado.cupoTotal) > 0 ? aEntero(estado.cupoTotal) : 0
}

/**
 * Cuerpo de `PATCH /borrador` y de `PUT /publicaciones/{id}`: los mismos campos que `PublicacionRequest`. Lo que todavía
 * no se completó va como `null` (el servidor no toca un campo `null` del borrador). Nunca incluye las fotos.
 */
export function cuerpoBorrador(estado) {
  const fechaEvento = estado.fecha && estado.hora ? `${estado.fecha}T${estado.hora}:00` : null
  const cobra = estado.cobraEntrada
  return {
    titulo: estado.titulo.trim(),
    contenido: estado.descripcion,
    lugarId: estado.lugarId || null,
    generos: [...estado.generos],
    etiquetas: [...estado.generos],
    fechaEvento,
    horaEvento: estado.hora || null,
    cobraEntrada: cobra,
    tiposEntrada: tiposParaApi(estado),
    entradasTotales: entradasTotales(estado),
    verificacionEdad: estado.verificacionEdad,
    edadMinima: estado.verificacionEdad ? aEntero(estado.edadMinima) : null,
    capacidadMaximaHabilitada: aEntero(estado.capacidad),
    ubicacionPropia: estado.ubicacionPropia,
    ubicacion: estado.ubicacionPropia
      ? { direccion: estado.direccion.trim(), localidad: estado.localidad || null, latitud: null, longitud: null }
      : null,
    contactoPublico: estado.contactoPublico.trim(),
    esAccesible: estado.esAccesible,
    aceptaMercadoPago: cobra && estado.aceptaMercadoPago,
    generaQrUnico: cobra && estado.generaQrUnico,
    tieneColaboradores: estado.tieneColaboradores,
    colaboradoresTexto: estado.tieneColaboradores ? estado.colaboradoresTexto.trim() : '',
  }
}

/** Cuerpo del `PUT` de un evento publicado: igual que el del borrador. */
export const cuerpoEvento = cuerpoBorrador

// ---------------------------------------------------------------------------------------------------------------------
// Mapeo API -> estado (inverso)
// ---------------------------------------------------------------------------------------------------------------------

/** Nombres de las fotos del evento en orden: `imagenes` (ya con la portada primera) o, en datos viejos, la portada sola. */
export function nombresDeFotos(evento) {
  const lista = sinVacios(evento?.imagenes)
  if (lista.length > 0) return lista
  const portada = typeof evento?.imagenPortada === 'string' ? evento.imagenPortada.trim() : ''
  return portada && !portada.startsWith('/') ? [portada] : []
}

/** Estado del asistente a partir de un evento de la API (o de un cuerpo de `cuerpoBorrador`). Inversa de `cuerpoBorrador`. */
export function estadoDesdeEvento(evento) {
  const base = estadoInicial()
  const fechaEvento = aTexto(evento?.fechaEvento)
  const propia = Boolean(evento?.ubicacionPropia ?? evento?.ubicacion?.propia)
  const tipos = Array.isArray(evento?.tiposEntrada) ? evento.tiposEntrada : []
  const generos = Array.isArray(evento?.generos) ? sinVacios(evento.generos) : sinVacios(evento?.genero ? [evento.genero] : [])
  const cobra = Boolean(evento?.cobraEntrada)
  const tiposEstado = tipos.map((t, i) => ({
    id: `tipo-${i}`,
    nombre: aTexto(t.nombre),
    precio: aTexto(t.precio),
    cupo: aTexto(t.cupo),
    maximoPorCompra: aTexto(t.maximoPorCompra),
    descripcion: aTexto(t.descripcion),
    ventaDesde: aTexto(t.ventaDesde).slice(0, 16),
    ventaHasta: aTexto(t.ventaHasta).slice(0, 16),
  }))
  const sumaCupos = tiposEstado.reduce((suma, t) => suma + (aEntero(t.cupo) > 0 ? aEntero(t.cupo) : 0), 0)
  const totales = aEntero(evento?.entradasTotales) ?? 0
  return {
    ...base,
    lugarId: aTexto(evento?.lugarId),
    titulo: aTexto(evento?.titulo),
    descripcion: aTexto(evento?.contenido),
    fecha: fechaEvento.slice(0, 10),
    hora: aTexto(evento?.horaEvento) || fechaEvento.slice(11, 16),
    generos,
    ubicacionPropia: propia,
    direccion: propia ? aTexto(evento?.ubicacion?.direccion) : '',
    localidad: propia ? aTexto(evento?.ubicacion?.localidad) : '',
    cobraEntrada: cobra,
    tipos: cobra ? tiposEstado : [],
    // el cupo total solo se escribe a mano cuando no sale de la suma de los cupos por tipo
    cupoTotal: totales > 0 && !(cobra && sumaCupos > 0 && sumaCupos === totales) ? String(totales) : '',
    verificacionEdad: Boolean(evento?.verificacionEdad),
    edadMinima: aTexto(evento?.edadMinima),
    esAccesible: Boolean(evento?.esAccesible),
    contactoPublico: aTexto(evento?.contactoPublico),
    tieneColaboradores: Boolean(evento?.tieneColaboradores),
    colaboradoresTexto: aTexto(evento?.colaboradoresTexto),
    capacidad: aTexto(evento?.capacidadMaximaHabilitada),
    aceptaMercadoPago: Boolean(evento?.aceptaMercadoPago),
    generaQrUnico: Boolean(evento?.generaQrUnico),
    fotos: nombresDeFotos(evento).map((nombre) => ({ nombre, estado: 'lista' })),
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Vista previa (la revisión y la columna lateral)
// ---------------------------------------------------------------------------------------------------------------------

/**
 * Precio mínimo como lo calcula el servidor: el menor entre los tipos cuya venta no terminó (`ventaHasta` posterior a
 * `ahora`) o, si todos terminaron, el menor de todos; 0 si es gratis o no hay precios.
 */
export function precioMinimoLocal(estado, ahora) {
  if (!estado.cobraEntrada) return 0
  const precios = estado.tipos.map((t) => ({ precio: aNumero(t.precio), hasta: t.ventaHasta })).filter((t) => t.precio !== null && t.precio > 0)
  if (precios.length === 0) return 0
  const limite = ahora ? `${fechaLocal(ahora)}T${dosDigitos(ahora.getHours())}:${dosDigitos(ahora.getMinutes())}` : ''
  const vigentes = precios.filter((t) => !t.hasta || !limite || t.hasta > limite)
  return Math.min(...(vigentes.length > 0 ? vigentes : precios).map((t) => t.precio))
}

/**
 * Evento con la forma de la API para dibujar la `EventoCard` y el hero del detalle con los datos locales.
 * `lugar` aporta el nombre y el tipo; `id` es el del borrador (las fotos se piden con su sesión).
 */
export function eventoParaVistaPrevia(estado, { id = 'vista-previa', lugar = null, ahora = null } = {}) {
  const nombres = estado.fotos.filter((f) => f.estado === 'lista').map((f) => f.nombre)
  const cobra = estado.cobraEntrada
  return {
    id,
    titulo: estado.titulo.trim() || 'Tu evento',
    contenido: estado.descripcion,
    lugarId: estado.lugarId,
    lugarNombre: lugar?.nombre ?? '',
    tipoLugar: lugar?.tipo ?? null,
    localidad: lugar?.localidad ?? null,
    generos: [...estado.generos],
    fechaEvento: estado.fecha ? `${estado.fecha}T${estado.hora || '00:00'}:00` : null,
    horaEvento: estado.hora || null,
    imagenPortada: nombres[0] ?? '',
    imagenes: nombres,
    cobraEntrada: cobra,
    tiposEntrada: tiposParaApi(estado),
    precioMinimo: precioMinimoLocal(estado, ahora),
    verificacionEdad: estado.verificacionEdad,
    edadMinima: estado.verificacionEdad ? aEntero(estado.edadMinima) : null,
    ubicacion: estado.ubicacionPropia ? { direccion: estado.direccion.trim(), propia: true, verificada: false } : lugar?.direccion ? { direccion: lugar.direccion, propia: false, verificada: Boolean(lugar.ubicacionVerificada) } : null,
    likes: 0,
  }
}
