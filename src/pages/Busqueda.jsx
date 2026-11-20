import { useSearchParams } from 'react-router-dom'

/** Placeholder: la página de resultados se completa en el grupo 8 del change funcionalidad-coherente. */
function Busqueda() {
  const [params] = useSearchParams()
  const q = params.get('q') || ''
  return (
    <main className="contenedor-pagina">
      <h1>Buscar eventos</h1>
      {q ? <p>Resultados para &ldquo;{q}&rdquo; (próximamente).</p> : <p>Próximamente.</p>}
    </main>
  )
}

export default Busqueda
