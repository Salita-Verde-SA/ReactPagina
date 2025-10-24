import React from 'react';
import { Link } from 'react-router-dom';
import '../css/ProfileUser/settingsUser.css'; // Reutilizamos el CSS

function HistorialCompras() {
  // Ejemplo de historial (vendría de una API)
  const historial = [
    { id: 'compra1', fecha: '2024-10-15', evento: 'SANTIAGO MOTORIZADO', total: 54000, estado: 'Completado' },
    { id: 'compra2', fecha: '2024-09-22', evento: 'TEATRO SELECTRO', total: 20000, estado: 'Completado' },
    { id: 'compra3', fecha: '2024-08-01', evento: 'Evento Pasado', total: 15000, estado: 'Reembolsado' },
  ];

  return (
    <div className="contenedor-principal-fondo settings-page">
      <div className="settings-container">
        <Link to="/configuracion" className="back-link">
          <i className="bi bi-arrow-left"></i> Volver a Configuración
        </Link>

        <h2>Historial de Compras</h2>

        <div className="purchase-history-list">
          {historial.length > 0 ? (
            historial.map(compra => (
              <div key={compra.id} className="purchase-item">
                <div className="purchase-details">
                  <span className="purchase-date">{compra.fecha}</span>
                  <span className="purchase-event">{compra.evento}</span>
                </div>
                <div className="purchase-summary">
                   <span className="purchase-total">
                        {compra.total.toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })}
                   </span>
                  <span className={`purchase-status status-${compra.estado.toLowerCase()}`}>
                    {compra.estado}
                  </span>
                   {/* Opcional: Enlace para ver detalles de la compra */}
                   {/* <Link to={`/compra/${compra.id}`} className="details-link"><i className="bi bi-eye"></i></Link> */}
                </div>
              </div>
            ))
          ) : (
            <p>No tienes compras registradas.</p>
          )}
        </div>
        {/* Podrías añadir filtros por fecha aquí */}
      </div>
    </div>
  );
}

export default HistorialCompras;