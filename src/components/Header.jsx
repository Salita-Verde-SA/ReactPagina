import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import '../css/variables-globales.css'; // Importa variables si este componente las usa directamente

// 1. ACEPTA PROPS (Corregido)
function Header({ isDarkMode, toggleTheme }) {
    const { usuario, autenticado, logout } = useAuth();
    const navigate = useNavigate();

    // --- ESTADO LOCAL (Solo para los menús) ---
    // (Se eliminó el estado 'isDarkMode' de aquí)
    const [isUserMenuVisible, setIsUserMenuVisible] = useState(false);
    const [isNotificationPanelVisible, setIsNotificationPanelVisible] = useState(false);
    const [isMobileMenuVisible, setIsMobileMenuVisible] = useState(false);

    // --- REFS ---
    // (Tu lógica de Refs está intacta)
    const userMenuRef = useRef(null);
    const notificationPanelRef = useRef(null);
    const userButtonRef = useRef(null);
    const bellIconRef = useRef(null);
    const mobileMenuRef = useRef(null);
    const mobileMenuButtonRef = useRef(null);
    const location = useLocation(); 

    // --- LÓGICA DE MENÚS (CLIC FUERA) ---
    // (Toda tu lógica de menús permanece exactamente igual)
    useEffect(() => {
        const handleClickOutside = (event) => {
            // Cierra menú de usuario
            if (isUserMenuVisible && userMenuRef.current && !userMenuRef.current.contains(event.target) && userButtonRef.current && !userButtonRef.current.contains(event.target)) {
                setIsUserMenuVisible(false);
            }
            // Cierra panel de notificaciones
            if (isNotificationPanelVisible && notificationPanelRef.current && !notificationPanelRef.current.contains(event.target) && bellIconRef.current && !bellIconRef.current.contains(event.target)) {
                setIsNotificationPanelVisible(false);
            }
            // Cierra menú móvil
            if (isMobileMenuVisible && mobileMenuRef.current && !mobileMenuRef.current.contains(event.target) && mobileMenuButtonRef.current && !mobileMenuButtonRef.current.contains(event.target)) {
                 const menuContainer = mobileMenuRef.current.closest('.menu-hamburguesa-contenedor');
                 if (menuContainer && !menuContainer.contains(event.target)) {
                    toggleMobileMenu();
                 } else if (event.target === menuContainer){
                     toggleMobileMenu();
                 }
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isUserMenuVisible, isNotificationPanelVisible, isMobileMenuVisible]);

    // --- MANEJADORES DE CLIC ---
    // (Tus manejadores de menú están intactos)
    const toggleUserMenu = (event) => {
        event.stopPropagation();
        setIsUserMenuVisible(prev => !prev);
        setIsNotificationPanelVisible(false); 
        setIsMobileMenuVisible(false); 
    };

    const toggleNotificationPanel = (event) => {
        event.stopPropagation();
        // Si estamos en móvil (coincide con tu @media max-width:800px), redirigimos a la ruta de notificaciones
        if (typeof window !== 'undefined' && window.innerWidth <= 800) {
            // Cerrar menús y navegar a la pestaña de notificaciones
            setIsUserMenuVisible(false);
            setIsMobileMenuVisible(false);
            setIsNotificationPanelVisible(false);
            navigate('/notificaciones');
            return;
        }
        // En escritorio: comportamiento actual (abrir/cerrar panel)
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

    // --- LÓGICA DE MENÚ MÓVIL (ESCAPE/RESIZE) ---
    // (Tu lógica de menú móvil está intacta)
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

    // Cierra todos los menús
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

    return (
        // El header usa 'isDarkMode' (de las props)
        <header className={isDarkMode ? '' : 'claro'}>
            <div className="header-izquierda">
                
                {/* 2. CORREGIDO: Clase dinámica para localidad */}
                <select className={`barra-navegacion-izquierda ${isDarkMode ? '' : 'claro'}`}>
                    <option>Localidad</option>
                    <option>Guaymallén</option>
                    <option>Mendoza</option>
                    <option>Maipú</option>
                    <option>Godoy Cruz</option>
                </select>
                <div className="tema-claro-oscuro-header">
                    <i className={`bx bx-moon ${isDarkMode ? "mecer" : "oscuro"}`}></i>
                    <label className="interruptor" id="toggle">
                        {/* 3. CORREGIDO: Usa props del tema */}
                        <input type="checkbox" checked={!isDarkMode} onChange={toggleTheme} />
                        <span className="deslizador"></span>
                    </label>
                    <i className={`bx bx-sun ${isDarkMode ? "" : "girar oscuro"}`}></i>
                </div>
            </div>
            <div className="header-derecha">
                <div className="barra-navegacion-derecha">
                    <Link to="/carrito"><i className="boton-icono bi-cart3 carrito"></i></Link>
                    
                    {/* --- INICIO DE LA CORRECCIÓN 4 (RESTAURADO) --- */}
                    {/* Este es el bloque que había borrado por error */}
                    <div className="notificaciones-wrapper">
                        <i
                          ref={bellIconRef}
                          className="boton-icono bi-bell campana"
                          id="bell-icon"
                          onClick={toggleNotificationPanel}
                        ></i>
                        {/* Panel de Notificaciones */}
                        <div
                          ref={notificationPanelRef}
                          className="panel-notificaciones"
                          style={{ display: isNotificationPanelVisible ? 'block' : 'none' }}
                        >
                            {/* --- INICIO CAMBIO: DIV PARA SCROLL --- */}
                            <div className="panel-notificaciones-lista">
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
                            {/* --- FIN CAMBIO: DIV PARA SCROLL --- */}

                            {/* Usa Link para navegación interna */}
              
                            <Link to="/notificaciones" className="ver-todas" onClick={closeAllMenus}>
                               Ver todas las notificaciones
                            </Link>
                        </div>
                    </div>
                    {/* --- FIN DE LA CORRECCIÓN 4 (RESTAURADO) --- */}
                
                </div>
                <Link to="/">
                    <img className="logo-inicio-header" src="/img/paletaenverde.png" alt="Logo paleta" />
                </Link>
                <div className="barra-navegacion-centro">
                    <i className="lupa bi bi-search"></i>
                    
                    {/* 5. CORREGIDO: Clase dinámica para búsqueda */}
                    <input className={`barra-busqueda ${isDarkMode ? '' : 'claro'}`} type="text" placeholder="Buscar" />
                
                </div>
                {/* Botón Hamburguesa */}
                <button ref={mobileMenuButtonRef} className="menu-hamburguesa" onClick={toggleMobileMenu}>
                    <i className="bi bi-list"></i>
                 </button>

                {/* Contenedor Usuario/Login/Registro */}
                <div className="inicio-cuenta-header">
                    <div className="sombra-perfil">
                        <button
                          ref={userButtonRef}
                          id="usuario"
                          className="boton-cuenta-usuario"
                          onClick={toggleUserMenu}
                         >
                            <img className="foto-perfil" src="/img/profile.jpeg" alt="User Profile" />
                        </button>
                        {/* Menú Desplegable Usuario */}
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
                                <li><Link to="/login" onClick={closeAllMenus}><i className="bi bi-box-arrow-right"></i> Cerrar sesión</Link></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>

             {/* Contenido del Menú Hamburguesa */}
             <div
               ref={mobileMenuRef}
               className="menu-hamburguesa-contenedor"
               style={{ display: isMobileMenuVisible ? 'flex' : 'none' }}
               onClick={(e) => { if (e.target === e.currentTarget) toggleMobileMenu();}}
             >
                 {/* Contenido real del menú */}
                 <div className="menu-hamburguesa-contenido">
                     <button className="cerrar-menu" onClick={toggleMobileMenu}>
                         <i className="bi bi-x-lg"></i>
                     </button>
                     <div className="busqueda-movil-contenedor">
                         <input type="text" className="busqueda-movil" placeholder="Buscar..." />
                     </div>
                     <Link to="/" className="menu-item" onClick={closeAllMenus}>Inicio</Link>
                     <Link to="/localidades" className="menu-item" onClick={closeAllMenus}>Localidad</Link>
                     <div className="botones-movil-contenedor">
                         <Link to="/login" onClick={closeAllMenus}><button className="boton-movil">Iniciar sesión</button></Link>
                         <Link to="/registro" onClick={closeAllMenus}><button className="boton-movil">Registrarse</button></Link>
                     </div>
                </div>
             </div>
        </header>
    );
}

export default Header;