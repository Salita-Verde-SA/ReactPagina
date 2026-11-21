import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { UserService } from '../services/UserService';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';
import { nombreVisible, urlFotoUsuario } from '../utils/usuarios';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import FilaUsuario from '../components/ui/FilaUsuario';
import BotonSeguir from '../components/ui/BotonSeguir';
import Esqueleto from '../components/ui/Esqueleto';
import EstadoVacio from '../components/ui/EstadoVacio';
import '../css/paginas/amigos.css';

function UserConnections() {
  const { username, tab } = useParams(); // tab puede ser 'seguidores' o 'seguidos'
  const navigate = useNavigate();
  const { usuario: currentUser } = useAuth();

  const [profileUser, setProfileUser] = useState(null);
  const [connections, setConnections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const activeTab = tab === 'seguidos' ? 'seguidos' : 'seguidores';

  // Cargar datos del usuario del perfil
  useEffect(() => {
    const cargarUsuario = async () => {
      try {
        const userData = await UserService.obtenerUsuarioPorUsername(username);
        setProfileUser(userData);
      } catch (error) {
        console.error('Error al cargar usuario:', error);
        navigate('/404');
      }
    };
    cargarUsuario();
  }, [username, navigate]);

  // Cargar conexiones cuando cambia el tab o el usuario
  useEffect(() => {
    const cargarConexiones = async () => {
      if (!profileUser) return;

      setIsLoading(true);
      try {
        if (activeTab === 'seguidores') {
          const data = await UserService.obtenerSeguidores(profileUser.id);
          setConnections(data);
        } else {
          const data = await UserService.obtenerSeguidos(profileUser.id);
          setConnections(data);
        }
      } catch (error) {
        console.error('Error al cargar conexiones:', error);
      } finally {
        setIsLoading(false);
      }
    };

    cargarConexiones();
  }, [profileUser, activeTab]);

  const handleFollowUser = async (userId) => {
    if (!currentUser) {
      navigate('/login');
      return;
    }

    try {
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        // Actualizar la lista si es necesario
        console.log('Usuario seguido exitosamente');
      }
    } catch (error) {
      console.error('Error al seguir usuario:', error);
    }
  };

  if (!profileUser) {
    return (
      <div className="ui-pagina amigos">
        <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />
      </div>
    );
  }

  const isOwnProfile = currentUser && currentUser.id === profileUser.id;
  const opciones = [
    { valor: 'seguidores', etiqueta: 'Seguidores', to: `/perfil/${username}/seguidores` },
    { valor: 'seguidos', etiqueta: 'Siguiendo', to: `/perfil/${username}/seguidos` },
  ];

  const cuerpo = () => {
    if (isLoading) return <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />;
    if (connections.length === 0) {
      return (
        <EstadoVacio
          icono="amigos"
          texto={activeTab === 'seguidores' ? 'Aún no tiene seguidores.' : 'Aún no sigue a nadie.'}
        />
      );
    }
    return (
      <ul className="amigos-lista">
        {connections.map((user) => {
          const esUsuarioActual = currentUser && currentUser.id === user.id;
          return (
            <li key={user.id}>
              <FilaUsuario
                nombre={nombreVisible(user)}
                username={user.username}
                foto={urlFotoUsuario(user)}
                to={`/perfil/${user.username}`}
                accion={
                  !isOwnProfile && !esUsuarioActual ? (
                    <BotonSeguir estado="seguir" nombre={nombreVisible(user)} onSeguir={() => handleFollowUser(user.id)} />
                  ) : null
                }
              />
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="ui-pagina amigos">
      <CabeceraPagina
        titulo={`Conexiones de ${nombreVisible(profileUser)}`}
        volverA={`/perfil/${username}`}
        volverTexto="Volver al perfil"
      />
      <Segmentado etiqueta="Conexiones" opciones={opciones} valor={activeTab} />
      {cuerpo()}
    </div>
  );
}

export default UserConnections;
