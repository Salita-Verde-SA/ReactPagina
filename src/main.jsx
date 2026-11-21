import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

// Tipografías autoalojadas (design D5): solo los pesos que se usan.
import '@fontsource/figtree/400.css';
import '@fontsource/figtree/500.css';
import '@fontsource/figtree/600.css';
import '@fontsource/figtree/700.css';
import '@fontsource/figtree/800.css';
import '@fontsource/unbounded/800.css';

// Tokens y base primero; el resto de las hojas se importan por componente/página.
import './css/tokens.css';
import './css/base.css';
import './css/ui/controles.css';
import './css/ui/superficies.css';
import './css/ui/vidrio.css';
import './css/ui/desplegable.css';
import './css/ui/filtrosMovil.css';
import './css/ui/universal.css';
import './css/ui/calendario.css';
import './css/ui/pagina.css';
import './css/ui/avatar.css';
import './css/ui/estados.css';
import './css/ui/navegacion.css';
import './css/ui/feedback.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
