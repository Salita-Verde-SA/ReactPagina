import { Component } from 'react'
import EstadoVacio from './ui/EstadoVacio'
import { TEXTOS } from '../utils/textos'
import '../css/paginas/notFound.css'

/**
 * Red de seguridad de render: si un componente lanza, muestra un fallback con una acción de recargar
 * en lugar de dejar la pantalla en blanco. Va fuera del Router (no usa enlaces).
 */
class ErrorBoundary extends Component {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  componentDidCatch(error, info) {
    console.error('Error de render capturado:', error, info?.componentStack)
  }

  render() {
    if (!this.state.fallo) return this.props.children
    const recargar = this.props.alRecargar ?? (() => window.location.reload())
    return (
      <div className="pagina-error pagina-error--boundary" role="alert">
        <h1 className="pagina-error__titulo">Error inesperado</h1>
        <EstadoVacio
          icono="alerta"
          texto={TEXTOS.errorInesperado.texto}
          accion={{ texto: TEXTOS.errorInesperado.accion, onClick: recargar }}
        />
      </div>
    )
  }
}

export default ErrorBoundary
