import React from 'react';
import { Link } from 'react-router-dom';

function Footer({ isDarkMode }) {
  
  return (
    <footer className={`footer ${isDarkMode ? '' : 'claro'}`}>
      <div className="social">
        <a href="#"><i title="Twitter" className="fa-brands fa-twitter"></i></a>
        <a href="#"><i title="Instagram" className="fa-brands fa-instagram"></i></a>
        <a href="#"><i title="YouTube" className="fa-brands fa-youtube"></i></a>
        {/*<a href="#"><i title="Spotify" className="fa-brands fa-spotify"></i></a>*/}
      </div>

      <div className="colum">
        <div>
          <h4>Contacto</h4>
          <a href="mailto:rumbleempresa@gmail.com">rumbleempresa@gmail.com</a>
          <a href="mailto:Atencion@gmail.com">Atencion@gmail.com</a>
          <a href="tel:2616686500">2616686500</a>
          {/* <a href="#">Ubicación</a> {/* --- ELIMINADO --- */}
        </div>
        <div>
          <h4>Categorías</h4>
          <a href="#">Techno</a>
          <a href="#">Cachengue</a>
          <a href="#">Cumbia</a>
          <a href="#">Techhouse</a>
        </div>
        <div>
          <h4>Legales</h4>
          <Link to="/vista-administrador">Admins</Link>
          <Link to="/registro-administrador">Trabaja con Nosotros</Link>
          <a href="/politica-de-devolucion">Política de Cambio y Devoluciones</a>
          <a href="/politica-de-servicio">Términos de Servicio</a>
          <a href="/quienes-somos">Quiénes Somos</a>
          {/*<a href="/sesion-gerentes">Gerentes</a>*/}
          <a href="/login-admin">Admin Boliche Login</a>
        </div>
      </div>
    </footer>
  );
}

export default Footer;