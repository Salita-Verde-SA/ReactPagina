import { api, apiFetch } from './api';

/** Arma `?a=1&b=2` omitiendo los valores vacíos (undefined, null o texto en blanco). */
function consulta(parametros) {
  const partes = Object.entries(parametros)
    .filter(([, valor]) => valor !== undefined && valor !== null && String(valor).trim() !== '')
    .map(([clave, valor]) => `${clave}=${encodeURIComponent(valor)}`)
  return partes.length ? `?${partes.join('&')}` : ''
}

export class UserService {
  /**
   * Actualiza los datos propios del usuario (PUT /usuarios/{id}: nombre, apellido, email, localidad, bio).
   * Lanza `ApiError` con el mensaje del backend (p. ej. 409 si el email ya existe).
   */
  static actualizarUsuario(userId, datos) {
    return api.put(`/usuarios/${encodeURIComponent(userId)}`, datos);
  }

  /** Renombra la sección Fototeca propia (PATCH /usuarios/me/fototeca); vacío = título por defecto. Devuelve `{ titulo }` efectivo. */
  static renombrarFototeca(titulo) {
    return api.patch('/usuarios/me/fototeca', { titulo });
  }

  /** Quita la foto de perfil propia (DELETE, 204): el avatar vuelve a las iniciales. */
  static quitarFotoPerfil(userId) {
    return api.delete(`/usuarios/${encodeURIComponent(userId)}/foto-perfil`);
  }

  static async obtenerUsuario(userId) {
    try {
      const response = await apiFetch(`/usuarios/${userId}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener usuario');
      return await response.json();
    } catch (error) {
      console.error('Error:', error);
      throw error;
    }
  }

  static async obtenerUsuarioPorUsername(username) {
    try {
      const response = await apiFetch(`/usuarios/username/${username}`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener usuario');
      return await response.json();
    } catch (error) {
      console.error('Error:', error);
      throw error;
    }
  }

  static async contarSeguidoresYSeguidos(userId) {
    try {
      const usuario = await this.obtenerUsuario(userId);
      return {
        seguidores: usuario.cantidadSeguidores ?? 0,
        siguiendo: usuario.cantidadSeguidos ?? 0,
        // eventos pasados a los que fue, derivados de las asistencias en el servidor
        checkIns: usuario.cantidadEventosAsistidos ?? 0
      };
    } catch (error) {
      console.error('Error al contar seguidores y seguidos:', error);
      return { seguidores: 0, siguiendo: 0, checkIns: 0 };
    }
  }

  // ---- Red social y privacidad: todo sobre `api.*` (los errores llegan como `ApiError`) ----

  /** Perfil de otro usuario por username: `PerfilResponse` (nivel COMPLETO | RESTRINGIDO) o 404/ApiError. */
  static perfilPorUsername(username) {
    return api.get(`/usuarios/username/${encodeURIComponent(username)}`)
  }

  /** Sigue (cuenta pública) o solicita (privada). Devuelve `{ estado: 'SIGUIENDO' | 'SOLICITADO' }`. */
  static seguir(id) {
    return api.post(`/usuarios/${encodeURIComponent(id)}/seguimiento`)
  }

  /** Deja de seguir o cancela la solicitud pendiente. Devuelve `{ estado: 'NINGUNO' }`. */
  static dejarDeSeguir(id) {
    return api.delete(`/usuarios/${encodeURIComponent(id)}/seguimiento`)
  }

  static relacion(id) {
    return api.get(`/usuarios/${encodeURIComponent(id)}/relacion`)
  }

  /** Seguidores del perfil que yo sigo: `{ total, muestra: [{ id, username, fotoPerfil }] }` (hasta 3). Solo con sesión. */
  static seguidoresEnComun(id) {
    return api.get(`/usuarios/${encodeURIComponent(id)}/seguidores-en-comun`)
  }

  static seguidores(id, page = 0, size) {
    return api.get(`/usuarios/${encodeURIComponent(id)}/seguidores${consulta({ page, size })}`)
  }

  static seguidos(id, page = 0, size) {
    return api.get(`/usuarios/${encodeURIComponent(id)}/seguidos${consulta({ page, size })}`)
  }

  static quitarSeguidor(seguidorId) {
    return api.delete(`/usuarios/me/seguidores/${encodeURIComponent(seguidorId)}`)
  }

  static solicitudesRecibidas(page = 0) {
    return api.get(`/usuarios/me/solicitudes/recibidas${consulta({ page })}`)
  }

  static solicitudesEnviadas(page = 0) {
    return api.get(`/usuarios/me/solicitudes/enviadas${consulta({ page })}`)
  }

  static aceptar(solicitudId) {
    return api.post(`/solicitudes/${encodeURIComponent(solicitudId)}/aceptar`)
  }

  static rechazar(solicitudId) {
    return api.post(`/solicitudes/${encodeURIComponent(solicitudId)}/rechazar`)
  }

  /** `{ privada, audienciaActividad, cantidadSeleccion }` */
  static privacidad() {
    return api.get('/usuarios/me/privacidad')
  }

  /** `cambios`: `{ privada?, audienciaActividad? }`. Devuelve también `solicitudesAceptadas`. */
  static cambiarPrivacidad(cambios) {
    return api.patch('/usuarios/me/privacidad', cambios)
  }

  static candidatos({ q, page = 0, size } = {}) {
    return api.get(`/usuarios/me/privacidad/candidatos${consulta({ q, page, size })}`)
  }

  static guardarSeleccion({ agregar = [], quitar = [] }) {
    return api.put('/usuarios/me/privacidad/seleccion', { agregar, quitar })
  }

  static bloquear(id) {
    return api.post(`/usuarios/${encodeURIComponent(id)}/bloqueo`)
  }

  static desbloquear(id) {
    return api.delete(`/usuarios/${encodeURIComponent(id)}/bloqueo`)
  }

  static bloqueados(page = 0) {
    return api.get(`/usuarios/me/bloqueados${consulta({ page })}`)
  }

  /** Búsqueda por prefijo de username o nombre (mínimo 2 caracteres): página de `UsuarioTarjetaResponse`. */
  static buscar(q, page = 0) {
    return api.get(`/usuarios/buscar${consulta({ q, page })}`)
  }
}
