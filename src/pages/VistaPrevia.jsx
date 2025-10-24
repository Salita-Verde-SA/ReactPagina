import React, { useState } from 'react';
import { Link } from 'react-router-dom';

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


function VistaPrevia() {
  // 3. Estado de React para manejar la funcionalidad
  const [quantity, setQuantity] = useState(1);
  const [isFavorite, setIsFavorite] = useState(false);
  const [selectedTicketId, setSelectedTicketId] = useState(ticketTypes[0].id);

  // --- NUEVOS ESTADOS PARA FUNCIONALIDAD ---
  const [isAttending, setIsAttending] = useState(false);
  const [shareText, setShareText] = useState('Compartir');
  const [cartButtonText, setCartButtonText] = useState('Agregar al carrito');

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
    setIsFavorite((prevIsFavorite) => !prevIsFavorite);
  };

  // 4. --- NUEVAS FUNCIONES PARA BOTONES ---

  // Función para el botón "Asistiré"
  const toggleAttending = () => {
    setIsAttending((prev) => !prev);
  };

  // Función para el botón "Compartir"
  const handleShare = () => {
    // Simula copiar al portapapeles
    navigator.clipboard.writeText(window.location.href)
      .then(() => {
        setShareText('¡Copiado!');
        setTimeout(() => setShareText('Compartir'), 2000);
      })
      .catch(err => console.error('Error al copiar: ', err));
  };

  // Función para el botón "Ubicación"
  const handleLocationClick = () => {
    // URL de ejemplo para Complejo Art Media
    const mapUrl = "https://www.google.com/maps/place/Complejo+Art+Media/@-34.583316,-58.445582,17z";
    // Abre en una nueva pestaña
    window.open(mapUrl, '_blank', 'noopener,noreferrer');
  };

  // Función para el botón "Agregar al carrito"
  const handleAddToCart = () => {
    const itemToAdd = {
      ticket: selectedTicket,
      quantity: quantity,
      total: totalPrice,
    };
    
    // 1. Muestra en la consola lo que se "compró"
    console.log('Agregado al carrito:', itemToAdd);
    
    // 2. Simulación de UX
    setCartButtonText('¡Agregado!');
    
    // 3. Resetea después de 2 segundos
    setTimeout(() => {
      setCartButtonText('Agregar al carrito');
      // Opcional: resetear estado
      setQuantity(1);
      setSelectedTicketId(ticketTypes[0].id);
    }, 2000);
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
                {isAttending ? 'Asistiendo' : 'Asistiré'}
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
                {shareText} <i className="fa-solid fa-share-nodes"></i>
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
                    <button className="counterButton" onClick={handleDecrement} disabled={quantity === 1}>-</button>
                    <span className="counterValue">{quantity}</span>
                    <button className="counterButton" onClick={handleIncrement} disabled={quantity === 10}>+</button>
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
                  disabled={cartButtonText === '¡Agregado!'} // Deshabilita temporalmente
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
            <article className="eventCard">
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 24.png" alt="Showman" className="eventCard__image" />
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Showman</h4>
                <p className="eventCard__type">Comedia</p>
              </div>
            </article>

            <article className="eventCard">
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 24.png" alt="Showman" className="eventCard__image" />
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Otro Evento</h4>
                <p className="eventCard__type">Música</p>
              </div>
            </article>
            
            <article className="eventCard">
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 24.png" alt="Showman" className="eventCard__image" />
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Evento 3</h4>
                <p className="eventCard__type">Fiesta</p>
              </div>
            </article>
            
            <article className="eventCard">
              <div className="eventCard__imageContainer">
                <img src="img/img-eventos/image 24.png" alt="Showman" className="eventCard__image" />
              </div>
              <div className="eventCard__info">
                <h4 className="eventCard__title">Evento 4</h4>
                <p className="eventCard__type">Concierto</p>
              </div>
            </article>
          </div>
        </div>
      </div>
    </>
  );
}

export default VistaPrevia;