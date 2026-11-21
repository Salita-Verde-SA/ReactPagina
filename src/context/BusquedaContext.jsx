import { createContext, useContext, useMemo, useState } from 'react'

const INERTE = { buscando: false, setBuscando: () => {} }
const BusquedaContext = createContext(INERTE)

/** Estado compartido de "hay una búsqueda en curso": lo publica /buscar y lo lee el buscador del header. */
export function BusquedaProvider({ children }) {
  const [buscando, setBuscando] = useState(false)
  const valor = useMemo(() => ({ buscando, setBuscando }), [buscando])
  return <BusquedaContext.Provider value={valor}>{children}</BusquedaContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBusqueda() {
  return useContext(BusquedaContext)
}
