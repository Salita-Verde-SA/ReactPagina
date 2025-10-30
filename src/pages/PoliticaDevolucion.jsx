import React from 'react';
import { Link } from 'react-router-dom';
// Importamos los CSS existentes para reutilizar los estilos
import '../css/ProfileUser/PoliticaPrivacidad.css';
import '../css/ProfileUser/settingsUser.css';

function PoliticaDevolucion() {
  return (
    // Usamos las mismas clases de layout que las otras páginas de políticas
    <div className="contenedor-principal-fondo politica-page">
      <div className="politica-container">

        {/* Enlace para volver (puedes apuntarlo a '/' o '/configuracion') */}
        <Link to="/" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver al Inicio
        </Link>

        <h1>Política de Cambio y Devoluciones</h1>
        <p className="fecha-actualizacion">Última actualización: 29 de Octubre, 2025</p>

        <section className="politica-section">
          <h2>1. Principio General: Venta Final</h2>
          <p>
            Debido a la naturaleza de la venta de entradas para eventos, todas
            las compras realizadas a través de <strong>RUMBLE</strong> son
            consideradas <strong>finales, definitivas y no reembolsables</strong>.
          </p>
          <p>
            Una vez que una compra es completada y el pago es procesado exitosamente,
            RUMBLE no ofrece bajo ninguna circunstancia cambios, devoluciones,
            cancelaciones o reembolsos de dinero, ya sea total o parcial.
          </p>
        </section>

        <section className="politica-section">
          <h2>2. Responsabilidad del Usuario</h2>
          <p>
            Es responsabilidad exclusiva del Usuario revisar cuidadosamente
            todos los detalles de su orden antes de confirmar la compra.
            Esto incluye, pero no se limita a:
          </p>
          <ul>
            <li>Nombre del evento, artista o lugar.</li>
            <li>Fecha y horario del evento.</li>
            <li>Cantidad de entradas seleccionadas.</li>
            <li>Tipo o sector de las entradas (Ej: General, VIP).</li>
            <li>Precio total de la transacción.</li>
          </ul>
          <p>
            <strong>No se realizarán reembolsos por errores cometidos por el
            usuario durante el proceso de compra.</strong>
          </p>
        </section>

        <section className="politica-section">
          <h2>3. Única Excepción: Cancelación Total del Evento</h2>
          <p>
            La única excepción a esta política es la <strong>cancelación total y
            definitiva</strong> de un evento por parte del Organizador (el boliche,
            productora o artista).
          </p>
          <p>
            En esta situación, RUMBLE o el Organizador informará el procedimiento
            para el reembolso. Generalmente, se reembolsará únicamente el valor
            nominal de la entrada (precio base). Los cargos por servicio
            ("service fee") de la plataforma no son reembolsables bajo ninguna
            circunstancia, ya que corresponden a un servicio ya prestado
            (la intermediación y emisión del ticket).
          </p>
        </section>

        <section className="politica-section">
          <h2>4. Eventos Reprogramados o PosPuestos</h2>
          <p>
            Si un evento es reprogramado o pospuesto, las entradas adquiridas
            serán <strong>automáticamente válidas para la nueva fecha</strong> estipulada
            por el Organizador.
          </p>
          <p>
            La reprogramación de un evento no da derecho a un reembolso,
            salvo que el Organizador indique lo contrario y establezca un
            período específico para solicitarlo.
          </p>
        </section>

        <section className="politica-section">
          <h2>5. Imposibilidad de Asistir</h2>
          <p>
            La imposibilidad de asistir al evento por motivos personales
            (tales como enfermedad, problemas de transporte, compromisos
            laborales, condiciones climáticas o cualquier otra causa personal)
            <strong>no califica como motivo válido para un reembolso</strong>.
          </p>
        </section>

        {/* Enlace de volver al final */}
        <Link to="/" className="back-link bottom-link">
          <i className="bi bi-arrow-left"></i> Volver al Inicio
        </Link>
      </div>
    </div>
  );
}

export default PoliticaDevolucion;