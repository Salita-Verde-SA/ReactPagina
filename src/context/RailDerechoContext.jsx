import { createContext, useContext } from 'react'

const RailDerechoContext = createContext(null)

/** Elemento DOM del carril derecho del marco (>= 1280 px): las páginas pueden proyectar allí sus filtros. */
export function RailDerechoProvider({ elemento, children }) {
  return <RailDerechoContext.Provider value={elemento}>{children}</RailDerechoContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useRailDerecho() {
  return useContext(RailDerechoContext)
}
