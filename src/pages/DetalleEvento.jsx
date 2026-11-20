import React, { useState, useContext } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import { ModalContext } from '../context/ModalContext'; // Importa el contexto

import '../css/ProfileUser/VistaPrevia.css';

// 1. Definimos los tipos de ticket como un array de objetos
const ticketTypes = [
  { id: 'general', name: 'General', price: 20000.00 },
  { id: 'vip', name: 'VIP', price: 32000.00 },
];

// 2. Helper para formatear moneda (ARS)
const formatCurrency = (value) => {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
  }).format(value);
};


function DetalleEvento() {
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto
  // 3. Estado de React para manejar la funcionalidad
  const [quantity, setQuantity] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState(ticketTypes[0].id);

  // --- NUEVOS ESTADOS PARA FUNCIONALIDAD ---
  const [isAttending, setIsAttending] = useState(false);
  // const [shareText, setShareText] = useState('Compartir'); // Ya no es necesario con el modal
  const [cartButtonText, setCartButtonText] = useState('Agregar al carrito');
  const [isAddingToCart, setIsAddingToCart] = useState(false); // Para deshabilitar botón

  // --- FUNCIONES EXISTENTES ---

  // Funciones para el contador
  const handleDecrement = () => {
    setQuantity((prevQuantity) => (prevQuantity > 1 ? prevQuantity - 1 : 1));
  };
  const handleIncrement = () => {
    setQuantity((prevQuantity) => (prevQuantity < 10 ? prevQuantity + 1 : 10)); // Límite de 10
  };
  // Función para el botón de favorito
  const toggleFavorite = () => {
    const newState = !isFavorite;
    setIsFavorite(newState);
    // Modal de confirmación para favorito
    showModal(
        newState ? 'Guardado en Favoritos' : 'Eliminado de Favoritos',
        newState ? 'Este evento ha sido añadido a tu lista de Me Gusta.' : 'Este evento ha sido eliminado de tu lista de Me Gusta.',
        'info' // o 'success' si prefieres
    );
  };

  // 4. --- NUEVAS FUNCIONES PARA BOTONES ---

  // Función para el botón "Asistiré"
  const toggleAttending = () => {
    setIsAttending((prev) => !prev);
    // Opcional: Modal de confirmación para asistencia
    // showModal(
    //     !isAttending ? '¡Nos vemos allí!' : 'Asistencia Cancelada',
    //     !isAttending ? 'Has marcado que asistirás a este evento.' : 'Ya no asistirás a este evento.',
    //     'info'
    // );
  };

  // Función para el botón "Compartir"
  const handleShare = () => {
    // Simula copiar al portapapeles
    navigator.clipboard.writeText(window.location.href)
      .then(() => {
        // Reemplaza alert/setShareText con showModal
        showModal('Enlace Copiado', '¡El enlace del evento ha sido copiado al portapapeles!', 'info');
      })
      .catch(err => {
        console.error('Error al copiar: ', err);
        // Modal de error si falla la copia
        showModal('Error al Copiar', 'No se pudo copiar el enlace automáticamente.', 'error');
      });
  };

  // Función para el botón "Ubicación"
  const handleLocationClick = () => {
    // URL de ejemplo para Complejo Art Media
    const mapUrl = "https://maps.app.goo.gl/TUqN5kQfLxGKeGCJ9"; // URL real de ejemplo
    // Abre en una nueva pestaña
    window.open(mapUrl, '_blank', 'noopener,noreferrer');
  };

  // Función para el botón "Agregar al carrito"
  const handleAddToCart = () => {
    // Evita doble clic mientras se procesa
    if (isAddingToCart) return;

    setIsAddingToCart(true); // Deshabilita botón
    setCartButtonText('Agregando...'); // Cambia texto

    const itemToAdd = {
      id: Date.now(), // Simulación de ID único
      evento: 'WABI', // Nombre del evento
      ticket: selectedTicket,
      quantity: quantity,
      total: totalPrice,
    };

    // 1. Muestra en la consola lo que se "compró"
    console.log('Agregado al carrito:', itemToAdd);

    // 2. Simulación de UX con Modal
    // Simula una pequeña demora (ej: llamada API)
    setTimeout(() => {
        showModal(
            '¡Agregado al Carrito!',
            `${quantity} x ${selectedTicket.name} para WABI añadido correctamente.`,
            'success'
        );

        // 3. Resetea después de mostrar el modal y un tiempo adicional
        setCartButtonText('Agregar al carrito');
        setIsAddingToCart(false); // Rehabilita botón
        // Opcional: resetear estado
        setQuantity(1);
        setSelectedTicketId(ticketTypes[0].id);
    }, 500); // Pequeña demora simulada
  };


  // 5. Cálculos dinámicos (sin cambios)
  const selectedTicket = ticketTypes.find(t => t.id === selectedTicketId);
  const totalPrice = selectedTicket ? selectedTicket.price * quantity : 0;

  return (
    <>
      <div className="eventPageLayout">

        <div className="eventDetailsHeader">
          <div className="eventImageContainer">
            <img src="img/img-eventos/fiesta.jpg" alt="Evento Wabi" className="eventBannerImage" />
            <div className="eventImageOverlay">
              <div className="attendeeCounter">
                <i className="fa-solid fa-users"></i>
                {/* Suma 1 si el usuario asiste */}
                <span>{12 + (isAttending ? 1 : 0)} Asistentes</span>
              </div>
              {/* BOTÓN "ASISTIRÉ" CON FUNCIONALIDAD */}
              <button
                className={`assistButton ${isAttending ? 'active' : ''}`}
                onClick={toggleAttending}
              >
                <i className={`fa-solid ${isAttending ? 'fa-user-check' : 'fa-user-plus'}`}></i> {isAttending ? 'Asistiendo' : 'Asistiré'}
              </button>
            </div>
          </div>

          <div className="eventInfoContainer">
            <div className="eventActionButtons">
              {/* BOTÓN "FAVORITO" CON FUNCIONALIDAD */}
              <button
                className={`actionButton ${isFavorite ? 'active' : ''}`}
                onClick={toggleFavorite}
              >
                {isFavorite ? 'Guardado' : 'Favorito'}
                <i className={`fa-star ${isFavorite ? 'fa-solid' : 'fa-regular'}`}></i>
              </button>
              {/* BOTÓN "COMPARTIR" CON FUNCIONALIDAD */}
              <button className="actionButton" onClick={handleShare}>
                 Compartir <i className="fa-solid fa-share-nodes"></i>
              </button>
            </div>

            <h1>WABI</h1>

            <div className="eventTimeInfo">
              <p><strong>VIERNES 22, Agosto</strong></p>
              <p><strong>Horario: 22:05hs</strong></p>
            </div>

            {/* BOTÓN "UBICACIÓN" CON FUNCIONALIDAD */}
            <button className="locationButton" onClick={handleLocationClick}>
              <i className="fa-solid fa-location-dot"></i> Complejo Art Media, CABA
            </button>

            <div className="eventDescription">
              <p><strong>Descripción:</strong></p>
              <p>
                WABI no es solo una fiesta, es una experiencia audiovisual inmersiva.
                Sumérgete en una noche donde los ritmos vanguardistas del techno melódico
                y el house progresivo se fusionan con instalaciones de arte visual en tiempo real.
                Prepárate para un viaje sensorial único en el corazón de la ciudad.
              </p>
              <p>Lineup: DJ Stellar, VJ Synapse (Special Guest). Código de vestimenta: Neo-futurista.</p>
            </div>

            <div className="ticketSelection">
              <h3>Seleccione los tickets</h3>

              <div className="ticketOptions">
                <div className="ticketTypeSelector">
                  {ticketTypes.map((ticket) => (
                    <button
                      key={ticket.id}
                      className={`ticketOptionButton ${selectedTicketId === ticket.id ? 'active' : ''}`}
                      onClick={() => setSelectedTicketId(ticket.id)}
                    >
                      <span className="ticketName">{ticket.name}</span>
                      <span className="ticketPrice">{formatCurrency(ticket.price)}</span>
                    </button>
                  ))}
                </div>

                <div className="ticketQuantity">
                  <span>Cantidad:</span>
                  <div className="quantityCounter">
                    {/* Botones deshabilitados condicionalmente */}
                    <button className="counterButton" onClick={handleDecrement} disabled={quantity <= 1}>-</button>
                    <span className="counterValue">{quantity}</span>
                    <button className="counterButton" onClick={handleIncrement} disabled={quantity >= 10}>+</button>
                  </div>
                </div>
              </div>

              <div className="cartActions">
                <div className="totalPriceContainer">
                  <span className="totalLabel">Total:</span>
                  <span className="totalAmount">{formatCurrency(totalPrice)}</span>
                </div>
                {/* BOTÓN "AGREGAR AL CARRITO" CON FUNCIONALIDAD */}
                <button
                  className="addToCartButton"
                  onClick={handleAddToCart}
                  disabled={isAddingToCart} // Deshabilita durante la "carga"
                >
                  <i className="fa-solid fa-cart-shopping"></i> {cartButtonText}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sección de Eventos Recomendados */}
        <div className="recommendedEvents">
          <h2 className="sectionTitle">Eventos Recomendados</h2>

          <div className="eventGrid">
            {/* ... tus tarjetas de evento ... */}
            <Link to="/vista-previa/otro-id-1" className="eventCard"> {/* Usa Link aquí */}
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 24.png" alt="Showman" className="eventCard__image" />
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Showman</h4>
                <p className="eventCard__type">Comedia</p>
              </div>
            </Link>

            <Link to="/vista-previa/otro-id-2" className="eventCard"> {/* Usa Link aquí */}
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 1.png" alt="Otro Evento" className="eventCard__image" /> {/* Imagen diferente */}
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Otro Evento</h4>
                <p className="eventCard__type">Música</p>
              </div>
            </Link>

            <Link to="/vista-previa/otro-id-3" className="eventCard"> {/* Usa Link aquí */}
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 15.png" alt="Evento 3" className="eventCard__image" /> {/* Imagen diferente */}
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Evento 3</h4>
                <p className="eventCard__type">Fiesta</p>
              </div>
            </Link>

            <Link to="/vista-previa/otro-id-4" className="eventCard"> {/* Usa Link aquí */}
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 26.png" alt="Evento 4" className="eventCard__image" /> {/* Imagen diferente */}
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Evento 4</h4>
                <p className="eventCard__type">Concierto</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default DetalleEvento;