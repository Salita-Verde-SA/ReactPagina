export class UserService {
  static async obtenerUsuario(userId) {
    try {
      const response = await fetch(`http://localhost:8090/api/usuarios/${userId}`, {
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
      const response = await fetch(`http://localhost:8090/api/usuarios/username/${username}`, {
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
      const usuario = await this.obtenerUsuario(userId);
      // Los seguidores son IDs, necesitamos obtener los datos completos
      const seguidoresPromises = usuario.seguidores.map(seguidorId => 
        this.obtenerUsuario(seguidorId).catch(() => null) // Ignorar errores de usuarios no encontrados
      );
      const seguidores = await Promise.all(seguidoresPromises);
      return seguidores.filter(seguidor => seguidor !== null);
    } catch (error) {
      console.error('Error al obtener seguidores:', error);
      return [];
    }
  }

  static async obtenerSeguidos(userId) {
    try {
      const usuario = await this.obtenerUsuario(userId);
      // Los seguidos son IDs, necesitamos obtener los datos completos
      const seguidosPromises = usuario.seguidos.map(seguidoId => 
        this.obtenerUsuario(seguidoId).catch(() => null) // Ignorar errores de usuarios no encontrados
      );
      const seguidos = await Promise.all(seguidosPromises);
      return seguidos.filter(seguido => seguido !== null);
    } catch (error) {
      console.error('Error al obtener seguidos:', error);
      return [];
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
