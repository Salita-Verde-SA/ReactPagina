import { useState, useContext, useEffect } from 'react';
import { ModalContext } from '../context/ModalContext';
import { useAuth } from '../context/AuthContext';
import { UserService } from '../services/UserService'; // Import the new service

import ProfilePicModal from '../components/ProfilePicModal.jsx';
import CabeceraPerfil from '../components/perfil/CabeceraPerfil';
import Boton from '../components/ui/Boton';
import BotonCircular from '../components/ui/BotonCircular';
import Campo from '../components/ui/Campo';
import SeccionCabecera from '../components/ui/SeccionCabecera';
import '../css/paginas/perfil.css';
import { construirUrl } from '../services/api';
import { esGerente } from '../utils/roles';

// --- DATOS (LOS MISMOS QUE TENÍAS) ---
const favoritePlaces = [
  { img: '/img/Lugares/Wabi.jpg', alt: 'Wabi', label: 'Wabi', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Bodega Santa Ana', label: 'Bodega Santa Ana', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Teatro Mendoza', label: 'Teatro Mendoza', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Maldito Perro', label: 'Maldito Perro', link: '#' },
  { img: '/img/Lugares/Wabi.jpg', alt: 'Brader', label: 'Brader', link: '#' },
];

const pinnedActivity = [
  { id: 1, img: '/img/Lugares/Wabi.jpg', title: 'Mi noche en Wabi', type: 'Reseña Destacada' },
  { id: 2, img: '/img/Lugares/Wabi.jpg', title: 'Imperdible: Teatro', type: 'Check-in Favorito' },
  { id: 3, img: '/img/Lugares/Wabi.jpg', title: 'Tragos con amigos', type: 'Recuerdo' },
];

const recentActivity = [
  { id: 1, img: '/img/Lugares/Wabi.jpg', title: 'Degustación', type: 'Check-in' },
  { id: 2, img: '/img/Lugares/Wabi.jpg', title: 'Concierto en vivo', type: 'Foto' },
  { id: 3, img: '/img/Lugares/Wabi.jpg', title: 'After office', type: 'Foto' },
  { id: 4, img: '/img/Lugares/Wabi.jpg', title: 'Noche en Wabi', type: 'Reseña' },
  { id: 5, img: '/img/Lugares/Wabi.jpg', title: 'Tarde de Teatro', type: 'Check-in' },
];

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

  // Updated stats state to use real data
  const [stats, setStats] = useState({
    followers: '0',
    following: 0,
    checkIns: 88 // Keep checkIns static for now or get from usuario.cantidadEventosAsistidos
  });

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
          const { seguidores, siguiendo } = await UserService.contarSeguidoresYSeguidos(usuario.id);
          
          // Get checkIns from user data if available
          const checkIns = usuario.cantidadEventosAsistidos || 0;

          setStats({
            followers: seguidores.toLocaleString(), // Format with commas for large numbers
            following: siguiendo,
            checkIns: checkIns
          });
        } catch (error) {
          console.error('Error al cargar estadísticas:', error);
          showModal('Error', 'No se pudieron cargar las estadísticas del perfil.', 'error');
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
      showModal("Error", resultado.mensaje || "No se pudo actualizar el nombre de usuario.", "error");
    }
  };

  const handleShareProfile = () => {
    const profileURL = window.location.href;
    const profileTitle = document.title;

    if (navigator.share) {
      navigator.share({
        title: profileTitle,
        url: profileURL
      }).catch((error) => console.error('Error al compartir:', error));
    } else {
      navigator.clipboard.writeText(profileURL)
        .then(() => {
            // Reemplaza alert con showModal
            showModal('Enlace Copiado', '¡Enlace del perfil copiado al portapapeles!', 'info');
        })
        .catch(err => {
            console.error('Error al copiar:', err);
            // Opcional: Mostrar error con modal si falla la copia
            showModal('Error al Copiar', 'No se pudo copiar el enlace al portapapeles.', 'error');
        });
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
      showModal('Error', 'No se pudo actualizar la foto de perfil. Por favor, intenta de nuevo.', 'error');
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
      @{displayName}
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
        estadisticas={{ seguidores: stats.followers, seguidos: stats.following, checkIns: stats.checkIns, cargando: isLoadingStats }}
        hrefSeguidores="/conexiones/seguidores"
        hrefSeguidos="/conexiones/seguidos"
        usuarioEditor={editorUsuario}
        onCompartir={handleShareProfile}
        onCambiarFoto={handleOpenModal}
        accion={<Boton variante="secundario" to="/editar-perfil">Editar perfil</Boton>}
      />

      <section className="perfil-seccion" aria-labelledby="perfil-lugares">
        <SeccionCabecera id="perfil-lugares" titulo="Tus lugares favoritos" />
        <ul className="perfil-grilla">
          {favoritePlaces.map((lugar) => (
            <li key={lugar.label} className="perfil-tarjeta">
              <img src={lugar.img} alt={lugar.alt} />
              <strong>{lugar.label}</strong>
            </li>
          ))}
        </ul>
      </section>

      <section className="perfil-seccion" aria-labelledby="perfil-fijada">
        <SeccionCabecera id="perfil-fijada" titulo="Actividad fijada" />
        <ul className="perfil-grilla">
          {pinnedActivity.map((activity) => (
            <li key={activity.id} className="perfil-tarjeta">
              <img src={activity.img} alt={activity.title} />
              <strong>{activity.title}</strong>
              <span>{activity.type}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="perfil-seccion" aria-labelledby="perfil-reciente">
        <SeccionCabecera id="perfil-reciente" titulo="Actividad reciente" />
        <ul className="perfil-lista">
          {recentActivity.map((activity) => (
            <li key={activity.id} className="perfil-fila">
              <img src={activity.img} alt={activity.title} />
              <div>
                <strong>{activity.title}</strong>
                <span>{activity.type}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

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
