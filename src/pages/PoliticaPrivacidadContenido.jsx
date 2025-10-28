import React from 'react';
import { Link } from 'react-router-dom';
// Importa el nuevo CSS
import '../css/ProfileUser/PoliticaPrivacidad.css';

function PoliticaPrivacidadContenido() {
  return (
    <div className="contenedor-principal-fondo politica-page"> {/* Clase específica */}
      <div className="politica-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h1>Política de Privacidad de RUMBLE</h1>
        <p className="fecha-actualizacion">Última actualización: 28 de Octubre, 2025</p>

        <section className="politica-section">
          <h2>1. Introducción</h2>
          <p>Bienvenido a RUMBLE. Nos comprometemos a proteger tu privacidad. Esta Política de Privacidad explica cómo recopilamos, usamos, divulgamos y salvaguardamos tu información cuando visitas nuestra aplicación móvil o sitio web.</p>
        </section>

        <section className="politica-section">
          <h2>2. Información que Recopilamos</h2>
          <p>Podemos recopilar información sobre ti de varias maneras. La información que podemos recopilar incluye:</p>
          <ul>
            <li><strong>Datos Personales:</strong> Información de identificación personal, como tu nombre, dirección de correo electrónico, número de teléfono, información demográfica (como tu edad, sexo, ciudad natal e intereses), que nos proporcionas voluntariamente al registrarte o al participar en diversas actividades relacionadas con la aplicación.</li>
            <li><strong>Datos Derivados:</strong> Información que nuestros servidores recopilan automáticamente cuando accedes a la aplicación, como tu dirección IP, tipo de navegador, sistema operativo, tiempos de acceso y las páginas que has visto directamente antes y después de acceder a la aplicación.</li>
            <li><strong>Datos Financieros:</strong> Información financiera, como datos relacionados con tu método de pago (por ejemplo, número de tarjeta de crédito válido, marca de la tarjeta, fecha de vencimiento) que podemos recopilar cuando compras entradas para eventos.</li>
            <li><strong>Datos de Ubicación:</strong> Podemos solicitar acceso o permiso y rastrear información basada en la ubicación de tu dispositivo móvil, ya sea de forma continua o mientras utilizas nuestra aplicación, para proporcionar servicios basados en la ubicación.</li>
          </ul>
        </section>

        <section className="politica-section">
          <h2>3. Uso de tu Información</h2>
          <p>Tener información precisa sobre ti nos permite ofrecerte una experiencia fluida, eficiente y personalizada. Específicamente, podemos usar la información recopilada sobre ti para:</p>
          <ul>
            <li>Crear y gestionar tu cuenta.</li>
            <li>Procesar tus transacciones y enviarte información relacionada, incluidas confirmaciones de compra y recordatorios de eventos.</li>
            <li>Enviarte notificaciones push sobre eventos cercanos o actualizaciones de eventos a los que te has suscrito.</li>
            <li>Mejorar la eficiencia y el funcionamiento de la aplicación.</li>
            <li>Monitorear y analizar el uso y las tendencias para mejorar tu experiencia con la aplicación.</li>
            {/* ... Agrega más puntos según sea necesario ... */}
          </ul>
        </section>

        <section className="politica-section">
          <h2>4. Divulgación de tu Información</h2>
          <p>No compartiremos tu información personal con terceros, excepto en las siguientes situaciones:</p>
          <ul>
            <li><strong>Por Ley o para Proteger Derechos:</strong> Si creemos que la divulgación es necesaria para responder a un proceso legal, investigar o remediar posibles violaciones de nuestras políticas, o proteger los derechos, la propiedad y la seguridad de otros.</li>
            <li><strong>Proveedores de Servicios Externos:</strong> Podemos compartir tu información con terceros que realizan servicios para nosotros o en nuestro nombre, incluido el procesamiento de pagos, análisis de datos, entrega de correo electrónico, servicios de alojamiento, servicio al cliente y asistencia de marketing.</li>
            {/* ... Agrega más puntos según sea necesario ... */}
          </ul>
        </section>

        <section className="politica-section">
          <h2>5. Seguridad de tu Información</h2>
          <p>Utilizamos medidas de seguridad administrativas, técnicas y físicas para ayudar a proteger tu información personal. Si bien hemos tomado medidas razonables para proteger la información personal que nos proporcionas, ten en cuenta que ninguna medida de seguridad es perfecta o impenetrable, y no se puede garantizar ningún método de transmisión de datos contra interceptaciones u otros tipos de uso indebido.</p>
        </section>

         <section className="politica-section">
            <h2>6. Tus Derechos</h2>
            <p>Tienes derecho a acceder, corregir o eliminar tu información personal. También puedes optar por no recibir ciertas comunicaciones. Para ejercer estos derechos, contáctanos utilizando la información de contacto proporcionada a continuación.</p>
        </section>

        <section className="politica-section">
          <h2>7. Contacto</h2>
          <p>Si tienes preguntas o comentarios sobre esta Política de Privacidad, contáctanos en:</p>
          <p>GroovrSupport@gmail.com</p>
        </section>

        <Link to="/configuracion" className="back-link bottom-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>
      </div>
    </div>
  );
}

export default PoliticaPrivacidadContenido;