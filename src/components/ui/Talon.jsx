import '../../css/ui/talon.css'
/**
 * Forma de entrada de papel con troquel. `horizontal` (entradas): cuerpo + troquel a la derecha separados por una
 * línea perforada con muescas; `corte` (carrito): cabecera y líneas separadas por un corte horizontal perforado.
 * Las muescas son recortes reales de máscara (se ve el fondo detrás), no círculos pintados. La máscara recorta
 * también los anillos de foco: por eso lo que se enfoca (botones del troquel) vive dentro de zonas sin muesca y
 * cada botón dibuja su propio foco.
 */
function Talon({ variante = 'horizontal', elegido = false, agotado = false, className = '', children, ...resto }) {
  return (
    <div
      className={`ui-talon ui-talon--${variante} ${className}`.trim()}
      data-elegido={elegido ? '' : undefined}
      data-agotado={agotado ? '' : undefined}
      {...resto}
    >
      {children}
    </div>
  )
}

export default Talon
