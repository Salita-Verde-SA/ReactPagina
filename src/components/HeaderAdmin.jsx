import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// Import specific CSS for the admin header
import '../css/Header/headerAdmin.css';
// You might still need variables if they are used
import '../css/variables-globales.css';

// Accept isDarkMode and toggleTheme props
function HeaderAdmin({ isDarkMode, toggleTheme }) {
  const [isAdminMenuVisible, setIsAdminMenuVisible] = useState(false);
  const adminMenuRef = useRef(null);
  const adminButtonRef = useRef(null);

  // Close menu if clicked outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isAdminMenuVisible &&
        adminMenuRef.current &&
        !adminMenuRef.current.contains(event.target) &&
        adminButtonRef.current &&
        !adminButtonRef.current.contains(event.target)
      ) {
        setIsAdminMenuVisible(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isAdminMenuVisible]);

  const toggleAdminMenu = (event) => {
    event.stopPropagation(); // Prevent triggering click outside listener
    setIsAdminMenuVisible((prev) => !prev);
  };

   const closeAdminMenu = () => {
    setIsAdminMenuVisible(false);
  };

  return (
    // Use BEM naming for admin header
    <header className={`admin-header ${isDarkMode ? '' : 'admin-header--light'}`}>
      <div className="admin-header__left">
        <Link to="/" className="admin-header__logo-link">
          <img
            className="admin-header__logo"
            src="/img/paletaenverde.png" // Use your actual logo path
            alt="Logo Sitio"
          />
        </Link>
        <span className="admin-header__title">Panel de Administración</span>
      </div>

      <div className="admin-header__right">
        {/* Theme Toggle */}
        <div className="admin-header__theme-toggle">
          <i className={`bx bx-moon ${isDarkMode ? 'bx-moon--dark' : 'bx-moon--light'}`}></i>
          <label className="admin-header__switch">
            <input type="checkbox" checked={!isDarkMode} onChange={toggleTheme} />
            <span className="admin-header__slider"></span>
          </label>
          <i className={`bx bx-sun ${isDarkMode ? 'bx-sun--dark' : 'bx-sun--light'}`}></i>
        </div>

        {/* Admin Menu */}
        <div className="admin-header__menu-wrapper">
          <button
            ref={adminButtonRef}
            className="admin-header__menu-button"
            onClick={toggleAdminMenu}
          >
            <img
              className="admin-header__avatar"
              src="img/profile.jpeg" // Placeholder admin avatar
              alt="Admin Avatar"
            />
          </button>
          <div
            ref={adminMenuRef}
            className={`admin-header__dropdown ${isAdminMenuVisible ? 'admin-header__dropdown--visible' : ''}`}
          >
            <ul>
              {/* Add admin-specific links if needed */}
              {/* <li><Link to="/admin-settings" onClick={closeAdminMenu}><i className="fas fa-cog"></i> Config Admin</Link></li> */}
              <li><Link to="/login" onClick={closeAdminMenu}><i className="fas fa-sign-out-alt"></i> Cerrar sesión</Link></li>
            </ul>
          </div>
        </div>
      </div>
    </header>
  );
}

export default HeaderAdmin;
