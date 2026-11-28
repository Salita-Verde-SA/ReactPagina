import { api } from './api'
import { EVENTO_SALIO_GRUPO } from '../utils/eventosChat'

/** Cuerpo de un envío compartido: solo lo que tiene valor (destinatarios, grupos y un texto no vacío). */
function cuerpoCompartir(destinatarios, texto, grupos) {
  const cuerpo = {}
  if (destinatarios?.length) cuerpo.destinatarios = destinatarios
  if (grupos?.length) cuerpo.grupos = grupos
  if (typeof texto === 'string' && texto.trim()) cuerpo.texto = texto
  return cuerpo
}

/** Chat 1:1 entre amigos. Todo sobre `api.*`; los errores se propagan como `ApiError`. `opciones` admite `{ signal }`. */
export const chatService = {
  listar: (page = 0, size = 50, opciones) => api.get(`/conversaciones?page=${page}&size=${size}`, opciones),
  /** Amigos mutuos a quienes se puede escribir, filtrados por nombre/usuario. */
  candidatos: (q, opciones, size = 10) => api.get(`/conversaciones/candidatos?q=${encodeURIComponent(q)}&size=${size}`, opciones),
  obtener: (id, opciones) => api.get(`/conversaciones/${id}`, opciones),
  /** Obtiene o crea la conversación con un amigo. */
  iniciar: (usuarioId) => api.post('/conversaciones', { usuarioId }),
  mensajes(id, { antesDe, despuesDe, tamanio, cambiosDesde } = {}, opciones) {
    const consulta = new URLSearchParams()
    if (antesDe) consulta.set('antesDe', antesDe)
    if (despuesDe) consulta.set('despuesDe', despuesDe)
    if (tamanio) consulta.set('tamanio', String(tamanio))
    if (cambiosDesde) consulta.set('cambiosDesde', cambiosDesde)
    const texto = consulta.toString()
    return api.get(`/conversaciones/${id}/mensajes${texto ? `?${texto}` : ''}`, opciones)
  },
  /** Elimina un mensaje: `alcance` 'todos' devuelve la lápida (200); 'mi' lo oculta solo para mí (204, `null`). */
  eliminar: (id, mensajeId, alcance) => api.delete(`/conversaciones/${id}/mensajes/${mensajeId}?alcance=${alcance}`),
  enviar: (id, texto) => api.post(`/conversaciones/${id}/mensajes`, { texto }),
  /**
   * Comparte un evento por mensaje privado con hasta 7 amigos y 3 grupos: `{ enviados: [{usuarioId, conversacionId}],
   * noEnviados, gruposNoEnviados }`. `texto` es opcional (sin texto o en blanco no se envía).
   */
  compartirEvento: (publicacionId, destinatarios, texto, grupos) =>
    api.post(`/publicaciones/${publicacionId}/compartir`, cuerpoCompartir(destinatarios, texto, grupos)),
  /** Igual que `compartirEvento` para un lugar público. */
  compartirLugar: (lugarId, destinatarios, texto, grupos) =>
    api.post(`/lugares/${lugarId}/compartir`, cuerpoCompartir(destinatarios, texto, grupos)),
  /** Igual que `compartirEvento` para el perfil de una persona (por id). */
  compartirPerfil: (usuarioId, destinatarios, texto, grupos) =>
    api.post(`/usuarios/${usuarioId}/compartir`, cuerpoCompartir(destinatarios, texto, grupos)),
  // ---- grupos
  /** Crea un grupo solo con amigos: `{ conversacion, noAgregados }`. */
  crearGrupo: ({ nombre, miembros }) => api.post('/conversaciones/grupos', { nombre, miembros }),
  editarGrupo: (id, nombre) => api.patch(`/conversaciones/${id}/grupo`, { nombre }),
  subirFotoGrupo(id, archivo) {
    const datos = new FormData()
    datos.append('archivo', archivo)
    return api.post(`/conversaciones/${id}/foto`, datos)
  },
  quitarFotoGrupo: (id) => api.delete(`/conversaciones/${id}/foto`),
  miembros: (id, opciones) => api.get(`/conversaciones/${id}/miembros`, opciones),
  agregarMiembros: (id, usuarios) => api.post(`/conversaciones/${id}/miembros`, { usuarios }),
  quitarMiembro: (id, usuarioId) => api.delete(`/conversaciones/${id}/miembros/${usuarioId}`),
  cambiarAdmin: (id, usuarioId, admin) => api.patch(`/conversaciones/${id}/miembros/${usuarioId}`, { admin }),
  /** Sale del grupo y avisa a la lista para que lo quite. */
  async salir(id) {
    await api.post(`/conversaciones/${id}/salir`)
    window.dispatchEvent(new CustomEvent(EVENTO_SALIO_GRUPO, { detail: { id } }))
  },
  /** Amigos aptos que aún no están en el grupo (solo administradores). */
  candidatosDeGrupo: (grupoId, q, opciones) =>
    api.get(`/conversaciones/candidatos?grupo=${encodeURIComponent(grupoId)}&q=${encodeURIComponent(q ?? '')}&size=20`, opciones),
  /** Avisa "estoy escribiendo" (el servidor lo recuerda ~5 s en memoria). */
  escribiendo: (id) => api.post(`/conversaciones/${id}/escribiendo`),
  /** Conversaciones donde alguien visible está escribiendo ahora: `{ conversaciones: [{ id, personas: [{ id, nombre }] }] }`. */
  escribiendoLista: (opciones) => api.get('/conversaciones/escribiendo', opciones),
  async marcarLeidos(id) {
    const respuesta = await api.post(`/conversaciones/${id}/leidos`)
    return respuesta?.cantidad ?? 0
  },
  async noLeidos(opciones) {
    const respuesta = await api.get('/conversaciones/no-leidos', opciones)
    return respuesta?.cantidad ?? 0
  },
}
