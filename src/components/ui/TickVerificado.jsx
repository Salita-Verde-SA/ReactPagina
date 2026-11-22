import '../../css/ui/tick.css'

const LOBULOS = 10
const TAMANIOS = { sm: 14, md: 18, lg: 22 }

/** Contorno de roseta festoneada (10 lóbulos) centrado en 12,12, calculado una vez. */
const ROSETA = (() => {
  const puntos = []
  const pasos = LOBULOS * 12
  for (let i = 0; i < pasos; i += 1) {
    const angulo = (i / pasos) * Math.PI * 2
    const radio = 10.2 + 1.5 * Math.cos(angulo * LOBULOS)
    puntos.push(`${(12 + radio * Math.cos(angulo)).toFixed(2)} ${(12 + radio * Math.sin(angulo)).toFixed(2)}`)
  }
  return `M${puntos.join('L')}Z`
})()

/**
 * Tick de cuenta verificada: roseta verde con check. Va en línea con el texto (centrado en vertical) y se anuncia
 * como imagen "Cuenta verificada" (con tooltip). Tamaños: sm 14 px, md 18 px, lg 22 px. Colores por tokens
 * (`--tick-fondo`, `--tick-check`); la forma y el check dicen "verificado" sin depender del color.
 */
function TickVerificado({ tamanio = 'sm', className = '' }) {
  const px = TAMANIOS[tamanio] ?? TAMANIOS.sm
  return (
    <svg
      role="img"
      aria-label="Cuenta verificada"
      className={`ui-tick ${className}`.trim()}
      width={px}
      height={px}
      viewBox="0 0 24 24"
    >
      <title>Cuenta verificada</title>
      <path d={ROSETA} className="ui-tick__roseta" />
      <path d="M7.4 12.4l3.2 3.2 6-6.6" className="ui-tick__check" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default TickVerificado
