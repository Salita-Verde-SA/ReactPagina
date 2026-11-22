const PATRON_WEB = /^https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|playlist|album)\/([A-Za-z0-9]+)/
const PATRON_URI = /^spotify:(track|playlist|album):([A-Za-z0-9]+)$/

/** Convierte un enlace o URI de Spotify (track, playlist o álbum) en la URL de su reproductor embebido (tema oscuro). */
export function urlEmbedSpotify(enlace) {
  if (!enlace) return null
  const m = String(enlace).trim().match(PATRON_WEB) ?? String(enlace).trim().match(PATRON_URI)
  return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?theme=0` : null
}
