import React from 'react';
import { Link } from 'react-router-dom';
// Importamos los estilos que estarán en el archivo CSS separado
import '../css/ProfileUser/EventoCart.css';

/**
 * Componente para renderizar la lista de amigos (usado por EventoCard)
 * Acepta un array de objetos { src, alt }
 */
export const AmigosAsistiran = ({ amigos = [] }) => {
  const limiteAmigos = 4;
  const amigosVisibles = amigos.slice(0, limiteAmigos);
  const amigosOcultos = amigos.length - limiteAmigos;

  return (
    <div className="Amigos-que-asistiran">
      {amigosVisibles.map((amigo, index) => (
        <img key={index} src={amigo.src} alt={amigo.alt} />
      ))}
      {amigosOcultos > 0 && (
        <div className="circulo-amigos-adicionales">
          +{amigosOcultos}
        </div>
      )}
    </div>
  );
};

/**
 * Componente reutilizable para mostrar una tarjeta de evento.
 * Acepta un objeto 'evento' con: id, imagen, titulo, fecha, amigos (opc), likes (opc)
 */
export const EventoCard = ({ evento }) => {
  return (
    // Usamos Link para que toda la tarjeta sea clickeable
    <Link to={`/vista-previa/${evento.id}`} className="tarjeta-recomendado">
      <img src={evento.imagen} className="foto-event" alt={evento.titulo} />
      <div className="informacion">
        <p>{evento.titulo}<br />{evento.fecha}</p>
      </div>

      {/* Renderizado condicional de amigos o likes */}
      {evento.amigos && evento.amigos.length > 0 && (
        <AmigosAsistiran amigos={evento.amigos} />
      )}

      {evento.likes !== undefined && (
        <div className="Contador-de-likes">
          <h5><i className="bi bi-heart-fill"></i> {evento.likes}</h5>
        </div>
      )}
    </Link>
  );
};