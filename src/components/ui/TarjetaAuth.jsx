/**
 * Panel de autenticación (dentro de `MarcoAutenticacion`): `h1`, subtítulo, contenido y pie con enlaces.
 * 440 px de ancho; `ancha` lo lleva a 560 px (registro de administrador por pasos). En < 768 px es
 * transparente sobre el resplandor, como el contenido del inicio. Detrás lleva formas neumórficas decorativas
 * (anillos y discos en relieve, solo sombras de los tokens; `aria-hidden`, sin eventos) recortadas por la escena.
 */
function TarjetaAuth({ titulo, subtitulo, ancha = false, pie, children, className = '' }) {
  return (
    <div className="ui-auth-escena">
      <div className="ui-auth-deco" aria-hidden="true">
        <span className="ui-auth-deco__forma ui-auth-deco__forma--anillo">
          <span className="ui-auth-deco__forma ui-auth-deco__forma--hueco">
            <span className="ui-auth-deco__forma ui-auth-deco__forma--disco" />
          </span>
        </span>
        <span className="ui-auth-deco__forma ui-auth-deco__forma--lateral" />
        <span className="ui-auth-deco__forma ui-auth-deco__forma--hundido" />
      </div>
      <section className={`ui-auth ${ancha ? 'ui-auth--ancha' : ''} ${className}`.trim()}>
        <header className="ui-auth__cabecera">
          {/* Decorativa: la marca "Rumble" ya está escrita en el marco */}
          <span className="ui-auth__disco" aria-hidden="true">
            <img className="ui-auth__logo" src="/img/paletaenverde.png" alt="" width="44" height="44" />
          </span>
          <h1>{titulo}</h1>
          {subtitulo && <p>{subtitulo}</p>}
        </header>
        {children}
        {pie && <p className="ui-auth__pie">{pie}</p>}
      </section>
    </div>
  )
}

export default TarjetaAuth
