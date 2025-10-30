import React from 'react';
import { Link } from 'react-router-dom';
// Reutilizamos los mismos estilos de la página de política de privacidad
import '../css/ProfileUser/PoliticaPrivacidad.css';
import '../css/ProfileUser/settingsUser.css';

function PoliticadeServicio() {
  return (
    // Usamos las mismas clases de layout
    <div className="contenedor-principal-fondo politica-page">
      <div className="politica-container">

        {/* Enlace para volver */}
        <Link to="/" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver al Inicio
        </Link>

        <h1>Términos y Condiciones del Servicio</h1>
        <p className="fecha-actualizacion">Última actualización: 29 de Octubre, 2025</p>

        <section className="politica-section">
          <h2>1. Aceptación de los Términos</h2>
          <p>
            Estos Términos y Condiciones del Servicio ("Términos") rigen tu acceso y uso
            de la plataforma, aplicación y servicios de <strong>RUMBLE</strong>. Al acceder o utilizar
            nuestro servicio (la "Plataforma"), aceptas estar sujeto a estos Términos.
            Si no estás de acuerdo con alguna parte de los términos, no podrás acceder al servicio.
          </p>
        </section>

        <section className="politica-section">
          <h2>2. Descripción del Servicio</h2>
          <p>
            RUMBLE es una plataforma de intermediación digital que facilita la
            publicación, promoción y venta de entradas ("tickets") para todo tipo
            de eventos (tales como conciertos, boliches, festivales, obras de teatro,
            y más), operando <strong>exclusivamente en la provincia de Mendoza, Argentina</strong>.
          </p>
          <p>
            RUMBLE actúa como un intermediario entre los organizadores de eventos
            ("Organizadores") y los compradores de entradas ("Usuarios"). No somos
            organizadores ni propietarios de los eventos listados en la Plataforma.
          </p>
        </section>

        <section className="politica-section">
          <h2>3. Cuentas de Usuario</h2>
          <p>
            Para realizar compras en RUMBLE, deberás registrarte y crear una cuenta.
            Eres el único responsable de la información que proporcionas y de
            mantener la confidencialidad de tu contraseña.
          </p>
          <ul>
            <li>Debes proporcionar información veraz, precisa y actualizada.</li>
            <li>Eres responsable de toda la actividad que ocurra bajo tu cuenta.</li>
            <li>Debes notificar a RUMBLE inmediatamente sobre cualquier uso no autorizado
              de tu cuenta.</li>
          </ul>
        </section>

        <section className="politica-section">
          <h2>4. Proceso de Compra y Pago</h2>
          <p>
            Al iniciar un proceso de compra, aceptas proporcionar información de
            pago válida y autorizada. Todas las compras están sujetas a la
            verificación del método de pago y a la confirmación de la transacción.
          </p>
          <p>
            Una vez que el pago es procesado y aprobado, recibirás una confirmación
            y tu entrada digital (usualmente con un código QR) en tu cuenta y/o
            correo electrónico asociado. La posesión de una entrada no garantiza
            la admisión al evento si esta es inválida, ha sido revocada, o si
            incumples las normas específicas del organizador o del establecimiento.
          </p>
        </section>

        <section className="politica-section">
          <h2>5. Política de Reembolso y Cancelación</h2>
          <p>
            Como norma general, <strong>todas las ventas de entradas son finales y
            no reembolsables</strong>. No se realizarán reembolsos ni cambios
            por errores en la compra, incapacidad de asistir, o cambios de opinión.
          </p>
          <p>Las únicas excepciones son:</p>
          <ul>
            <li>
              <strong>Cancelación del Evento:</strong> Si un evento es cancelado
              en su totalidad por el Organizador, RUMBLE procederá al reembolso
              del valor nominal de la entrada. El costo por servicio ("service fee")
              de RUMBLE no es reembolsable.
            </li>
            <li>
              <strong>Reprogramación del Evento:</strong> Si un evento es
              reprogramado, tu entrada será válida automáticamente para la nueva
              fecha. Si no puedes asistir a la nueva fecha, el Organizador
              definirá un plazo durante el cual podrás solicitar el reembolso.
            </li>
          </ul>
        </section>

        <section className="politica-section">
          <h2>6. Limitación de Responsabilidad</h2>
          <p>
            RUMBLE no es el organizador, promotor ni propietario de los eventos
            vendidos en la plataforma. Nuestra responsabilidad se limita
            estrictamente a la correcta emisión, gestión y procesamiento de
            las entradas digitales.
          </p>
          <p>
            No nos hacemos responsables por la calidad del evento, la organización,
            los artistas, las condiciones del lugar, ni por cualquier incidente,
            lesión o inconveniente que ocurra antes, durante o después del evento.
            Cualquier reclamo relacionado con el evento en sí debe dirigirse
            directamente al Organizador.
          </p>
        </section>

        <section className="politica-section">
          <h2>7. Ley Aplicable y Jurisdicción</h2>
          <p>
            Estos Términos se regirán e interpretarán de acuerdo con las leyes
            de la República Argentina. Cualquier disputa, controversia o reclamo
            derivado de o relacionado con estos Términos será sometido a la
            jurisdicción exclusiva de los tribunales ordinarios competentes
            de la Ciudad de Mendoza, renunciando a cualquier otro fuero
            o jurisdicción.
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

export default PoliticadeServicio;