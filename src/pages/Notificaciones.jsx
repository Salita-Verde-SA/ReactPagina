import React from 'react';
import { Link } from 'react-router-dom'; // Quitamos BrowserRouter, recuerda
import '../css/ProfileUser/Notificaciones.css';

// --- ¡NUEVOS DATOS AGRUPADOS! ---
// Así es como probablemente vendrían de una API real.
const mockGroupedNotificaciones = [
  {
    groupTitle: 'Hoy',
    notifications: [
      {
        id: 1,
        type: 'cerca',
        text: '¡Nuevo evento cerca de ti! No te pierdas a Bad Bunny.',
        time: 'Hace 2 horas',
        link: '/vista-previa/12'
      },
      {
        id: 2,
        type: 'follow',
        text: 'Micaela Suarez te comenzó a seguir.',
        time: 'Hace 3 horas',
        image: 'https://i.pravatar.cc/150?img=32',
        link: '/perfil/micaela'
      },
      {
        id: 3,
        type: 'confirmacion',
        text: '¡Tu entrada para el show de Nanutria ha sido confirmada!',
        time: 'Hace 5 horas'
      },
    ]
  },
  {
    groupTitle: 'Ayer',
    notifications: [
      {
        id: 4,
        type: 'evento',
        text: 'La Fiesta Bresh acaba de publicar una nueva fecha.',
        time: 'Hace 1 día',
        link: '/vista-previa/13'
      },
    ]
  },
  {
    groupTitle: 'Esta Semana',
    notifications: [
      {
        id: 5,
        type: 'follow',
        text: 'Juan Perez te comenzó a seguir.',
        time: 'Hace 2 días',
        image: 'https://i.pravatar.cc/150?img=12',
        link: '/perfil/juan'
      },
      {
        id: 6,
        type: 'cerca',
        text: 'El Stand Up de Comedia está a 2km de tu ubicación.',
        time: 'Hace 3 días',
        link: '/vista-previa/17'
      },
    ]
  }
];


// --- El resto de componentes (getIconPorTipo y NotificationItem) ---
// --- NO CAMBIAN, son iguales a como los tenías ---

const getIconPorTipo = (type) => {
  switch (type) {
    case 'cerca': return 'bi bi-geo-alt-fill';
    case 'follow': return 'bi bi-person-plus-fill';
    case 'confirmacion': return 'bi bi-patch-check-fill';
    case 'evento': return 'bi bi-calendar-event';
    default: return 'bi bi-bell-fill';
  }
};

const NotificationItem = ({ notificacion }) => {
  const { type, text, time, image, link } = notificacion;
  const iconClass = getIconPorTipo(type);

  // Sin enlace (p. ej. "mis entradas" aún no existe) se muestra como bloque no clickeable
  const Contenedor = link ? Link : 'div';
  const propsContenedor = link ? { to: link } : {};

  return (
    <Contenedor {...propsContenedor} className={`notificacion-item notificacion-item--${type}`}>
      {type === 'follow' && image ? (
        <img src={image} alt="Perfil" className="notificacion-imagen" />
      ) : (
        <div className="notificacion-icono">
          <i className={iconClass}></i>
        </div>
      )}
      <div className="notificacion-contenido">
        <p>{text}</p>
        <span className="notificacion-tiempo">{time}</span>
      </div>
    </Contenedor>
  );
};


/**
 * Componente Principal de la Página de Notificaciones
 * ¡AHORA CON DOBLE .MAP()!
 */
function Notificaciones() {
  return (
    // Ya no necesita BrowserRouter aquí
    <main className="notificaciones-pagina">
      <h2 className="titulo-notificaciones">Notificaciones</h2>

      <div className="notificaciones-lista">
        {/* Primer .map() para los GRUPOS (Hoy, Ayer...) */}
        {mockGroupedNotificaciones.map(group => (
          // Usamos un Fragment para no agregar divs innecesarios
          <React.Fragment key={group.groupTitle}>
            
            {/* --- ¡AQUÍ ESTÁ EL CARTELITO! --- */}
            <h3 className="notificacion-grupo-titulo">{group.groupTitle}</h3>
            
            {/* Segundo .map() para las notificaciones DENTRO de ese grupo */}
            {group.notifications.map(notif => (
              <NotificationItem key={notif.id} notificacion={notif} />
            ))}
          </React.Fragment>
        ))}
      </div>
    </main>
  );
}

export default Notificaciones;