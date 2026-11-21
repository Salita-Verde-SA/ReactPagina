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
   * Actualiza los datos propios del usuario (PUT /usuarios/{id}: nombre, apellido, email, localidad).
   * Lanza `ApiError` con el mensaje del backend (p. ej. 409 si el email ya existe).
   */
  static actualizarUsuario(userId, datos) {
    return api.put(`/usuarios/${encodeURIComponent(userId)}`, datos);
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

  static async obtenerSeguidores(userId) {
    try {
      const response = await apiFetch(`/usuarios/${userId}/seguidores/detalles`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener seguidores');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener seguidores:', error);
      return [];
    }
  }

  static async obtenerSeguidos(userId) {
    try {
      const response = await apiFetch(`/usuarios/${userId}/seguidos/detalles`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener seguidos');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener seguidos:', error);
      return [];
    }
  }

  static async obtenerSeguidosDetalles(userId) {
    try {
      const response = await apiFetch(`/usuarios/${userId}/seguidos/detalles`, {
        credentials: 'include'
      });
      if (!response.ok) throw new Error('Error al obtener seguidos');
      return await response.json();
    } catch (error) {
      console.error('Error al obtener seguidos:', error);
      return [];
    }
  }

  static async eliminarSeguidor(userId, seguidorId) {
    try {
      const response = await apiFetch(
        `/usuarios/${userId}/eliminar-seguidor/${seguidorId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );
      if (!response.ok) throw new Error('Error al eliminar seguidor');
      return await response.json();
    } catch (error) {
      console.error('Error al eliminar seguidor:', error);
      throw error;
    }
  }

  static async contarSeguidoresYSeguidos(userId) {
    try {
      const usuario = await this.obtenerUsuario(userId);
      return {
        seguidores: usuario.cantidadSeguidores ?? 0,
        siguiendo: usuario.cantidadSeguidos ?? 0
      };
    } catch (error) {
      console.error('Error al contar seguidores y seguidos:', error);
      return { seguidores: 0, siguiendo: 0 };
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
