import React, { useContext } from 'react'; // Import useContext
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css';
import { ModalContext } from '../App'; // Importa el contexto

function EditarFormasPago() {
  const { showModal } = useContext(ModalContext); // Obtiene showModal del contexto

  // Ejemplo de tarjetas guardadas (vendría de una API)
  const tarjetas = [
    { id: 1, tipo: 'Visa', ultimosDigitos: '1234', exp: '12/26' },
    { id: 2, tipo: 'Mastercard', ultimosDigitos: '5678', exp: '08/25' },
  ];

  const eliminarTarjeta = (id) => {
    // Lógica para eliminar tarjeta
    console.log(`Eliminando tarjeta con ID: ${id} (simulación)`);
    // Reemplaza alert con showModal
    showModal(
      'Tarjeta Eliminada',
      `La tarjeta terminada en ${tarjetas.find(t=>t.id === id)?.ultimosDigitos ?? '****'} ha sido eliminada.`,
      'info'
    );
    // Aquí actualizarías el estado local o volverías a fetchear las tarjetas
  };

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Administrar Formas de Pago</h2>

        <div className="payment-methods-list">
          {tarjetas.length > 0 ? (
            tarjetas.map(tarjeta => (
              <div key={tarjeta.id} className="payment-method-item">
                <div className="card-info">
                  <i className={`bi bi-credit-card-fill card-icon ${tarjeta.tipo.toLowerCase()}`}></i> {/* Icono genérico o específico */}
                  <span>{tarjeta.tipo} terminada en {tarjeta.ultimosDigitos}</span>
                  <span className="card-exp">Exp: {tarjeta.exp}</span>
                </div>
                <button onClick={() => eliminarTarjeta(tarjeta.id)} className="button danger small">Eliminar</button>
              </div>
            ))
          ) : (
            <p>No tienes formas de pago guardadas.</p>
          )}
        </div>

        {/* Idealmente, este link debería ir a una ruta donde se muestre un formulario para agregar tarjeta */}
        <Link to="/agregar-tarjeta" className="button primary">
           <i className="bi bi-plus-circle"></i> Añadir Nueva Tarjeta
        </Link>
         {/* Aquí podrías añadir un componente/ruta para agregar tarjeta */}
      </div>
    </div>
  );
}

export default EditarFormasPago;