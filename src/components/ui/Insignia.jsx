/** Insignia estática con tokens (p. ej. variante "verificado"). */
function Insignia({ variante, className = '', children }) {
  const clase = ['ui-insignia', variante && `ui-insignia--${variante}`, className].filter(Boolean).join(' ')
  return <span className={clase}>{children}</span>
}

export default Insignia
