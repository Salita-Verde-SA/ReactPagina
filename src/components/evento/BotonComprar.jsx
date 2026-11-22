import { BorderBeam } from 'border-beam'

/**
 * CTA primario de la compra con el haz existente (una sola instancia por pantalla). `texto` es lo visible;
 * `nombre` (opcional) es el nombre accesible completo cuando el texto visible es una versión corta.
 */
function BotonComprar({ tema, activo, deshabilitado, onClick, className = '', children, nombre }) {
  return (
    <BorderBeam size="pulse-inner" colorVariant="mono" strength={0.7} theme={tema} active={activo} className="ui-haz ui-haz--cta">
      <button type="button" className={`ui-boton ui-boton--primario ${className}`.trim()} onClick={onClick} disabled={deshabilitado}>
        {children}
        {nombre && <span className="solo-lectores">{nombre}</span>}
      </button>
    </BorderBeam>
  )
}

export default BotonComprar
