import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService';
import { apiFetch } from '../services/api';
import { nombreVisible, urlFotoUsuario } from '../utils/usuarios';
import { TEXTOS } from '../utils/textos';
import CabeceraPagina from '../components/ui/CabeceraPagina';
import Segmentado from '../components/ui/Segmentado';
import Buscador from '../components/ui/Buscador';
import FilaUsuario from '../components/ui/FilaUsuario';
import BotonSeguir from '../components/ui/BotonSeguir';
import Boton from '../components/ui/Boton';
import Icono from '../components/ui/Icono';
import Esqueleto from '../components/ui/Esqueleto';
import EstadoVacio from '../components/ui/EstadoVacio';
import '../css/paginas/amigos.css';

const OPCIONES = [
  { valor: 'buscar', etiqueta: 'Buscar', to: '/conexiones/busqueda' },
  { valor: 'seguidores', etiqueta: 'Seguidores', to: '/conexiones/seguidores' },
  { valor: 'seguidos', etiqueta: 'Siguiendo', to: '/conexiones/seguidos' },
];

/** Lista de usuarios: una fila por usuario con la acción que decide la página en su ranura. */
function ListaUsuarios({ usuarios, accion }) {
  return (
    <ul className="amigos-lista">
      {usuarios.map((user) => (
        <li key={user.id}>
          <FilaUsuario
            nombre={nombreVisible(user)}
            username={user.username}
            foto={urlFotoUsuario(user)}
            to={`/perfil/${user.username}`}
            accion={accion(user)}
          />
        </li>
      ))}
    </ul>
  );
}

const MIN_CARACTERES_BUSQUEDA = 2;

function AmigosBusquedaySolicitudes() {
  const { usuario: currentUser } = useAuth();
  const location = useLocation();
  
  // Determinar el tab activo basado en la ruta actual
  const determineActiveTab = () => {
    const path = location.pathname;
    if (path.includes('/seguidores')) return 'seguidores';
    if (path.includes('/seguidos')) return 'seguidos';
    if (path.includes('/busqueda')) return 'buscar';
    return 'buscar'; // Por defecto, mostrar búsqueda
  };
  
  const [activeTab, setActiveTab] = useState(determineActiveTab());
  const [seguidores, setSeguidores] = useState([]);
  const [seguidos, setSeguidos] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  // Actualizar tab cuando cambia la ruta
  useEffect(() => {
    setActiveTab(determineActiveTab());
  }, [location.pathname]);

  // Cargar seguidores/seguidos cuando cambia el tab
  useEffect(() => {
    const cargarDatos = async () => {
      if (!currentUser || !currentUser.id) return;

      if (activeTab === 'seguidores' || activeTab === 'seguidos') {
        setIsLoading(true);
        try {
          if (activeTab === 'seguidores') {
            const seguidoresData = await UserService.obtenerSeguidores(currentUser.id);
            setSeguidores(seguidoresData);
          } else if (activeTab === 'seguidos') {
            const seguidosData = await UserService.obtenerSeguidos(currentUser.id);
            setSeguidos(seguidosData);
          }
        } catch (error) {
          console.error('Error al cargar datos:', error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    cargarDatos();
  }, [currentUser, activeTab]);

  // Lógica de búsqueda "global" (para la pestaña 'buscar')
  const ejecutarBusqueda = async (termino) => {
    // El backend exige al menos 2 caracteres (400 si no)
    if (termino.trim().length < MIN_CARACTERES_BUSQUEDA) {
      setSearchResults([]);
      setIsSearching(false); 
      return;
    }

    setIsSearching(true);
    try {
      // La búsqueda se resuelve en el servidor (máx. 20, solo vista pública, sin descargar todos los usuarios)
      const response = await apiFetch(`/usuarios/buscar?q=${encodeURIComponent(termino.trim())}`, {
        credentials: 'include'
      });
      if (!response.ok) {
        setSearchResults([]);
        return;
      }
      const pagina = await response.json();
      const usuarios = Array.isArray(pagina?.contenido) ? pagina.contenido : [];

      setSearchResults(usuarios.filter(u => u.id !== currentUser?.id));
    } catch (error) {
      console.error('Error al buscar usuarios:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // useEffect para búsqueda "en vivo" (debouncing)
  useEffect(() => {
    // --- CAMBIO: Solo ejecutar la búsqueda API si estamos en 'buscar' ---
    if (activeTab !== 'buscar') {
      // Si no estamos en 'buscar', no hacemos nada aquí.
      // El filtrado de las otras listas se hace en el render.
      return;
    }
    // --- FIN CAMBIO ---

    const timerId = setTimeout(() => {
      ejecutarBusqueda(searchTerm);
    }, 500); 

    return () => {
      clearTimeout(timerId);
    };

  }, [searchTerm, currentUser, activeTab]); // Se ejecuta si cambia el término o el tab

  const handleFormSubmit = (e) => {
    e.preventDefault();
  };

  const handleRemoveFollower = async (userId) => {
    if (!currentUser) return;
    
    try {
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/eliminar-seguidor/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        setSeguidores(seguidores.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error al eliminar seguidor:', error);
    }
  };

  const handleUnfollow = async (userId) => {
    if (!currentUser) return;

    try {
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/dejar-seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        setSeguidos(seguidos.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error al dejar de seguir:', error);
    }
  };

  const handleFollowUser = async (userId) => {
    if (!currentUser) return;

    try {
      const response = await apiFetch(
        `/usuarios/${currentUser.id}/seguir/${userId}`,
        {
          method: 'POST',
          credentials: 'include'
        }
      );

      if (response.ok) {
        const userData = await UserService.obtenerUsuario(userId);
        setSeguidos([...seguidos, userData]);
        setSearchResults(searchResults.filter(u => u.id !== userId));
      }
    } catch (error) {
      console.error('Error al seguir usuario:', error);
    }
  };

  // --- INICIO CAMBIO: Listas filtradas para 'seguidores' y 'seguidos' ---
  // Filtramos las listas locales en base al searchTerm
  const filteredSeguidores = seguidores.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredSeguidos = seguidos.filter(user =>
    user.username.toLowerCase().includes(searchTerm.toLowerCase())
  );
  // --- FIN CAMBIO ---


  const cuerpo = () => {
    if (activeTab === 'buscar') {
      if (isSearching) return <Esqueleto variante="fila" lineas={3} etiqueta="Buscando…" />;
      if (searchResults.length > 0) {
        return (
          <ListaUsuarios
            usuarios={searchResults}
            accion={(user) => <BotonSeguir estado="seguir" nombre={nombreVisible(user)} onSeguir={() => handleFollowUser(user.id)} />}
          />
        );
      }
      return searchTerm.trim().length >= MIN_CARACTERES_BUSQUEDA ? (
        <EstadoVacio icono="buscar" texto={TEXTOS.busquedaVacia.texto} />
      ) : (
        <EstadoVacio icono="buscar" texto="Escribí al menos 2 caracteres para buscar." />
      );
    }

    const esSeguidores = activeTab === 'seguidores';
    const lista = esSeguidores ? seguidores : seguidos;
    const filtrada = esSeguidores ? filteredSeguidores : filteredSeguidos;
    if (isLoading) return <Esqueleto variante="fila" lineas={3} etiqueta="Cargando…" />;
    if (lista.length === 0) {
      return esSeguidores ? (
        <EstadoVacio icono="amigos" texto="Todavía no tenés seguidores." />
      ) : (
        <EstadoVacio
          icono="amigos"
          texto={TEXTOS.sinAmigos.texto}
          accion={{ texto: TEXTOS.sinAmigos.accion, to: '/conexiones/busqueda' }}
        />
      );
    }
    if (filtrada.length === 0) {
      return <EstadoVacio icono="buscar" texto={`No hay resultados para "${searchTerm}".`} />;
    }
    return esSeguidores ? (
      <ListaUsuarios
        usuarios={filtrada}
        accion={(user) => (
          <Boton variante="secundario" aria-label={`Eliminar seguidor ${nombreVisible(user)}`} onClick={() => handleRemoveFollower(user.id)}>
            <Icono nombre="usuario-x" /> Eliminar
          </Boton>
        )}
      />
    ) : (
      <ListaUsuarios
        usuarios={filtrada}
        accion={(user) => (
          <BotonSeguir estado="siguiendo" nombre={nombreVisible(user)} onDejarDeSeguir={() => handleUnfollow(user.id)} />
        )}
      />
    );
  };

  return (
    <div className="ui-pagina amigos">
      <CabeceraPagina titulo="Conexiones" subtitulo="Encontrá gente y mirá a quién seguís." />
      <Segmentado etiqueta="Conexiones" opciones={OPCIONES} valor={activeTab} />
      <Buscador
        valor={searchTerm}
        onCambio={setSearchTerm}
        onEnviar={() => {}}
        etiqueta="Buscar usuarios"
        placeholder="Buscar por nombre de usuario..."
      />
      {cuerpo()}
    </div>
  );
}

export default AmigosBusquedaySolicitudes;
