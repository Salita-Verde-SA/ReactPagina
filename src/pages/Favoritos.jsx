import React from 'react';
import '../css/Header/Favoritos.css'; // Usaremos un CSS dedicado, pero puedes fusionarlo con tu principal

const favBoliches = [
    {
        id: 1,
        nombre: 'Fiesta Bresh',
        ubicacion: 'Estadio Obras, Buenos Aires',
        img: 'public/img/img-eventos/image 1.png' // URL de imagen de ejemplo
    },
    {
        id: 2,
        nombre: 'Club Severino',
        ubicacion: 'Mendoza, Argentina',
        img: 'public/img/img-eventos/image 1.png' // URL de imagen de ejemplo
    },
    {
        id: 3,
        nombre: 'Techno Night',
        ubicacion: 'Crobar, Buenos Aires',
        img: 'public/img/img-eventos/image 1.png' // URL de imagen de ejemplo
    },
];
// --- Fin de Datos de EJEMPLO ---


function Favoritos() {
    
    // Simulación de una función para quitar de favoritos
    const handleQuitarFavorito = (id) => {
        alert(`Quitaste el favorito con id: ${id}. (Esto es una simulación)`);
        // Aquí iría tu lógica para actualizar el estado
    };

    return (
        <div className="favoritos-container">
            
            {/* --- Encabezado de la Sección --- */}
            <div className="favoritos-header">
                <h1>Mis Favoritos</h1>
            </div>

            {/* --- Contenido --- */}
            {favBoliches.length > 0 ? (
                // --- Grilla de Favoritos ---
                <div className="favoritos-grid">
                    {favBoliches.map(boliche => (
                        <div key={boliche.id} className="fav-card">
                            {/* Imagen de la tarjeta */}
                            <img src={boliche.img} alt={boliche.nombre} className="fav-card-img" />
                            
                            {/* Información de la tarjeta */}
                            <div className="fav-card-info">
                                <span className="fav-card-titulo">{boliche.nombre}</span>
                                <span className="fav-card-ubicacion">{boliche.ubicacion}</span>
                            </div>
                            
                            {/* Acciones de la tarjeta */}
                            <div className="fav-card-acciones">
                                <button className="btn-ver-fav">Ver Evento</button>
                                <button 
                                    className="btn-quitar-fav"
                                    onClick={() => handleQuitarFavorito(boliche.id)}
                                >
                                    Quitar
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                // --- Estado Vacío ---
                <div className="favoritos-vacio">
                    <span>Aún no has guardado ningún favorito.</span>
                </div>
            )}

        </div>
    );
}

export default Favoritos;