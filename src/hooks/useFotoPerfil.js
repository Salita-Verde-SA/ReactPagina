import { useEffect, useState } from 'react'
import { construirUrl } from '../services/api'

/** URL de la foto de perfil del usuario (o null si no tiene / no carga). Comprueba que la imagen exista. */
export function useFotoPerfil(usuario) {
  const [foto, setFoto] = useState('/img/profile.jpeg')

  useEffect(() => {
    if (!usuario?.id) return undefined
    const tieneFoto = usuario.fotoPerfil && usuario.fotoPerfil.trim() !== '' && usuario.fotoPerfil !== 'null'
    if (!tieneFoto) {
      setFoto(null)
      return undefined
    }
    let vigente = true
    const url = construirUrl(`/usuarios/${usuario.id}/foto-perfil?t=${Date.now()}`)
    const img = new Image()
    img.onload = () => vigente && setFoto(url)
    img.onerror = () => vigente && setFoto(null)
    img.src = url
    return () => {
      vigente = false
    }
  }, [usuario])

  return foto
}
