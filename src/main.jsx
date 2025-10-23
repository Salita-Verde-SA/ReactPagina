import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';

// Importa tus CSS globales aquí en el orden correcto
import './css/variables-globales.css'; // Tus variables PRIMERO\

// import './index.css'; // Si tienes un reset o estilos base AQUI

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);