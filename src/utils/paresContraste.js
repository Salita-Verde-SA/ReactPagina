/**
 * Pares de contraste que tokens.css debe cumplir (design D6).
 * Cada par: { texto, fondo, minimo, temas, sobre?, nota? }.
 * - `texto` y `fondo` son nombres de tokens (`--tinta`) o colores literales.
 * - `sobre`: si el fondo es translúcido (vidrio), se compone antes sobre este color de referencia.
 *   Gris medio `#808080` para capas sobre la app; blanco (peor caso) para leyendas sobre fotos.
 * - `minimo`: 4.5 para texto, 3 para límites de componentes y estados.
 */

const AMBOS = ['oscuro', 'claro']
const SUPERFICIES = ['--marco', '--panel', '--elevado', '--elevado-hover']

const textoSobreSuperficies = ['--tinta', '--tinta-suave', '--verde-texto', '--peligro-texto', '--aviso-texto', '--info-texto'].flatMap(
  (texto) => SUPERFICIES.map((fondo) => ({ texto, fondo, minimo: 4.5, temas: AMBOS })),
)

const limitesSobreSuperficies = ['--borde-control', '--foco'].flatMap((texto) =>
  ['--marco', '--panel', '--elevado'].map((fondo) => ({ texto, fondo, minimo: 3, temas: AMBOS })),
)

export const PARES_CONTRASTE = [
  ...textoSobreSuperficies,
  ...limitesSobreSuperficies,
  { texto: '--tinta', fondo: '--elevado', minimo: 4.5, temas: AMBOS, nota: 'iniciales del avatar' },
  { texto: '--verde-texto', fondo: '--elevado-hover', minimo: 4.5, temas: AMBOS, nota: 'opción activa del segmentado' },
  { texto: '--verde-tinta', fondo: '--verde', minimo: 4.5, temas: AMBOS, nota: 'icono/texto sobre el verde de marca' },
  { texto: '--peligro-tinta', fondo: '--peligro', minimo: 4.5, temas: AMBOS, nota: 'botones de peligro' },
  { texto: '--tinta', fondo: '--vidrio', sobre: '#808080', minimo: 4.5, temas: AMBOS, nota: 'texto sobre capas flotantes' },
  { texto: '--tinta-suave', fondo: '--vidrio', sobre: '#808080', minimo: 4.5, temas: AMBOS },
  { texto: '--tinta-sobre-foto', fondo: '--vidrio-foto', sobre: '#ffffff', minimo: 4.5, temas: AMBOS, nota: 'leyendas sobre fotos, peor caso' },
  { texto: '--tinta-sobre-foto-suave', fondo: '--vidrio-foto', sobre: '#ffffff', minimo: 4.5, temas: AMBOS },
  { texto: '--verde', fondo: '--vidrio-foto', sobre: '#ffffff', minimo: 3, temas: AMBOS, nota: 'corazon activo de me gusta sobre el vidrio del visor' },
  // Halos de color difuminados (fondo del marco y de los paneles): el texto suave debe seguir legible en su punto más intenso.
  ...['--halo-verde-pico', '--halo-frio-pico'].flatMap((fondo) =>
    ['--panel', '--marco'].map((sobre) => ({ texto: '--tinta-suave', fondo, sobre, minimo: 4.5, temas: AMBOS, nota: 'texto suave sobre el halo' })),
  ),
  // Resplandor del marco: el contenido móvil queda directamente sobre él (texto blanco y suave en su punto más intenso)
  ...['--halo-marco-verde-pico', '--halo-marco-frio-pico'].flatMap((fondo) =>
    ['--tinta', '--tinta-suave'].map((texto) => ({ texto, fondo, sobre: '--marco', minimo: 4.5, temas: AMBOS, nota: 'texto directo sobre el resplandor' })),
  ),
  // Tarjeta de vidrio liviano sobre el resplandor en su punto más intenso (verde y violeta)
  ...['--halo-marco-verde-pico', '--halo-marco-frio-pico'].flatMap((halo) =>
    ['--tinta', '--tinta-suave'].map((texto) => ({ texto, fondo: '--vidrio-tarjeta', sobre: [halo, '--marco'], minimo: 4.5, temas: AMBOS, nota: 'tarjeta de vidrio sobre el resplandor' })),
  ),
  // Paneles de escritorio translúcidos sobre el resplandor, y tarjetas de vidrio encima (peor caso: hover)
  ...['--halo-marco-verde-pico', '--halo-marco-frio-pico'].flatMap((halo) =>
    ['--tinta', '--tinta-suave', '--verde-texto'].flatMap((texto) => [
      { texto, fondo: '--panel-vidrio', sobre: [halo, '--marco'], minimo: 4.5, temas: AMBOS, nota: 'panel translúcido sobre el resplandor' },
      { texto, fondo: '--vidrio-tarjeta-panel-hover', sobre: ['--panel-vidrio', halo, '--marco'], minimo: 4.5, temas: AMBOS, nota: 'tarjeta de vidrio sobre el panel' },
    ]),
  ),
  ...['--halo-marco-verde-pico', '--halo-marco-frio-pico'].flatMap((halo) =>
    ['--tinta', '--tinta-suave'].map((texto) => ({ texto, fondo: '--panel-vidrio-fuerte', sobre: [halo, '--marco'], minimo: 4.5, temas: AMBOS, nota: 'filtros y planes' })),
  ),
  // Menús flotantes (avatar y localidad): peor caso = foto blanca debajo (oscuro) o negra (claro)
  ...['--tinta', '--peligro-texto', '--verde-texto', '--info-texto'].flatMap((texto) => [
    { texto, fondo: '--vidrio-menu', sobre: '#ffffff', minimo: 4.5, temas: ['oscuro'], nota: 'menú de vidrio sobre foto blanca' },
    { texto, fondo: '--vidrio-menu', sobre: '#000000', minimo: 4.5, temas: ['claro'], nota: 'menú de vidrio sobre foto negra' },
  ]),
  { texto: '--tinta', fondo: '--vidrio-menu-solido', minimo: 4.5, temas: AMBOS, nota: 'fallback sin transparencia' },
  { texto: '--tinta', fondo: '--vidrio-header', sobre: '#808080', minimo: 4.5, temas: AMBOS, nota: 'header sobre contenido de brillo medio' },
  { texto: '--tinta-sobre-foto', fondo: '--vidrio-foto-solido', minimo: 4.5, temas: AMBOS, nota: 'fallback sin transparencia' },
  { texto: '--tinta-sobre-foto-suave', fondo: '--vidrio-foto-solido', minimo: 4.5, temas: AMBOS },
  { texto: '--tick-check-foto', fondo: '--tick-fondo-foto', minimo: 3, temas: AMBOS, nota: 'tick de verificado sobre fotos y el visor (siempre el de marca)' },
  { texto: '--tick-fondo-foto', fondo: '--vidrio-foto-solido', minimo: 3, temas: AMBOS, nota: 'disco del tick contra el vidrio oscuro del visor' },
  { texto: '--verde-texto', fondo: '--vidrio', sobre: '#808080', minimo: 3, temas: AMBOS, nota: 'herramienta activa en la barra flotante del editor (ícono)' },
  { texto: '--tinta-suave', fondo: '--vidrio-barra', sobre: '#808080', minimo: 4.5, temas: AMBOS, nota: 'header y barra de filtros (constantes)' },
  { texto: '--tinta', fondo: '--vidrio-barra', sobre: '#808080', minimo: 4.5, temas: AMBOS },
  // Talón (entradas, CTA y carrito): texto sobre el cuerpo y el troquel, y sobre los extremos de la punta con volumen
  ...['--verde-hondo', '--verde-brillo'].map((fondo) => ({
    texto: '--verde-tinta', fondo, minimo: 4.5, temas: AMBOS, nota: 'punta del CTA talón (extremos del degradé)',
  })),
  ...['--tinta', '--tinta-suave'].flatMap((texto) =>
    ['--talon-fondo', '--talon-troquel'].map((fondo) => ({ texto, fondo, minimo: 4.5, temas: AMBOS, nota: 'texto del talón' })),
  ),
  { texto: '--verde-texto', fondo: '--talon-troquel', minimo: 4.5, temas: AMBOS, nota: 'contador y subtotal del talón elegido' },
  { texto: '--verde', fondo: '--panel', minimo: 3, temas: ['oscuro'], nota: 'tile/switch activo contra el panel' },
  {
    texto: '--verde-texto',
    fondo: '--panel',
    minimo: 3,
    temas: ['claro'],
    nota: 'en claro el verde de marca no llega a 3:1: el activo lleva anillo interior --verde-texto',
  },
]
