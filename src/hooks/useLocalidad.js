import { useContext } from 'react'
import { LocalidadContext } from '../context/contextos'

export const useLocalidad = () => {
  const context = useContext(LocalidadContext)
  if (!context) {
    throw new Error('useLocalidad debe usarse dentro de LocalidadProvider')
  }
  return context
}
