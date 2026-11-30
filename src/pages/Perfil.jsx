import { useState, useContext, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../hooks/useAuth';
import { UserService } from '../services/UserService'; // Import the new service

import ProfilePicModal from '../components/ProfilePicModal.jsx';
import HojaCompartir from '../components/evento/HojaCompartir';
import CabeceraPerfil from '../components/perfil/CabeceraPerfil';
import NombreUsuario from '../components/ui/NombreUsuario';
import Boton from '../components/ui/Boton';
import BotonCircular from '../components/ui/BotonCircular';
import Campo from '../components/ui/Campo';
import SeccionesPerfil from '../components/perfil/SeccionesPerfil';
import OrganizarPerfil from '../components/perfil/OrganizarPerfil';
import { useSeccionesPerfil } from '../hooks/useSeccionesPerfil';
import { perfilSecciones, TEXTOS } from '../utils/textos';
import '../css/paginas/perfil.css';
import { construirUrl } from '../services/api';
import { esGerente } from '../utils/roles';
import { comentarioDeEnlace } from '../utils/enlacesFoto';

// 2. DATOS PARA LAS FOTOS PREDEFINIDAS DEL MODAL
const predefinedPics = [
  { id: 'p1', url: '/img/Avatars/Avatar 1.jpg', alt: 'Avatar 1' },
  { id: 'p2', url: '/img/Avatars/Avatar 2.jpg', alt: 'Avatar 2' },
  { id: 'p3', url: '/img/Avatars/Avatar 3.jpg', alt: 'Avatar 3' },
  { id: 'p4', url: '/img/Avatars/Avatar 4.jpg', alt: 'Avatar 4' },
  { id: 'p5', url: '/img/Avatars/Avatar 5.jpg', alt: 'Avatar 5' },
  { id: 'p6', url: '/img/Avatars/Avatar 6.jpg', alt: 'Avatar 6' },
  { id: 'p7', url: '/img/Avatars/Avatar 7.jpg', alt: 'Avatar 7' },
  { id: 'p8', url: '/img/Avatars/Avatar 8.jpg', alt: 'Avatar 8' },
  { id: 'p9', url: '/img/Avatars/Avatar 9.jpg', alt: 'Avatar 9' },
  { id: 'p10', url: '/img/Avatars/Avatar 10.jpg', alt: 'Avatar 10' },
  { id: 'p11', url: '/img/Avatars/Avatar 11.jpg', alt: 'Avatar 11' },
  { id: 'p12', url: '/img/Avatars/Avatar 12.jpg', alt: 'Avatar 12' },
];

// 3. CAMBIADO DE UserProfile a Perfil
function Perfil() {
  const { showModal } = useContext(ModalContext);
  const { usuario, actualizarUsername, actualizarFotoPerfil } = useAuth();
  
  // Inicializar con el username del usuario o valor por defecto
  const [displayName, setDisplayName] = useState(usuario?.username || 'Cargando...');
  const [isEditingName, setIsEditingName] = useState(false);
  const [editedName, setEditedName] = useState('');
  const [errorNombre, setErrorNombre] = useState('');
  const [tituloFototeca, setTituloFototeca] = useState(usuario?.tituloFototeca || 'Fototeca');

  // Updated stats state to use real data
  const [stats, setStats] = useState({
    followers: '0',
    following: 0,
  });
  // Check-ins = eventos pasados a los que fui (derivado de las asistencias en el servidor)
  const [checkIns, setCheckIns] = useState(0);
  const [organizando, setOrganizando] = useState(false);
  const [compartiendo, setCompartiendo] = useState(false);
  // Una sola petición con las secciones visibles, en el orden elegido por el dueño
  const secciones = useSeccionesPerfil(usuario?.id);
  const [parametros, setParametros] = useSearchParams();

  const [profilePic, setProfilePic] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New states for followers/following data
  const [isLoadingStats, setIsLoadingStats] = useState(true);

  // Load user stats (followers/following) from API
  useEffect(() => {
    const cargarEstadisticasUsuario = async () => {
      if (usuario && usuario.id) {
        try {
          setIsLoadingStats(true);
          
          // Get followers and following counts
          const { seguidores, siguiendo, checkIns: asistidos } = await UserService.contarSeguidoresYSeguidos(usuario.id);
          
          setStats({
            followers: seguidores.toLocaleString(), // Format with commas for large numbers
            following: siguiendo,
          });
          setCheckIns(asistidos ?? 0);
        } catch (error) {
          console.error('Error al cargar estadísticas:', error);
          showModal(TEXTOS.errorTitulo, 'No se pudieron cargar las estadísticas del perfil.', 'error');
        } finally {
          setIsLoadingStats(false);
        }
      }
    };

    cargarEstadisticasUsuario();
  }, [usuario, showModal]);

  // Cargar foto de perfil del usuario
  useEffect(() => {
    if (usuario && usuario.id) {
      // Actualizar el displayName solo si es diferente
      if (usuario.username && usuario.username !== displayName) {
        setDisplayName(usuario.username);
      }
      
      // Cargar foto de perfil - Solo si tiene una foto válida
      if (usuario.fotoPerfil && usuario.fotoPerfil.trim() !== '' && usuario.fotoPerfil !== 'null') {
        const timestamp = Date.now();
        const fotoPerfil = construirUrl(`/usuarios/${usuario.id}/foto-perfil?t=${timestamp}`);
        
        // Verificar si la imagen existe antes de establecerla
        const img = new Image();
        img.onload = () => {
          setProfilePic(fotoPerfil);
        };
        img.onerror = () => {
          // Si falla, usar null para mostrar el icono
          setProfilePic(null);
        };
        img.src = fotoPerfil;
      } else {
        // Si no tiene foto válida, usar null para mostrar el icono
        setProfilePic(null);
      }
    }
  }, [usuario]);

  // Título de la Fototeca: lo guarda el servidor y devuelve el efectivo (vacío = "Fototeca")
  const guardarTituloFototeca = async (titulo) => {
    const { titulo: efectivo } = await UserService.renombrarFototeca(titulo);
    setTituloFototeca(efectivo);
  };

  const toggleEditName = () => {
    if (!isEditingName) {
      setEditedName(displayName);
    }
    setErrorNombre('');
    setIsEditingName(!isEditingName);
  };

  const handleSaveName = async () => {
    const newName = editedName.trim();
    if (newName === "") {
      setErrorNombre("El nombre de usuario no puede estar vacío.");
      return;
    }
    if (newName.length > 11) {
      setErrorNombre("El nombre no puede tener más de 11 caracteres.");
      return;
    }
    setErrorNombre('');
    
    // Usar la función del contexto en lugar de fetch directo
    const resultado = await actualizarUsername(newName);
    
    if (resultado.exito) {
      setDisplayName(newName);
      setIsEditingName(false);
      showModal("Nombre Actualizado", `Tu nombre de usuario ahora es ${newName}.`, "success");
    } else {
      showModal(TEXTOS.errorTitulo, resultado.mensaje || "No se pudo actualizar el nombre de usuario.", "error");
    }
  };

  // 5. NUEVOS MANEJADORES PARA EL MODAL
  const handleOpenModal = () => setIsModalOpen(true);
  const handleCloseModal = () => setIsModalOpen(false);

  const handleSelectPic = async (selectedFile) => {
    try {
      handleCloseModal();
      
      // selectedFile ahora siempre es un File object (JPG)
      // Ya no necesitamos verificar si es URL local o archivo
      
      // Usar la función del contexto para subir
      const resultado = await actualizarFotoPerfil(selectedFile);
      
      if (resultado.exito) {
        const timestamp = Date.now();
        setProfilePic(construirUrl(`/usuarios/${usuario.id}/foto-perfil?t=${timestamp}`));
        showModal('Foto Actualizada', 'Tu foto de perfil ha sido cambiada exitosamente.', 'success');
      } else {
        throw new Error(resultado.mensaje);
      }
    } catch (error) {
      console.error('Error al actualizar foto:', error);
      showModal(TEXTOS.errorTitulo, 'No se pudo actualizar la foto de perfil. Intentá de nuevo.', 'error');
    }
  };

  // Badge de administrador (boliche): se muestra a los gerentes de lugar
  const mostrarBadgeAdmin = esGerente(usuario);
  const nombreCompleto = [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || displayName;

  const editorUsuario = isEditingName ? (
    <div className="perfil-edicion">
      <Campo
        etiqueta="Nombre de usuario"
        value={editedName}
        onChange={(e) => setEditedName(e.target.value)}
        maxLength={11}
        error={errorNombre}
        autoFocus
      />
      <div className="perfil-edicion__botones">
        <Boton variante="primario" onClick={handleSaveName}>Guardar</Boton>
        <Boton variante="secundario" onClick={toggleEditName}>Cancelar</Boton>
      </div>
    </div>
  ) : (
    <p className="perfil-usuario-editor">
      <NombreUsuario verificado={usuario?.verificado === true} tamanio="md">
        @{displayName}
      </NombreUsuario>
      <BotonCircular etiqueta="Editar nombre de usuario" icono="editar" tamanio="sm" className="ui-circular--plano" onClick={toggleEditName} />
    </p>
  );

  return (
    <div className="ui-pagina perfil">
      <CabeceraPerfil
        estado={{ enLinea: true }}
        nombre={nombreCompleto}
        foto={profilePic}
        esGerente={mostrarBadgeAdmin}
        estadisticas={{ seguidores: stats.followers, seguidos: stats.following, checkIns, cargando: isLoadingStats }}
        hrefSeguidores="/conexiones/seguidores"
        hrefSeguidos="/conexiones/seguidos"
        usuarioEditor={editorUsuario}
        bio={usuario?.bio}
        verificado={usuario?.verificado === true}
        onCompartir={() => setCompartiendo(true)}
        onCambiarFoto={handleOpenModal}
        accion={
          <>
            <Boton variante="secundario" to="/editar-perfil">Editar perfil</Boton>
            <Boton variante="secundario" onClick={() => setOrganizando(true)}>{perfilSecciones.organizar.boton}</Boton>
          </>
        }
      />

      <SeccionesPerfil
        usuarioId={usuario?.id}
        nombre={nombreCompleto}
        propia
        secciones={secciones.secciones}
        cargando={secciones.cargando}
        error={secciones.error}
        prohibido={secciones.prohibido}
        onReintentar={secciones.reintentar}
        tituloFototeca={tituloFototeca}
        onGuardarFototeca={guardarTituloFototeca}
        duenio={{ nombre: nombreCompleto, username: displayName, foto: profilePic, verificado: usuario?.verificado === true }}
        fotoInicial={parametros.get('foto')}
        albumInicial={parametros.get('album')}
        comentarioInicial={comentarioDeEnlace(parametros)}
        onFotoInicialAbierta={() => setParametros((p) => { const n = new URLSearchParams(p); n.delete('foto'); n.delete('album'); n.delete('comentario'); return n }, { replace: true })}
      />

      {organizando && <OrganizarPerfil onCerrar={() => setOrganizando(false)} onGuardado={secciones.recargar} />}

      {compartiendo && usuario && (
        <HojaCompartir
          contenido={{ tipo: 'perfil', perfil: { ...usuario, username: displayName } }}
          onCerrar={() => setCompartiendo(false)}
        />
      )}

      <ProfilePicModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        onSelect={handleSelectPic}
        predefinedPics={predefinedPics}
      />
    </div>
  );
}

export default Perfil;
