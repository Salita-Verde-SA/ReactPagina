import { api, apiFetch } from './api';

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
        seguidores: usuario.seguidores ? usuario.seguidores.length : 0,
        siguiendo: usuario.seguidos ? usuario.seguidos.length : 0
      };
    } catch (error) {
      console.error('Error al contar seguidores y seguidos:', error);
      return { seguidores: 0, siguiendo: 0 };
    }
  }
}