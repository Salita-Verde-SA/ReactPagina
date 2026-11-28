/** Funciones puras de los grupos de chat: texto de los mensajes de sistema, rachas, "escribiendo" y vista previa. */
import { chatBorrado, chatGrupos } from './textos'
import { vistaPreviaLista } from './chat'
import { construirUrl } from '../services/api'

const T = chatGrupos.sistema
const llenar = (plantilla, datos) => plantilla.replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? '')

/** "Alguien" si el visor no ve a la persona; si no, su nombre. */
const nombreDe = (p) => (p?.alguien ? chatGrupos.alguien : (p?.nombre ?? chatGrupos.alguien))

/** "Juan", "Juan y 2 más": la primera persona que no es el visor y cuántas siguen. */
function lista(objetivos) {
  const otros = (objetivos ?? []).filter((p) => !p.esVos)
  const base = otros.length > 0 ? otros : (objetivos ?? [])
  if (base.length === 0) return ''
  return nombreDe(base[0]) + (base.length > 1 ? T.yMas(base.length - 1) : '')
}

/** Texto de un mensaje de sistema (`sistema` de la API). Texto vacío si falta o la acción no se conoce. */
export function textoSistema(sistema) {
  if (!sistema) return ''
  const { accion, actor, objetivos = [], nombre } = sistema
  const actorVos = actor?.esVos === true
  const objetivoVos = objetivos.some((p) => p.esVos)
  const datos = { actor: nombreDe(actor), lista: lista(objetivos), nombre: nombre ?? '' }
  switch (accion) {
    case 'CREADO':
      return llenar(actorVos ? T.creoVos : T.creo, datos)
    case 'AGREGADO':
      if (actorVos) return llenar(T.agregoVos, datos)
      return llenar(objetivoVos ? T.agregoTe : T.agrego, datos)
    case 'QUITADO':
      if (actorVos) return llenar(T.quitoVos, datos)
      return llenar(objetivoVos ? T.quitoTe : T.quito, datos)
    case 'SALIO':
      return llenar(actorVos || objetivoVos ? T.salioVos : T.salio, { ...datos, actor: nombreDe(actor ?? objetivos[0]) })
    case 'NOMBRE':
      return llenar(actorVos ? T.nombreVos : T.nombre, datos)
    case 'FOTO':
      return llenar(actorVos ? T.fotoVos : T.foto, datos)
    case 'ADMIN_NOMBRADO':
      return llenar(objetivoVos ? T.adminVos : T.admin, datos)
    default:
      return ''
  }
}

/**
 * Marca el primer mensaje de cada racha (mensajes consecutivos del mismo autor): `[{ mensaje, inicioRacha }]`.
 * Un mensaje de sistema corta la racha y nunca la inicia.
 */
export function rachas(mensajes) {
  let anterior = null
  return mensajes.map((mensaje) => {
    if (mensaje.tipo === 'SISTEMA') {
      anterior = null
      return { mensaje, inicioRacha: false }
    }
    const inicioRacha = mensaje.autorId !== anterior
    anterior = mensaje.autorId
    return { mensaje, inicioRacha }
  })
}

/** "Ana está escribiendo…", "Ana y Juan están escribiendo…" o "Varias personas están escribiendo…". */
export function textoEscribiendo(personas) {
  const E = chatGrupos.escribiendo
  const quienes = personas ?? []
  if (quienes.length === 0) return ''
  if (quienes.length === 1) return llenar(E.uno, { a: quienes[0].nombre })
  if (quienes.length === 2) return llenar(E.dos, { a: quienes[0].nombre, b: quienes[1].nombre })
  return E.varias
}

const PREVIA_COMPARTIDA = {
  EVENTO: { vos: 'compartioVos', otro: 'compartio' },
  LUGAR: { vos: 'compartioVosLugar', otro: 'compartioLugar' },
  PERFIL: { vos: 'compartioVosPerfil', otro: 'compartioPerfil' },
}

/**
 * Vista previa de la lista: en un grupo lleva el autor ("Ana: hola" / "Vos: hola"), un evento compartido solo dice
 * que se compartió, una lápida no lleva el texto original y un mensaje de sistema usa su frase. Una directa conserva
 * el formato de siempre.
 */
export function vistaPrevia(conversacion, usuarioId) {
  const u = conversacion?.ultimoMensaje
  if (!u) return ''
  if (conversacion.tipo !== 'GRUPO') return vistaPreviaLista(u, usuarioId)
  if (u.tipo === 'SISTEMA') return textoSistema(u.sistema)
  const propio = u.autorId === usuarioId
  if (u.eliminado) return propio ? chatBorrado.lapidaPropia : chatBorrado.lapidaOtro
  const compartido = PREVIA_COMPARTIDA[u.tipo]
  if (compartido) {
    return propio
      ? `${chatGrupos.previa.vos}${chatGrupos.previa[compartido.vos]}`
      : llenar(chatGrupos.previa[compartido.otro], { autor: u.autor?.nombre ?? chatGrupos.alguien })
  }
  return propio ? `${chatGrupos.previa.vos}${u.texto}` : `${u.autor?.nombre ?? chatGrupos.alguien}: ${u.texto}`
}

/** URL de la foto de un grupo (solo la ven los miembros), con la versión para el caché; `null` si no tiene. */
export function urlFotoGrupo(id, grupo) {
  if (!grupo?.tieneFoto) return null
  return construirUrl(`/conversaciones/${id}/foto${grupo.fotoVersion ? `?v=${encodeURIComponent(grupo.fotoVersion)}` : ''}`)
}
