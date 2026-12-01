/**
 * Catálogos de la UI: tipos de lugar (con su valor del enum TipoLugar del backend) y géneros/subtipos.
 * Los ids de género y subtipo son los slugs que guarda y filtra el backend (minúscula, sin tildes).
 */

export const TIPOS_LUGAR = [
  'BAR', 'BOLICHE', 'FESTIVAL', 'STAND_UP', 'CONCIERTO', 'TEATRO', 'DEGUSTACION', 'RESTAURANTE',
  'CENTRO_CULTURAL', 'FERIA', 'CINE_AIRE_LIBRE', 'MUSEO', 'PENA', 'CINE', 'CASINO', 'BODEGA', 'EXCURSIONES',
]


// Definimos los datos iniciales para las barras laterales
export const generosData = [
    { id: 'techno', img: '/img/Generos/TECHNO.jpg', alt: 'Techno', label: 'Techno', type: 'genero' },
    { id: 'cachengue', img: '/img/Generos/CACHENGUE.jpg', alt: 'Cachengue', label: 'Cachengue', type: 'genero' },
    { id: 'trap', img: '/img/Generos/TRAP.jpg', alt: 'Trap', label: 'Trap', type: 'genero' },
    { id: 'reggaeton', img: '/img/Generos/REGUETTON.jpg', alt: 'Reggaeton', label: 'Reggaeton', type: 'genero' },
    { id: 'rock', img: '/img/Generos/ROCK.jpg', alt: 'Rock', label: 'Rock', type: 'genero' },
    { id: 'pop', img: '/img/Generos/POP.jpg', alt: 'Pop', label: 'Pop', type: 'genero' },
    { id: 'electronica', img: '/img/Generos/ELECTRONICA.jpg', alt: 'Electrónica', label: 'Electrónica', type: 'genero' },
    { id: 'indie', img: '/img/Generos/INDIE.jpg', alt: 'Indie', label: 'Indie', type: 'genero' },
    { id: 'jazz', img: '/img/Generos/JAZZ.jpg', alt: 'Jazz', label: 'Jazz', type: 'genero' },
    { id: 'melodico', img: '/img/Generos/MELODICO.jpg', alt: 'Melódico', label: 'Melódico', type: 'genero' },
    { id: 'rap', img: '/img/Generos/RAP.jpg', alt: 'Rap x Freestyle', label: 'Rap x Freestyle', type: 'genero' },
    { id: 'folklore', img: '/img/Generos/FOLKLORE.jpg', alt: 'Folklore', label: 'Folklore', type: 'genero' },
];

export const lugaresData = [
    { id: 'bares', img: '/img/LugaresCont/BAR.jpg', alt: 'Bares', label: 'Bares', tipoLugar: 'BAR', type: 'lugar' },
    { id: 'boliches', img: '/img/LugaresCont/BOLICHE.jpg', alt: 'Boliche', label: 'Boliches', tipoLugar: 'BOLICHE', type: 'lugar' },
    { id: 'festivales', img: '/img/LugaresCont/FESTIVAL.jpg', alt: 'Festivales', label: 'Festivales', tipoLugar: 'FESTIVAL', type: 'lugar' },
    { id: 'standups', img: '/img/LugaresCont/STANDUP.jpg', alt: 'Stand Ups', label: 'Stand Ups', tipoLugar: 'STAND_UP', type: 'lugar' },
    { id: 'conciertos', img: '/img/LugaresCont/CONCIERTO.jpg', alt: 'Conciertos', label: 'Conciertos', tipoLugar: 'CONCIERTO', type: 'lugar' },
    { id: 'teatro', img: '/img/LugaresCont/OBRADETEATRO.jpg', alt: 'Obras de Teatro', label: 'Obras de Teatro', tipoLugar: 'TEATRO', type: 'lugar' },
    { id: 'degustaciones', img: '/img/LugaresCont/DEGUSTACIONES.jpg', alt: 'Degustaciones', label: 'Degustaciones', tipoLugar: 'DEGUSTACION', type: 'lugar' },
    { id: 'restaurantes', img: '/img/LugaresCont/RESTAURANT.jpg', alt: 'Restaurantes', label: 'Restaurantes', tipoLugar: 'RESTAURANTE', type: 'lugar' },
    { id: 'centrosculturales', img: '/img/LugaresCont/CENTROCULT.jpg', alt: 'Centros Culturales', label: 'Centros Culturales', tipoLugar: 'CENTRO_CULTURAL', type: 'lugar' },
    { id: 'ferias', img: '/img/LugaresCont/FERIAS.jpg', alt: 'Ferias', label: 'Ferias', tipoLugar: 'FERIA', type: 'lugar' },
    { id: 'cineairelibre', img: '/img/LugaresCont/CINEALAIRE.jpg', alt: 'Cine al Aire Libre', label: 'Cine al Aire Libre', tipoLugar: 'CINE_AIRE_LIBRE', type: 'lugar' },
    { id: 'museos', img: '/img/LugaresCont/MUSEO.jpg', alt: 'Museos', label: 'Museos', tipoLugar: 'MUSEO', type: 'lugar' },
    { id: 'penas', img: '/img/LugaresCont/PENAS.jpg', alt: 'Peñas', label: 'Peñas', tipoLugar: 'PENA', type: 'lugar' },

    { id: 'cines', img: '/img/LugaresCont/CINE.jpg', alt: 'Cines', label: 'Cines', tipoLugar: 'CINE', type: 'lugar' },
    { id: 'casinos', img: '/img/LugaresCont/CASINO.jpg', alt: 'Casinos', label: 'Casinos', tipoLugar: 'CASINO', type: 'lugar' },
    { id: 'bodegas', img: '/img/LugaresCont/BODEGA.jpg', alt: 'Bodegas', label: 'Bodegas', tipoLugar: 'BODEGA', type: 'lugar' },
    { id: 'excursiones', img: '/img/LugaresCont/EXCURSIONES.svg', alt: 'Excursiones', label: 'Excursiones', tipoLugar: 'EXCURSIONES', type: 'lugar' },
];

// Datos para la barra izquierda SEGÚN el lugar seleccionado en la derecha
export const subtiposPorLugar = {
    todos: generosData, // Estado inicial
    bares: [
        { id: 'cerveceria', img: '/img/Subtipos/cerveceria.jpg', label: 'Cervecería', type: 'subtipo-bar' },
        { id: 'vinoteca', img: '/img/Subtipos/vinoteca.jpg', label: 'Vinoteca', type: 'subtipo-bar' },
        // { id: 'tapas', img: '/img/Subtipos/tapas.jpg', label: 'Bar de Tapas', type: 'subtipo-bar' },
        { id: 'cocteleria', img: '/img/Subtipos/cocteleria.jpg', label: 'Coctelería', type: 'subtipo-bar' },
    ],
    boliches: [ // Los géneros musicales originales
        { id: 'techno', img: '/img/Generos/TECHNO.jpg', label: 'Techno', type: 'subtipo-boliche' },
        { id: 'cachengue', img: '/img/Generos/CACHENGUE.jpg', label: 'Cachengue', type: 'subtipo-boliche' },
        { id: 'trap', img: '/img/Generos/TRAP.jpg', label: 'Trap', type: 'subtipo-boliche' },
        { id: 'reggaeton', img: '/img/Generos/REGUETTON.jpg', label: 'Reggaeton', type: 'subtipo-boliche' },
        { id: 'electronica', img: '/img/Generos/ELECTRONICA.jpg', label: 'Electrónica', type: 'subtipo-boliche' },
    ],
    // Puedes añadir más mapeos aquí para otros lugares si tienen subtipos relevantes
    // Por ejemplo, para 'degustaciones':
    degustaciones: [
        { id: 'vinos', img: '/img/Subtipos/vinos.jpg', label: 'Vinos', type: 'subtipo-degustacion' },
        { id: 'cervezas', img: '/img/Subtipos/cervezas.jpg', label: 'Cervezas', type: 'subtipo-degustacion' },
        { id: 'quesos', img: '/img/Subtipos/quesos.jpg', label: 'Quesos', type: 'subtipo-degustacion' },
        { id: 'maridaje', img: '/img/Subtipos/quesos.jpg', label: 'Maridaje', type: 'subtipo-degustacion' },
    ],
    restaurantes: [
        { id: 'parrilla', img: '/img/Subtipos/parrilla.jpg', label: 'Parrilla', type: 'subtipo-restaurante' },
        { id: 'sushi', img: '/img/Subtipos/sushi.jpg', label: 'Sushi', type: 'subtipo-restaurante' },
        { id: 'italiana', img: '/img/Subtipos/italiana.jpg', label: 'Italiana', type: 'subtipo-restaurante' },
        { id: 'mexicana', img: '/img/Subtipos/mexicana.jpg', label: 'Mexicana', type: 'subtipo-restaurante' },
        { id: 'vegano', img: '/img/Subtipos/vegano.jpg', label: 'Vegano', type: 'subtipo-restaurante' },
        { id: 'tenedorlibre', img: '/img/Subtipos/tenedorLibre.jpg', label: 'Tenedor Libre', type: 'subtipo-restaurante' },
    ],
    penas: [
        { id: 'folklore', img: '/img/Generos/FOLKLORE.jpg', label: 'Folklore', type: 'subtipo-pena' },
        { id: 'tango', img: '/img/Subtipos/tango.jpg', label: 'Tango', type: 'subtipo-pena' },
        { id: 'chamame', img: '/img/Subtipos/chamame.jpg', label: 'Chamame', type: 'subtipo-pena' },
    ],
    conciertos: [
        { id: 'rock', img: '/img/Generos/ROCK.jpg', label: 'Rock', type: 'subtipo-concierto' },
        { id: 'jazz', img: '/img/Generos/JAZZ.jpg', label: 'Jazz', type: 'subtipo-concierto' },
        { id: 'melodico', img: '/img/Generos/MELODICO.jpg', label: 'Melódico', type: 'subtipo-concierto' },
        { id: 'pop', img: '/img/Generos/POP.jpg', label: 'Pop', type: 'subtipo-concierto' },
        { id: 'rap', img: '/img/Generos/RAP.jpg', label: 'Rap x Freestyle', type: 'subtipo-concierto' },
        { id: 'folklore', img: '/img/Generos/FOLKLORE.jpg', label: 'Folklore', type: 'subtipo-concierto' },
    ],
    festivales: [
        { id: 'techno', img: '/img/Generos/TECHNO.jpg', label: 'Techno', type: 'subtipo-festival' },
        { id: 'cachengue', img: '/img/Generos/CACHENGUE.jpg', label: 'Cachengue', type: 'subtipo-festival' },
        { id: 'rock', img: '/img/Generos/ROCK.jpg', label: 'Rock', type: 'subtipo-festival' },
        { id: 'pop', img: '/img/Generos/POP.jpg', label: 'Pop', type: 'subtipo-festival' },
        { id: 'electronica', img: '/img/Generos/ELECTRONICA.jpg', label: 'Electrónica', type: 'subtipo-festival' },
    ],
    ferias: [
        { id: 'artesanal', img: '/img/Subtipos/artesanal.jpg', label: 'Artesanal', type: 'subtipo-feria' },
        { id: 'gastronomica', img: '/img/Subtipos/gastronomica.jpg', label: 'Gastronómica', type: 'subtipo-feria' },
        { id: 'ropa', img: '/img/Subtipos/feriaderopa.jpg', label: 'Ropa', type: 'subtipo-feria' },
    ],
    bodegas: [
        { id: 'degustacion_vinos', img: '/img/Subtipos/vinos.jpg', label: 'Degustación de Vinos', type: 'subtipo-bodega' },
        { id: 'visita_guiada', img: '/img/Subtipos/visitaguiada.jpg', label: 'Visita Guiada', type: 'subtipo-bodega' },
    ],
    excursiones: [
        { id: 'trekking', img: '/img/Subtipos/trekking.svg', label: 'Trekking', type: 'subtipo-excursion' },
        { id: 'turismo', img: '/img/Subtipos/turismo.svg', label: 'Turismo', type: 'subtipo-excursion' },
        { id: 'cabalgata', img: '/img/Subtipos/cabalgata.svg', label: 'Cabalgata', type: 'subtipo-excursion' },
        { id: 'kayak', img: '/img/Subtipos/kayak.svg', label: 'Kayak', type: 'subtipo-excursion' },
        { id: 'rafting', img: '/img/Subtipos/rafting.svg', label: 'Rafting', type: 'subtipo-excursion' },
        { id: 'escalada', img: '/img/Subtipos/escalada.svg', label: 'Escalada', type: 'subtipo-excursion' },
        { id: 'mountain_bike', img: '/img/Subtipos/mountain_bike.svg', label: 'Mountain bike', type: 'subtipo-excursion' },
        { id: 'parapente', img: '/img/Subtipos/parapente.svg', label: 'Parapente', type: 'subtipo-excursion' },
        { id: 'tirolesa', img: '/img/Subtipos/tirolesa.svg', label: 'Tirolesa y canopy', type: 'subtipo-excursion' },
        { id: 'travesia_4x4', img: '/img/Subtipos/travesia_4x4.svg', label: 'Travesías 4x4', type: 'subtipo-excursion' },
        { id: 'avistaje_aves', img: '/img/Subtipos/avistaje_aves.svg', label: 'Avistaje de aves', type: 'subtipo-excursion' },
        { id: 'termas', img: '/img/Subtipos/termas.svg', label: 'Termas', type: 'subtipo-excursion' },
        { id: 'ski', img: '/img/Subtipos/ski.svg', label: 'Ski y snowboard', type: 'subtipo-excursion' },
        { id: 'astroturismo', img: '/img/Subtipos/astroturismo.svg', label: 'Astroturismo', type: 'subtipo-excursion' },
    ],
};

// ---- Géneros de un evento o lugar (catálogo único; el backend es la fuente: `CatalogoGeneros`) ----
// Un test de contrato compara este catálogo con el fixture que genera el backend (`__fixtures__/catalogoGeneros.json`).

export const MAX_GENEROS = 5

export const GRUPO_GENERO = { MUSICA: 'MUSICA', ESTILO: 'ESTILO', ESPECIAL: 'ESPECIAL' }

/** Todos los géneros válidos, en el orden del backend: `{ slug, etiqueta, grupo }`. */
export const CATALOGO_GENEROS = [
  { slug: 'techno', etiqueta: 'Techno', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'house', etiqueta: 'House', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'electronica', etiqueta: 'Electrónica', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'cachengue', etiqueta: 'Cachengue', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'cumbia', etiqueta: 'Cumbia', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'cuarteto', etiqueta: 'Cuarteto', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'trap', etiqueta: 'Trap', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'reggaeton', etiqueta: 'Reggaeton', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'rap', etiqueta: 'Rap x Freestyle', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'rock', etiqueta: 'Rock', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'pop', etiqueta: 'Pop', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'indie', etiqueta: 'Indie', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'jazz', etiqueta: 'Jazz', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'melodico', etiqueta: 'Melódico', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'folklore', etiqueta: 'Folklore', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'tango', etiqueta: 'Tango', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'chamame', etiqueta: 'Chamamé', grupo: GRUPO_GENERO.MUSICA },
  { slug: 'cerveceria', etiqueta: 'Cervecería', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'vinoteca', etiqueta: 'Vinoteca', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'cocteleria', etiqueta: 'Coctelería', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'vinos', etiqueta: 'Vinos', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'cervezas', etiqueta: 'Cervezas', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'quesos', etiqueta: 'Quesos', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'maridaje', etiqueta: 'Maridaje', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'parrilla', etiqueta: 'Parrilla', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'sushi', etiqueta: 'Sushi', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'italiana', etiqueta: 'Italiana', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'mexicana', etiqueta: 'Mexicana', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'vegano', etiqueta: 'Vegano', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'tenedorlibre', etiqueta: 'Tenedor libre', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'artesanal', etiqueta: 'Artesanal', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'gastronomica', etiqueta: 'Gastronómica', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'ropa', etiqueta: 'Ropa', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'degustacion_vinos', etiqueta: 'Degustación de vinos', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'visita_guiada', etiqueta: 'Visita guiada', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'trekking', etiqueta: 'Trekking', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'turismo', etiqueta: 'Turismo', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'cabalgata', etiqueta: 'Cabalgata', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'kayak', etiqueta: 'Kayak', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'rafting', etiqueta: 'Rafting', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'escalada', etiqueta: 'Escalada', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'mountain_bike', etiqueta: 'Mountain bike', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'parapente', etiqueta: 'Parapente', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'tirolesa', etiqueta: 'Tirolesa y canopy', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'travesia_4x4', etiqueta: 'Travesías 4x4', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'avistaje_aves', etiqueta: 'Avistaje de aves', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'termas', etiqueta: 'Termas', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'ski', etiqueta: 'Ski y snowboard', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'astroturismo', etiqueta: 'Astroturismo', grupo: GRUPO_GENERO.ESTILO },
  { slug: 'mixto', etiqueta: 'Música mixta', grupo: GRUPO_GENERO.ESPECIAL },
  { slug: 'variado', etiqueta: 'Variado', grupo: GRUPO_GENERO.ESPECIAL },
]

/** Lo que ofrece el selector para cada tipo de lugar: `{ estilos, musica }` (slugs). Un tipo sin lista ofrece nada y acepta todo. */
const MUSICA_COMUN = ['techno', 'house', 'electronica', 'cachengue', 'cumbia', 'cuarteto', 'trap', 'reggaeton', 'rap', 'rock', 'pop', 'indie', 'jazz', 'melodico', 'folklore', 'tango', 'chamame', 'mixto', 'variado']
export const SUGERIDOS_POR_TIPO = {
  BAR: { estilos: ['cerveceria', 'vinoteca', 'cocteleria'], musica: MUSICA_COMUN },
  BOLICHE: { estilos: [], musica: MUSICA_COMUN },
  FESTIVAL: { estilos: [], musica: MUSICA_COMUN },
  STAND_UP: { estilos: [], musica: [] },
  CONCIERTO: { estilos: [], musica: MUSICA_COMUN },
  TEATRO: { estilos: [], musica: [] },
  DEGUSTACION: { estilos: ['vinos', 'cervezas', 'quesos', 'maridaje'], musica: MUSICA_COMUN },
  RESTAURANTE: { estilos: ['parrilla', 'sushi', 'italiana', 'mexicana', 'vegano', 'tenedorlibre'], musica: MUSICA_COMUN },
  CENTRO_CULTURAL: { estilos: [], musica: MUSICA_COMUN },
  FERIA: { estilos: ['artesanal', 'gastronomica', 'ropa'], musica: MUSICA_COMUN },
  CINE_AIRE_LIBRE: { estilos: [], musica: [] },
  MUSEO: { estilos: [], musica: [] },
  PENA: { estilos: [], musica: MUSICA_COMUN },
  CINE: { estilos: [], musica: [] },
  CASINO: { estilos: [], musica: MUSICA_COMUN },
  BODEGA: { estilos: ['degustacion_vinos', 'visita_guiada'], musica: MUSICA_COMUN },
  EXCURSIONES: { estilos: ['trekking', 'turismo', 'cabalgata', 'kayak', 'rafting', 'escalada', 'mountain_bike', 'parapente', 'tirolesa', 'travesia_4x4', 'avistaje_aves', 'termas', 'ski', 'astroturismo'], musica: [] },
}

/**
 * Etiqueta para mostrar de un género o subtipo (id/slug o etiqueta ya lista): "cocteleria" -> "Coctelería".
 * Un valor desconocido se muestra capitalizado y sin guiones bajos.
 */
export function etiquetaGenero(valor) {
  if (!valor) return ''
  const clave = String(valor).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim().replace(/\s+/g, '-')
  const conocido = todosLosGeneros().find((g) => g.id === clave)
  if (conocido) return conocido.label
  const texto = String(valor).replace(/_/g, ' ').trim()
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

/** Valor TipoLugar del backend para un id de lugar de la UI (`undefined` para 'todos' o desconocidos). */
export function tipoLugarDeId(idLugar) {
  return lugaresData.find((l) => l.id === idLugar)?.tipoLugar
}

/** Todos los géneros/subtipos de la UI como `{ id, label }`, sin repetir ids (para selectores de filtro). */
export function todosLosGeneros() {
  const vistos = new Map()
  for (const lista of Object.values(subtiposPorLugar)) {
    for (const { id, label } of lista) {
      if (!vistos.has(id)) vistos.set(id, { id, label })
    }
  }
  // Los géneros del catálogo que las listas por lugar no traen (house, cumbia, cuarteto, mixto, variado...)
  for (const { slug, etiqueta } of CATALOGO_GENEROS) {
    if (!vistos.has(slug)) vistos.set(slug, { id: slug, label: etiqueta })
  }
  return [...vistos.values()]
}

/** `{ estilos, musica }` sugeridos para un tipo de lugar (vacíos si el tipo no tiene lista propia). */
export function sugeridosDe(tipo) {
  return SUGERIDOS_POR_TIPO[tipo] ?? { estilos: [], musica: [] }
}

/** `{ slug, etiqueta, grupo }` de un slug del catálogo, o `undefined` si no pertenece. */
export function generoDelCatalogo(slug) {
  return CATALOGO_GENEROS.find((g) => g.slug === slug)
}
