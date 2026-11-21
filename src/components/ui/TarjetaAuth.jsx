/**
 * Panel de autenticación (dentro de `MarcoAutenticacion`): lockup de marca (paleta + `h1`), subtítulo, contenido y pie con enlaces.
 * 440 px de ancho; `ancha` lo lleva a 560 px (registro de administrador por pasos). En < 768 px es
 * transparente sobre el resplandor, como el contenido del inicio.
 */
function TarjetaAuth({ titulo, subtitulo, ancha = false, pie, children, className = '' }) {
  return (
    <section className={`ui-auth ${ancha ? 'ui-auth--ancha' : ''} ${className}`.trim()}>
      <header className="ui-auth__cabecera">
        {/* Decorativa: la marca "Rumble" ya está escrita en el marco */}
        <div className="ui-auth__marca">
          <img className="ui-auth__logo" src="/img/paletaenverde.png" alt="" width="44" height="44" />
          <h1>{titulo}</h1>
        </div>
        {subtitulo && <p>{subtitulo}</p>}
      </header>
      {children}
      {pie && <p className="ui-auth__pie">{pie}</p>}
    </section>
  )
}

export default TarjetaAuth
