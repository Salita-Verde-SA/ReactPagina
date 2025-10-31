import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLocalidad } from '../context/LocalidadContext';
import '../css/variables-globales.css';

function Header({ isDarkMode, toggleTheme }) {
    const { usuario, autenticado, logout } = useAuth();
    const { localidadSeleccionada, localidades, cambiarLocalidad, cargando: cargandoLocalidad } = useLocalidad();
    const navigate = useNavigate();

    const [isUserMenuVisible, setIsUserMenuVisible] = useState(false);
    const [isNotificationPanelVisible, setIsNotificationPanelVisible] = useState(false);
    const [isMobileMenuVisible, setIsMobileMenuVisible] = useState(false);
    const [fotoPerfil, setFotoPerfil] = useState('/img/profile.jpeg');

    const userMenuRef = useRef(null);
    const notificationPanelRef = useRef(null);
    const userButtonRef = useRef(null);
    const bellIconRef = useRef(null);
    const mobileMenuRef = useRef(null);
    const mobileMenuButtonRef = useRef(null);
    const location = useLocation();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (isUserMenuVisible && userMenuRef.current && !userMenuRef.current.contains(event.target) && userButtonRef.current && !userButtonRef.current.contains(event.target)) {
                setIsUserMenuVisible(false);
            }
            if (isNotificationPanelVisible && notificationPanelRef.current && !notificationPanelRef.current.contains(event.target) && bellIconRef.current && !bellIconRef.current.contains(event.target)) {
                setIsNotificationPanelVisible(false);
            }
            if (isMobileMenuVisible && mobileMenuRef.current && !mobileMenuRef.current.contains(event.target) && mobileMenuButtonRef.current && !mobileMenuButtonRef.current.contains(event.target)) {
                 const menuContainer = mobileMenuRef.current.closest('.menu-hamburguesa-contenedor');
                 if (menuContainer && !menuContainer.contains(event.target)){
                     toggleMobileMenu();
                 } else if (event.target === menuContainer){
                      toggleMobileMenu();
                 }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isUserMenuVisible, isNotificationPanelVisible, isMobileMenuVisible]);

    const toggleUserMenu = (event) => {
        event.stopPropagation();
        setIsUserMenuVisible(prev => !prev);
        setIsNotificationPanelVisible(false);
        setIsMobileMenuVisible(false);
    };

    const toggleNotificationPanel = (event) => {
        event.stopPropagation();
        if (typeof window !== 'undefined' && window.innerWidth <= 800) {
            setIsUserMenuVisible(false);
            setIsMobileMenuVisible(false);
            setIsNotificationPanelVisible(false);
            navigate('/notificaciones');
            return;
        }
        setIsNotificationPanelVisible(prev => !prev);
        setIsUserMenuVisible(false);
        setIsMobileMenuVisible(false);
    };

     const toggleMobileMenu = (event = null) => {
        if (event) event.stopPropagation();
        const newVisibility = !isMobileMenuVisible;
        setIsMobileMenuVisible(newVisibility);
        document.body.style.overflow = newVisibility ? 'hidden' : '';
        if (newVisibility) {
            setIsUserMenuVisible(false);
            setIsNotificationPanelVisible(false);
        }
    };

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && isMobileMenuVisible) {
                toggleMobileMenu();
            }
        };
        const handleResize = () => {
            if (window.innerWidth > 800 && isMobileMenuVisible) {
                 toggleMobileMenu();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        window.addEventListener('resize', handleResize);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('resize', handleResize);
            document.body.style.overflow = '';
        };
     }, [isMobileMenuVisible]);

    const closeAllMenus = () => {
        setIsUserMenuVisible(false);
        setIsNotificationPanelVisible(false);
        if (isMobileMenuVisible) {
             toggleMobileMenu();
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const handleLocalidadChange = (e) => {
        const nuevaLocalidad = e.target.value;
        console.log('Cambiando localidad a:', nuevaLocalidad);
        cambiarLocalidad(nuevaLocalidad);
    };

    // Actualizar localidad cuando cambie el usuario autenticado
    useEffect(() => {
        if (usuario && usuario.localidad && !cargandoLocalidad) {
            // Si la localidad del usuario es diferente a la seleccionada, actualizarla
            if (usuario.localidad !== localidadSeleccionada) {
                cambiarLocalidad(usuario.localidad);
            }
        }
    }, [usuario, cargandoLocalidad]);

    useEffect(() => {
        if (usuario && usuario.id) {
            // Solo intentar cargar si el usuario tiene foto de perfil válida
            if (usuario.fotoPerfil && usuario.fotoPerfil.trim() !== '' && usuario.fotoPerfil !== 'null') {
                const timestamp = Date.now();
                const fotoUrl = `http://localhost:8090/api/usuarios/${usuario.id}/foto-perfil?t=${timestamp}`;
                
                const img = new Image();
                img.onload = () => {
                    setFotoPerfil(fotoUrl);
                };
                img.onerror = () => {
                    console.log('Error al cargar foto de perfil en header, usando icono por defecto');
                    setFotoPerfil(null); // Usar null para mostrar el icono
                };
                img.src = fotoUrl;
            } else {
                // Si no tiene foto válida, usar null para mostrar el icono
                setFotoPerfil(null);
            }
        }
    }, [usuario]);

    return (
        <header className={isDarkMode ? '' : 'claro'}>
            <div className="header-izquierda">
                <select
                    className={`barra-navegacion-izquierda ${isDarkMode ? '' : 'claro'}`}
                    value={localidadSeleccionada}
                    onChange={handleLocalidadChange}
                >
                    {localidades.map(localidad => (
                        <option key={localidad.id} value={localidad.id}>
                            {localidad.nombre}
                        </option>
                    ))}
                </select>
                <div className="tema-claro-oscuro-header">
                    <i className={`bx bx-moon ${isDarkMode ? "mecer" : "oscuro"}`}></i>
                    <label className="interruptor" id="toggle">
                        <input type="checkbox" checked={!isDarkMode} onChange={toggleTheme} />
                        <span className="deslizador"></span>
                    </label>
                    <i className={`bx bx-sun ${isDarkMode ? "" : "girar oscuro"}`}></i>
                </div>
            </div>
            <div className="header-derecha">
                <div className="barra-navegacion-derecha">
                    <Link to="/conexiones" onClick={closeAllMenus} title="Conexiones">
                        <i className="boton-icono bi bi-people" id="amigosxd" ></i>
                    </Link>
                    <Link to="/carrito" onClick={closeAllMenus} title="Carrito"><i className="boton-icono bi-cart3 carrito"></i></Link>
                    <div className="notificaciones-wrapper">
                        <i
                          ref={bellIconRef}
                          className="boton-icono bi-bell campana"
                          id="bell-icon"
                          onClick={toggleNotificationPanel}
                          title="Notificaciones"
                        ></i>
                        <div
                          ref={notificationPanelRef}
                          className="panel-notificaciones"
                          style={{ display: isNotificationPanelVisible ? 'flex' : 'none' }} // Cambiado a flex
                        >
                            <div className="panel-notificaciones-lista">
                                {/* Notificaciones de ejemplo */}
                                <div className="notificacion unread">
                                    <p>¡Nuevo evento cerca de ti! No te pierdas a Bad Bunny.</p>
                                    <span>Hace 2 horas</span>
                                </div>
                                <div className="notificacion">
                                    <p>¡Tu entrada para el show de Nanuti ha sido confirmada!</p>
                                    <span>Hace 5 horas</span>
                                </div>
                                <div className="notificacion">
                                    <p>Recordatorio: Tu evento "Noche de Jazz" es mañana.</p>
                                    <span>Hace 1 día</span>
                                </div>
                            </div>
                            <Link to="/notificaciones" className="ver-todas" onClick={closeAllMenus}>
                                Ver todas las notificaciones
                            </Link>
                        </div>
                    </div>
                </div>
                <Link to="/" onClick={closeAllMenus}>
                    <img className="logo-inicio-header" src="/img/paletaenverde.png" alt="Logo paleta" />
                </Link>
                <div className="barra-navegacion-centro">
                    <i className="lupa bi bi-search"></i>
                    <input className={`barra-busqueda ${isDarkMode ? '' : 'claro'}`} type="text" placeholder="Buscar" />
                </div>
                <button ref={mobileMenuButtonRef} className="menu-hamburguesa" onClick={toggleMobileMenu}>
                    <i className="bi bi-list"></i>
                </button>
                <div className="inicio-cuenta-header">
                    {autenticado && usuario ? (
                        <div className="sombra-perfil">
                            <button
                              ref={userButtonRef}
                              id="usuario"
                              className="boton-cuenta-usuario"
                              onClick={toggleUserMenu}
                            >
                                {fotoPerfil ? (
                                    <img
                                        className="foto-perfil"
                                        src={fotoPerfil}
                                        alt="User Profile"
                                    />
                                ) : (
                                    <div className="foto-perfil-placeholder">
                                        <i className="bi bi-person-circle"></i>
                                    </div>
                                )}
                            </button>
                            <div
                                ref={userMenuRef}
                                className="menu-desplegable"
                                style={{ display: isUserMenuVisible ? 'block' : 'none' }}
                            >
                                <ul>
                                    <li><Link to="/perfil" onClick={closeAllMenus}><i className="bi bi-person"></i> Perfil</Link></li>
                                    <li><Link to="/calendario" onClick={closeAllMenus}><i className="bi bi-calendar-event"></i> Calendario</Link></li>
                                    <li><Link to="/favoritos" onClick={closeAllMenus}><i className="bi bi-heart"></i> Mis Likes</Link></li>
                                    <li><Link to="/configuracion" onClick={closeAllMenus}><i className="bi bi-gear"></i> Configuración</Link></li>
                                    {usuario.admin && (
                                        <li><Link to="/admin/vista-admin-boliche" onClick={closeAllMenus}><i className="bi bi-calendar-check"></i> Vista de administrador</Link></li>
                                    )}
                                    <li>
                                        <a href="#" onClick={(e) => { e.preventDefault(); handleLogout(); }}>
                                            <i className="bi bi-box-arrow-right"></i> Cerrar sesión
                                        </a>
                                    </li>
                                </ul>
                                {/* NUEVO: Botón para Administradores */}
                                {usuario.admin && (
                                  <>
                                    <Link to="/vista-administrador" className="dropdown-item">
                                      <i className="bi bi-building-gear"></i>
                                      <span>Panel de Administrador</span>
                                    </Link>
                                    <div className="dropdown-divider"></div>
                                  </>
                                )}
                                
                                <Link to="/perfil" className="dropdown-item">
                                  <i className="bi bi-person-circle"></i>
                                  <span>Mi Perfil</span>
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <>
                            <Link to="/login">
                                <button className="login-btn white-btn">Iniciar sesión</button>
                            </Link>
                            <Link to="/registro">
                                <button className="register-btn dark-btn">Registrarse</button>
                            </Link>
                        </>
                    )}
                </div>
            </div>

             <div
               ref={mobileMenuRef}
               className="menu-hamburguesa-contenedor"
               style={{ display: isMobileMenuVisible ? 'flex' : 'none' }}
               onClick={(e) => { if (e.target === e.currentTarget) toggleMobileMenu();}}
             >
                <div className="menu-hamburguesa-contenido">
                    <button className="cerrar-menu" onClick={toggleMobileMenu}>
                        <i className="bi bi-x-lg"></i>
                    </button>
                    <Link to="/" className="menu-item" onClick={closeAllMenus}>Inicio</Link>
                    <Link to="/localidades" className="menu-item" onClick={closeAllMenus}>Localidad</Link>
                    <Link to="/amigos" className="menu-item" onClick={closeAllMenus}>Amigos</Link>
                    <Link to="/carrito" className="menu-item" onClick={closeAllMenus}>Carrito</Link>
                    <hr style={{ borderColor: 'rgba(255,255,255,0.1)', margin: '15px 0' }}/>
                     {autenticado && usuario ? (
                         <>
                             <Link to="/perfil" className="menu-item" onClick={closeAllMenus}>Mi Perfil</Link>
                             <Link to="/calendario" className="menu-item" onClick={closeAllMenus}>Calendario</Link>
                             <Link to="/favoritos" className="menu-item" onClick={closeAllMenus}>Mis Likes</Link>
                             <Link to="/configuracion" className="menu-item" onClick={closeAllMenus}>Configuración</Link>
                             {usuario.admin && (
                                 <Link to="/admin/eventos" className="menu-item" onClick={closeAllMenus}>Administrar eventos</Link>
                             )}
                             <a href="#" className="menu-item" onClick={(e) => { e.preventDefault(); handleLogout(); }}>Cerrar sesión</a>
                         </>
                    ) : (
                         <div className="botones-movil-contenedor">
                             <Link to="/login" onClick={closeAllMenus}><button className="boton-movil">Iniciar sesión</button></Link>
                             <Link to="/registro" onClick={closeAllMenus}><button className="boton-movil">Registrarse</button></Link>
                         </div>
                    )}
                </div>
             </div>
        </header>
    );
}

export default Header;