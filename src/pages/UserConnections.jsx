import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { UserService } from '../services/UserService';
import { useAuth } from '../context/AuthContext';
import { textoDeError } from '../utils/textos';
import { nombreVisible } from '../utils/usuarios';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import Alerta from '../components/ui/Alerta';
import Esqueleto from '../components/ui/Esqueleto';
import PerfilBloqueado from '../components/ui/PerfilBloqueado';
import ListaConexiones from '../components/social/ListaConexiones';
import '../css/paginas/amigos.css';

/** Seguidores o seguidos de otro usuario (`/perfil/:username/:tab`). */
function UserConnections() {
  const { username, tab } = useParams();
  const navigate = useNavigate();
  const { usuario: currentUser } = useAuth();

  const [perfil, setPerfil] = useState(null);
  const [error, setError] = useState(null);
  const activeTab = tab === 'seguidos' ? 'seguidos' : 'seguidores';

  useEffect(() => {
    let vigente = true;
    setPerfil(null);
    setError(null);
    UserService.perfilPorUsername(username)
      .then((datos) => vigente && setPerfil(datos))
      .catch((e) => {
        if (!vigente) return;
        if (e?.status === 404) navigate('/404', { replace: true });
        else setError(e);
      });
    return () => {
      vigente = false;
    };
  }, [username, navigate]);

  if (error) {
    return (
      <div className="ui-pagina amigos">
        <Alerta variante="error">{textoDeError(error, 'No pudimos cargar el perfil.')}</Alerta>
      </div>
    );
  }
  if (!perfil) {
    return (
      <div className="ui-pagina amigos">
        <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />
      </div>
    );
  }

  const opciones = [
    { valor: 'seguidores', etiqueta: 'Seguidores', to: `/perfil/${username}/seguidores` },
    { valor: 'seguidos', etiqueta: 'Siguiendo', to: `/perfil/${username}/seguidos` },
  ];

  return (
    <div className="ui-pagina amigos">
      <CabeceraPagina
        titulo={`Conexiones de ${nombreVisible(perfil)}`}
        volverA={`/perfil/${username}`}
        volverTexto="Volver al perfil"
      />
      <Segmentado etiqueta="Conexiones" opciones={opciones} valor={activeTab} />
      {perfil.nivel === 'RESTRINGIDO' ? (
        <PerfilBloqueado />
      ) : (
        <ListaConexiones
          usuarioId={perfil.id}
          tipo={activeTab}
          usuarioActualId={currentUser?.id}
          propia={currentUser?.id === perfil.id}
        />
      )}
    </div>
  );
}

export default UserConnections;
