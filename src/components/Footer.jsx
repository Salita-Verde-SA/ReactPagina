import { Link } from 'react-router-dom';
import '../css/shell/footer.css';

/** Pie simplificado al final del panel principal: contacto y legales. */
function Footer() {
  return (
    <footer className="ui-pie">
      <div>
        <h2>Contacto</h2>
        <a href="mailto:rumbleempresa@gmail.com">rumbleempresa@gmail.com</a>
        <a href="mailto:Atencion@gmail.com">Atencion@gmail.com</a>
        <a href="tel:2616686500">2616686500</a>
      </div>
      <div>
        <h2>Legales</h2>
        <Link to="/politica-de-devolucion">Política de cambio y devoluciones</Link>
        <Link to="/politica-de-servicio">Términos de servicio</Link>
        <Link to="/politica-privacidad">Política de privacidad</Link>
        <Link to="/quienes-somos">Quiénes somos</Link>
      </div>
      <div>
        <h2>Para lugares</h2>
        <Link to="/registro-administrador">Trabajá con nosotros</Link>
        <Link to="/login-admin">Ingreso de gerentes</Link>
        <Link to="/vista-administrador">Administradores</Link>
      </div>
    </footer>
  );
}

export default Footer;
