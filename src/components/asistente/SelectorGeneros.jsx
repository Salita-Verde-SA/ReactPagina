import { useState } from 'react'
import { CATALOGO_GENEROS, GRUPO_GENERO, MAX_GENEROS, etiquetaGenero, sugeridosDe } from '../../utils/catalogos'
import { asistenteEvento } from '../../utils/textos'
import Chip from '../ui/Chip'

const T = asistenteEvento.datos

/**
 * Géneros de un evento o lugar: chips de selección múltiple agrupados según lo que sugiere el tipo de lugar
 * (Estilo, Música, Mixto/Variado), "Ver todos" con el resto del catálogo, contador "n de 5" y ninguno obligatorio.
 * Al llegar al tope los chips no elegidos quedan deshabilitados.
 */
function SelectorGeneros({ tipoLugar, valor, onCambio, id = 'ae-generos' }) {
  const [todos, setTodos] = useState(false)
  const { estilos, musica } = sugeridosDe(tipoLugar)
  const etiqueta = (slug) => etiquetaGenero(slug)
  const lleno = valor.length >= MAX_GENEROS

  const alternar = (slug) => onCambio(valor.includes(slug) ? valor.filter((g) => g !== slug) : [...valor, slug])
  const chip = (slug) => (
    <Chip key={slug} etiqueta={etiqueta(slug)} activo={valor.includes(slug)} disabled={lleno && !valor.includes(slug)} onClick={() => alternar(slug)} />
  )

  const especiales = musica.filter((s) => CATALOGO_GENEROS.find((g) => g.slug === s)?.grupo === GRUPO_GENERO.ESPECIAL)
  const soloMusica = musica.filter((s) => !especiales.includes(s))
  const mostrados = new Set([...estilos, ...musica])
  const resto = CATALOGO_GENEROS.filter((g) => !mostrados.has(g.slug))
  // lo ya elegido que no es sugerido (p. ej. un género viejo) siempre se ve
  const elegidosAparte = valor.filter((s) => !mostrados.has(s) && !resto.some((g) => g.slug === s))

  const grupo = (titulo, slugs) =>
    slugs.length > 0 && (
      <div className="ae-generos__grupo" role="group" aria-label={titulo}>
        <h4>{titulo}</h4>
        <div className="ui-chips">{slugs.map(chip)}</div>
      </div>
    )

  return (
    <div className="ae-generos" id={id}>
      <div className="ae-generos__cabecera">
        <strong>{T.generos}</strong>
        <span className="ae-contador" aria-live="polite">
          {T.generosContador(valor.length)}
        </span>
      </div>
      <p className="ae-ayuda">{T.generosAyuda}</p>
      {grupo(T.grupoEstilo, estilos)}
      {grupo(T.grupoMusica, soloMusica)}
      {especiales.length > 0 && (
        <div className="ae-generos__grupo">
          <div className="ui-chips">{especiales.map(chip)}</div>
        </div>
      )}
      {elegidosAparte.length > 0 && (
        <div className="ui-chips">{elegidosAparte.map(chip)}</div>
      )}
      {resto.length > 0 && (
        <>
          <button type="button" className="ae-enlace" aria-expanded={todos} onClick={() => setTodos((t) => !t)}>
            {todos ? T.verMenos : T.verTodos}
          </button>
          {todos && <div className="ui-chips">{resto.map((g) => chip(g.slug))}</div>}
        </>
      )}
    </div>
  )
}

export default SelectorGeneros
