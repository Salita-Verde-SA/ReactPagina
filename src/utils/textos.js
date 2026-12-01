/**
 * Textos centralizados de estados y feedback (voseo, oración, siempre accionables: qué pasó + qué hacer).
 *
 * Regla de tono: la onda nocturna vive SOLO en los estados de error y de borde listados abajo.
 * Todo lo demás (vacíos informativos, formularios, ajustes, Próximamente, cuenta, seguridad, pagos,
 * administrador, gerente) usa copy simple y amable, sin chistes. Los errores no piden perdón.
 */
export const TEXTOS = {
  // --- Con humor (lista cerrada) ---
  error404: {
    titulo: 'Error 404',
    texto: 'Esta página no existe. La borraron o estás de joda y no te diste cuenta.',
    accion: 'Volver al inicio',
    accionSecundaria: 'Buscar eventos',
  },
  error403: {
    titulo: 'Error 403',
    texto: 'Esta zona es VIP y no estás en la lista.',
    accion: 'Volver al inicio',
  },
  carritoVacio: {
    texto: 'Tu carrito está más vacío que un boliche a las 22.',
    accion: 'Buscar eventos',
  },
  sinEventos: {
    texto: 'Hoy está tranqui por acá. Probá con otra fecha o localidad.',
    accion: 'Limpiar filtros',
  },
  errorServidor: {
    texto: 'Se cortó la música: no pudimos conectar con el servidor.',
    accion: 'Reintentar',
  },
  sinConexion: {
    texto: 'Sin señal, como en el baño del boliche. Revisá tu conexión.',
    accion: 'Reintentar',
  },
  sesionVencida: {
    texto: 'Se terminó la noche. Iniciá sesión de nuevo para seguir.',
    accion: 'Iniciar sesión',
  },
  sinAmigos: {
    texto: 'Todavía no seguís a nadie. La noche es mejor acompañado.',
    accion: 'Buscar amigos',
  },
  errorInesperado: {
    texto: 'Algo se rompió en la pista. Recargá la página.',
    accion: 'Recargar',
  },
  sesionCerrada: 'Nos vemos en la próxima salida.',
  cargaLarga: 'Calentando la previa…',

  // --- Simples ---
  favoritosVacio: {
    texto: 'Acá van a estar los eventos que marques como favoritos.',
    accion: 'Explorar eventos',
  },
  notificacionesVacio: { texto: 'No tenés notificaciones por ahora. Cuando pase algo, te avisamos.' },
  busquedaVacia: { texto: 'No encontramos nada con eso. Probá con otro nombre o género.' },
  fototecaVacia: { texto: 'Todavía no subiste fotos.' },
  carga: 'Cargando…',
  // Título de los diálogos de error (el detalle va en el mensaje)
  errorTitulo: 'Algo salió mal',
  eventoGuardado: 'Evento guardado.',
}

/** Secciones del perfil (copy simple, accionable, sin humor). Aparte de `TEXTOS` porque no son estados `texto`/`accion`. */
export const perfilSecciones = {
  vacio: {
    PROXIMAS: { texto: 'Cuando marques que vas a un evento, aparece acá.' },
    FUI: { texto: 'Los eventos a los que vayas quedan registrados acá.' },
    LUGARES_SEGUIDOS: {
      texto: 'Todavía no seguís ningún lugar. Buscá uno que te guste y tocá "Seguir".',
      accion: 'Buscar lugares',
      to: '/buscar?tipo=lugares',
    },
    LUGARES_FRECUENTES: { texto: 'Los lugares a los que más vayas aparecen acá.' },
    SALIDAS_ME_GUSTAN: { texto: 'Tocá el corazón de un evento para guardarlo acá.' },
    MIS_GENEROS: { texto: 'Todavía no elegiste tus géneros.', accion: 'Elegir mis géneros', to: '/gustos' },
  },
  sinActividad: (nombre) => `${nombre} no comparte su actividad.`,
  errorCarga: 'No pudimos cargar el perfil.',
  verFotos: 'Ver fotos',
  verMas: 'Ver más',
  cargandoMas: 'Cargando…',
  candado: 'Oculta para los demás',
  veces: (n) => (n === 1 ? '1 vez' : `${n} veces`),
  organizar: {
    boton: 'Organizar perfil',
    titulo: 'Organizar perfil',
    ayuda: 'Elegí qué secciones se ven en tu perfil y en qué orden.',
    mostrar: 'Mostrar',
    reordenar: (seccion) => `Reordenar ${seccion}`,
    posicion: (seccion, n, total) => `${seccion}, posición ${n} de ${total}`,
    restablecer: 'Restablecer',
    guardar: 'Guardar',
    guardando: 'Guardando…',
    guardado: 'Listo, tu perfil quedó ordenado.',
    errorGuardar: 'No pudimos guardar el orden. Probá de nuevo.',
    errorCargar: 'No pudimos cargar tu configuración. Probá de nuevo.',
    notaAudiencia: 'Ocultar una sección no cambia quién puede ver tu actividad: eso se elige en Privacidad.',
    enlaceAudiencia: 'Ir a Privacidad',
  },
}

/** Me gusta y comentarios de las fotos de la Fototeca (voseo, oración, accionable, sin humor). */
export const fototecaInteraccionesTextos = {
  meGusta: 'Me gusta',
  quitarMeGusta: 'Quitar me gusta',
  comentarios: 'Comentarios',
  errorMeGusta: 'No pudimos guardar tu me gusta. Probá de nuevo.',
  noDisponible: 'Esta foto ya no está disponible.',
  panel: {
    placeholder: 'Agregá un comentario…',
    opcionesComentario: (nombre) => `Opciones del comentario de ${nombre}`,
  },
  conteoComentarios: {
    abrir: (n) => `${n} ${n === 1 ? 'comentario' : 'comentarios'}. Ver comentarios`,
  },
  previa: {
    vacio: 'Escribí un comentario… Sé el primero',
    comentario: (usuario, texto) => `@${usuario}: ${texto}`,
  },
  pila: {
    uno: (a) => `A ${a} le gustó`,
    dos: (a, b) => `A ${a} y ${b} les gustó`,
    varios: (a, n) => `A ${a} y ${n} ${n === 1 ? 'amigo' : 'amigos'} más les gustó`,
  },
  lesGusto: {
    titulo: 'Les gustó',
    total: (n) => `Les gustó a ${n} ${n === 1 ? 'persona' : 'personas'}`,
    abrir: (n) => `Les gustó a ${n} ${n === 1 ? 'persona' : 'personas'}. Ver quiénes`,
    vacio: 'Todavía no le gustó a nadie.',
    error: 'No pudimos cargar la lista. Probá de nuevo.',
    verMas: 'Ver más',
  },
  hoja: {
    titulo: 'Comentarios',
    campo: 'Escribí un comentario',
    publicar: 'Publicar',
    publicando: 'Publicando…',
    aviso: 'Lo ve quien puede ver esta foto.',
    contador: (n, max) => `${n} de ${max}`,
    verAnteriores: 'Ver anteriores',
    eliminar: 'Eliminar',
    eliminarEtiqueta: (nombre) => `Eliminar el comentario de ${nombre}`,
    confirmarTitulo: '¿Eliminar este comentario?',
    confirmarMensaje: 'No se puede deshacer.',
    vacio: 'Todavía no hay comentarios. Escribí el primero.',
    cerrados: 'Los comentarios están cerrados',
    cerradosDetalle: 'Quien subió la foto los cerró por ahora.',
    cerradosDueno: 'Cerraste los comentarios. Solo vos ves los que ya había.',
    errorCargar: 'No pudimos cargar los comentarios.',
    errorPublicar: 'No pudimos publicar tu comentario. Probá de nuevo.',
    errorEliminar: 'No pudimos eliminar el comentario. Probá de nuevo.',
    reintentar: 'Reintentar',
    maximo: 300,
  },
  menu: {
    lesGusto: 'Les gustó',
    cerrarComentarios: 'Cerrar comentarios',
    abrirComentarios: 'Abrir comentarios',
    cerrados: 'Cerraste los comentarios de esta foto.',
    abiertos: 'Abriste los comentarios de esta foto.',
    errorCerrar: 'No pudimos cambiar los comentarios. Probá de nuevo.',
  },
  notificacion: {
    meGusta: (nombre, otros) =>
      otros > 0 ? `A ${nombre} y ${otros} ${otros === 1 ? 'persona' : 'personas'} más les gustó tu foto` : `A ${nombre} le gustó tu foto`,
    comentario: (nombre, otros) =>
      otros > 0 ? `${nombre} y ${otros} ${otros === 1 ? 'persona' : 'personas'} más comentaron tu foto` : `${nombre} comentó tu foto`,
    miniatura: 'Foto',
  },
}

/** Fototeca del perfil (copy simple, voseo, accionable, sin humor). Aparte de `TEXTOS` por no ser un estado `texto`/`accion`. */
export const fototecaTextos = {
  maximo: 200,
  maximoPorAlbum: 30,
  vacioPropio: { texto: 'Todavía no armaste ningún álbum.', accion: 'Agregar fotos' },
  agregar: 'Agregar fotos',
  organizar: 'Organizar',
  errorCarga: 'No pudimos cargar las fotos.',
  pista: {
    texto: '¿Sabías que podés cambiarle el nombre a tu Fototeca? Probá con «Mis salidas», «Noches», «Mis fotitos» o «Recuerdos».',
    nombres: ['Mis salidas', 'Noches', 'Mis fotitos', 'Recuerdos'],
    ejemplos: 'Nombres sugeridos',
    llamarla: (nombre) => `Llamarla «${nombre}»`,
    cambiar: 'Cambiarle el nombre',
    descartar: 'Descartar la sugerencia',
    exito: (nombre) => `Listo, ahora se llama «${nombre}»`,
  },
  sinAcceso: (nombre) => `${nombre} no comparte sus fotos.`,
  altSinLeyenda: (n, total) => `Foto ${n} de ${total}`,
  album: {
    nombreSinTitulo: 'Álbum',
    abrir: (nombre, fotos) => `Abrir álbum ${nombre}, ${fotos === 0 ? 'sin fotos' : fotos === 1 ? '1 foto' : `${fotos} fotos`}`,
    sinFotos: 'Sin fotos',
    fotos: (n) => (n === 1 ? '1 foto' : `${n} fotos`),
    avisos: {
      ocultoPorAsistencia: 'Solo vos ves este álbum: ocultaste tu asistencia a esa salida.',
      sinAsistencia: 'Solo vos ves este álbum: ya no figurás como asistente de esa salida.',
    },
    avisoCorto: 'Solo vos',
    salida: 'Salida',
    verEvento: (titulo) => `Ver el evento ${titulo}`,
    verLugar: (nombre) => `Ver el lugar ${nombre}`,
    agregarFotos: 'Agregar fotos',
    editar: 'Editar álbum',
    organizar: 'Organizar',
    eliminar: 'Eliminar álbum',
    vacio: 'Este álbum todavía no tiene fotos.',
    cargando: 'Cargando el álbum…',
    errorCarga: 'No pudimos cargar el álbum. Probá de nuevo.',
    noDisponible: 'Este álbum ya no está disponible.',
    abrirFoto: (n, total) => `Abrir la foto ${n} de ${total}`,
    opciones: (nombre) => `Opciones del álbum ${nombre}`,
    menu: { subir: 'Agregar fotos', editar: 'Editar álbum', organizar: 'Organizar fotos', ver: 'Ver todas las fotos', eliminar: 'Eliminar álbum' },
  },
  nuevoAlbum: {
    boton: 'Nuevo álbum',
    titulo: 'Nuevo álbum',
    paso: (n, total) => `Paso ${n} de ${total}`,
    salidaTitulo: '¿De qué salida es?',
    salidaAyuda: 'Elegí una salida a la que fuiste o poné tu propio título.',
    salidas: 'Tus salidas',
    sinSalidas: 'Todavía no tenés salidas pasadas. Podés armar un álbum con tu propio título.',
    yaTieneAlbum: 'Ya tiene álbum',
    tituloLibre: 'Sin salida: ponele un título',
    campoTitulo: 'Título del álbum',
    placeholderTitulo: 'Ej.: Cumple de Sofi',
    siguiente: 'Siguiente',
    atras: 'Atrás',
    fotosTitulo: 'Sumá fotos',
    fotosAyuda: 'Elegí fotos que ya subiste y, si querés, subí nuevas después.',
    tusFotos: 'Tus fotos',
    sinFotosPropias: 'Todavía no tenés fotos subidas. Las podés agregar al álbum apenas lo crees.',
    elegidas: (n, max) => `${n} de ${max} elegidas`,
    elegirFoto: (n) => `Elegir la foto ${n}`,
    portadaTitulo: 'Elegí la portada',
    portadaAyuda: 'Tocá la foto que querés al frente del álbum.',
    sinPortada: 'Sin fotos por ahora: la portada se elige después.',
    portada: (n) => `Usar la foto ${n} como portada`,
    crear: 'Crear álbum',
    creando: 'Creando…',
    creado: 'Listo, armamos tu álbum.',
    ingresaron: (n, total) => `Entraron ${n} de ${total} fotos.`,
    errorCrear: 'No pudimos crear el álbum. Probá de nuevo.',
    errorTitulo: 'Poné un título para el álbum.',
    errorMover: 'No pudimos mover algunas fotos.',
  },
  editarAlbum: {
    titulo: 'Editar álbum',
    campoTitulo: 'Título del álbum',
    salida: 'Salida',
    sinSalida: 'Sin salida',
    vincular: 'Vincular a una salida',
    desvincular: 'Quitar la salida',
    cambiarSalida: 'Elegí una salida',
    guardar: 'Guardar',
    guardando: 'Guardando…',
    cancelar: 'Cancelar',
    guardado: 'Guardamos los cambios.',
    errorGuardar: 'No pudimos guardar los cambios. Probá de nuevo.',
    errorTitulo: 'Un álbum sin salida necesita un título.',
    errorUsada: 'Ya tenés otro álbum de esa salida.',
  },
  moverFoto: {
    titulo: 'Mover a otro álbum',
    ayuda: 'Elegí el álbum de destino.',
    boton: 'Mover a otro álbum',
    lleno: 'Lleno',
    libres: (n) => (n === 1 ? '1 lugar' : `${n} lugares`),
    elegir: (nombre) => `Mover al álbum ${nombre}`,
    movida: 'Foto movida.',
    errorMover: 'No pudimos mover la foto. Probá de nuevo.',
    errorLleno: 'Ese álbum ya tiene 30 fotos.',
    sinOtros: 'No tenés otros álbumes. Creá uno primero.',
  },
  eliminarAlbum: {
    titulo: '¿Eliminar este álbum?',
    mensajeVacio: 'No se puede deshacer.',
    conFotos: (n) => `Tiene ${n === 1 ? '1 foto' : `${n} fotos`}. ¿Qué hacemos con ellas?`,
    eliminarTodo: 'Eliminar el álbum y sus fotos',
    moverFotos: 'Mover las fotos a otro álbum',
    destino: 'Mover las fotos a',
    confirmar: 'Eliminar',
    eliminado: 'Álbum eliminado.',
    errorEliminar: 'No pudimos eliminar el álbum. Probá de nuevo.',
    errorEntran: 'Las fotos no entran en ese álbum (el máximo es 30).',
  },
  avisoVoy: {
    titulo: 'Tenés un álbum de esta salida',
    mensaje: 'Si quitás tu asistencia, las demás personas dejan de ver ese álbum. Vos lo seguís viendo.',
    confirmar: 'Quitar igual',
  },
  visor: {
    titulo: 'Fotos',
    anterior: 'Foto anterior',
    siguiente: 'Foto siguiente',
    cerrar: 'Cerrar',
    contador: (n, total) => `${n} de ${total}`,
    deUsuario: (username) => `de @${username}`,
    irA: (n, total) => `Ir a la foto ${n} de ${total}`,
    agregarDescripcion: 'Agregar una descripción',
    placeholderDescripcion: 'Agregá una descripción',
    cambiarDescripcion: 'Cambiar la descripción de la foto',
    campoDescripcion: 'Descripción de la foto',
    guardarDescripcion: 'Guardar descripción',
    cancelar: 'Cancelar',
    errorDescripcion: 'No pudimos guardar la descripción. Probá de nuevo.',
  },
  borradores: {
    titulo: 'Borradores',
    entrada: (n) => `Borradores (${n})`,
    ayuda: 'Los ves solo vos. Si no los tocás, se borran solos a los 30 días.',
    abrir: (n) => `Abrir borrador ${n}`,
    menuBoton: 'Opciones del borrador',
    menu: 'Opciones del borrador',
    continuar: 'Continuar editando',
    eliminar: 'Eliminar',
    confirmarTitulo: '¿Eliminar este borrador?',
    confirmarMensaje: 'No se puede deshacer.',
    guardado: 'Guardamos el borrador.',
    eliminado: 'Borrador eliminado.',
    publicada: 'Listo, subiste tu foto.',
    errorEliminar: 'No pudimos eliminar el borrador. Probá de nuevo.',
    errorAbrir: 'No pudimos abrir el borrador. Probá de nuevo.',
  },
  menuFoto: {
    boton: 'Más opciones de la foto',
    menu: 'Opciones de la foto',
    editarFoto: 'Editar foto',
    editarDescripcion: 'Editar descripción',
    eliminar: 'Eliminar',
    confirmarTitulo: '¿Eliminar esta foto?',
    confirmarMensaje: 'No se puede deshacer.',
    eliminada: 'Foto eliminada.',
    errorEliminar: 'No pudimos eliminar la foto. Probá de nuevo.',
    actualizada: 'Listo, actualizamos tu foto.',
  },
  editor: {
    titulo: 'Editar foto',
    tituloDe: (n, total) => `Editar foto ${n} de ${total}`,
    vista: 'Vista previa de la foto',
    marco: 'Marco de recorte 4:5. Flechas para mover, más y menos para acercar.',
    herramientas: 'Herramientas de edición',
    luces: 'Luces',
    sombras: 'Sombras',
    temperatura: 'Temperatura',
    tinte: 'Tinte',
    vibrancia: 'Vibrancia',
    nitidez: 'Nitidez',
    vineta: 'Viñeta',
    grano: 'Grano',
    enderezar: 'Enderezar',
    curvas: 'Curvas',
    curvasAyuda: 'Arrastrá los puntos o usá las flechas para curvar sombras, medios y luces.',
    puntoCurva: { sombras: 'Curva: sombras', medios: 'Curva: medios', luces: 'Curva: luces' },
    secciones: { recorte: 'Recorte 4:5', luz: 'Luz', color: 'Color', detalle: 'Detalle', curvas: 'Curvas', filtros: 'Filtros' },
    restablecerSeccion: (nombre) => `Restablecer ${nombre.toLowerCase()}`,
    comparar: 'Comparar con el original',
    compararAyuda: 'Mantené presionado para ver el original',
    medida: '1080 × 1350 px',
    dobleClic: 'Doble clic para restablecer',
    editado: 'Editado',
    guardarBorrador: 'Guardar borrador',
    guardandoBorrador: 'Guardando…',
    errorBorrador: 'No pudimos guardar el borrador. Probá de nuevo.',
    texto: 'Texto',
    stickersTitulo: 'Stickers',
    decoMarco: 'Marco',
    capas: {
      agregar: 'Agregar texto',
      ayuda: 'Tocá la foto para agregar texto y arrastralo para moverlo. Las esquinas cambian el tamaño y el giro.',
      lista: 'Capas',
      reordenar: (n, texto) => `Reordenar capa ${n}: ${texto}`,
      capaN: (n, texto) => `Capa ${n}: ${texto}`,
      sinSeleccion: 'Elegí una capa de la lista o tocá la foto para agregar una.',
      contenido: 'Texto de la capa',
      fuente: 'Fuente',
      tamano: 'Tamaño',
      grosor: 'Grosor',
      grosores: { 400: 'Normal', 700: 'Negrita', 900: 'Extra negrita' },
      color: 'Color',
      colorElegir: (nombre) => `Color ${nombre}`,
      colorPersonalizado: 'Color personalizado',
      alineacion: 'Alineación',
      alineaciones: { izq: 'Izquierda', centro: 'Centro', der: 'Derecha' },
      espaciado: 'Espaciado',
      fondo: 'Fondo',
      opacidadFondo: 'Opacidad del fondo',
      sombra: 'Sombra',
      opacidad: 'Opacidad',
      rotacion: 'Rotación',
      eliminar: 'Eliminar capa',
      caja: (texto) => `Capa seleccionada: ${texto}. Flechas para mover, más y menos para el tamaño, corchetes para girar, Suprimir para quitarla.`,
      asaEscala: 'Cambiar tamaño y giro',
    },
    stickersPanel: {
      ayuda: 'Elegí un sticker para sumarlo y movelo sobre la foto.',
      paquetes: 'Paquetes de stickers',
      agregar: (nombre) => `Agregar ${nombre}`,
      recientes: 'Recientes',
      agregarReciente: (nombre) => `Agregar ${nombre} (reciente)`,
    },
    marcos: { titulo: 'Marco', ninguno: 'Sin marco', fino: 'Fino', grueso: 'Grueso', polaroid: 'Polaroid' },
    mover: 'Mover',
    girar: 'Girar',
    deshacer: 'Deshacer',
    rehacer: 'Rehacer',
    lote: 'Fotos para subir',
    agregarFoto: 'Agregar foto',
    fotoLote: (n, nombre, estado) => `Foto ${n}: ${nombre}${estado ? ` (${estado})` : ''}`,
    estadoLote: { actual: 'editando', lista: 'lista', pendiente: 'pendiente' },
    resultado: 'Así queda',
    recorteTitulo: 'Recorte 4:5',
    recorteInfo: 'Todas las fotos se guardan en formato 4:5, de 1080×1350 px.',
    recortar: 'Recortar',
    ajustes: 'Ajustes',
    filtros: 'Filtros',
    ayudaRecorte: 'Arrastrá el marco para elegir el área. Todas las fotos se guardan en formato 4:5.',
    zoom: 'Zoom',
    girarIzquierda: 'Girar a la izquierda',
    girarDerecha: 'Girar a la derecha',
    espejar: 'Espejar',
    brillo: 'Exposición',
    contraste: 'Contraste',
    saturacion: 'Saturación',
    filtro: { original: 'Original', noche: 'Noche', calido: 'Cálido', frio: 'Frío', bn: 'B&N', neon: 'Neón', mate: 'Mate', vivido: 'Vívido', cine: 'Cine', vintage: 'Vintage', dramatico: 'Dramático' },
    descripcion: 'Descripción (opcional)',
    placeholderDescripcion: 'Agregá una descripción',
    restablecer: 'Restablecer',
    saltar: 'Saltar edición',
    subir: 'Subir',
    siguiente: 'Siguiente',
    guardar: 'Guardar cambios',
    procesando: 'Procesando…',
    abriendo: 'Abriendo la foto…',
    errorAbrir: 'No pudimos abrir esta foto. Probá con otra.',
    errorExportar: 'No pudimos preparar la foto. Probá de nuevo.',
    errorGuardar: 'No pudimos guardar los cambios. Probá de nuevo.',
    cerrar: 'Cancelar',
  },
  subir: {
    titulo: 'Agregar fotos',
    campo: 'Elegí tus fotos',
    ayudaCampo: 'JPG, PNG o WebP. Hasta 5 MB cada una.',
    audiencia: (quien) => `Las ven: ${quien}.`,
    cambiarAudiencia: 'Cambiar en Privacidad',
    audiencias: { TODOS: 'todos', AMIGOS: 'tus amigos', SELECCION: 'las personas que elegiste', NADIE: 'solo vos' },
    leyenda: 'Descripción (opcional)',
    lugares: (n) => (n === 1 ? 'Podés agregar 1 foto más.' : `Podés agregar ${n} fotos más.`),
    recortadas: (n) => `Solo entran ${n}: dejamos las primeras.`,
    subir: 'Subir',
    subiendo: 'Subiendo…',
    cancelar: 'Cancelar',
    elegirAlbum: '¿De qué salida son?',
    ayudaElegirAlbum: 'Cada foto va a un álbum.',
    salidasSugeridas: 'Tus salidas',
    tusAlbumes: 'Tus álbumes',
    nuevoAlbum: 'Nuevo álbum',
    albumLleno: 'Lleno',
    conAlbum: 'Ya tiene álbum',
    seguir: 'Siguiente',
    albumElegido: (nombre) => `Álbum: ${nombre}`,
    cambiarAlbum: 'Cambiar de álbum',
    soloVosVerias: 'Tu asistencia a esa salida está oculta: solo vos vas a ver este álbum.',
    listo: 'Listo, subiste tus fotos.',
    listaParcial: (n, total) => `Se subieron ${n} de ${total} fotos.`,
    progreso: (nombre) => `Subiendo ${nombre}`,
    reintentar: 'Reintentar las que fallaron',
  },
  errores: {
    tope: 'Llegaste al máximo de 200 fotos. Eliminá alguna para subir otra.',
    topeAlbum: 'El álbum ya tiene 30 fotos. Elegí otro álbum o mové alguna.',
    tamanio: 'La foto pesa demasiado. El máximo es 5 MB.',
    demasiadas: 'Subiste muchas fotos seguidas. Probá de nuevo en un rato.',
    generico: 'No pudimos subir esta foto. Probá de nuevo.',
  },
  organizarHoja: {
    titulo: 'Organizar Fototeca',
    ayuda: 'Arrastrá el asa para cambiar el orden de los álbumes y de sus fotos.',
    albumes: 'Álbumes',
    reordenarAlbum: (nombre) => `Reordenar el álbum ${nombre}`,
    fotosDe: (nombre) => `Fotos de ${nombre}`,
    verFotos: (nombre, n) => `Organizar las ${n} fotos de ${nombre}`,
    cerrarFotos: (nombre) => `Cerrar las fotos de ${nombre}`,
    reordenar: (n) => `Reordenar foto ${n}`,
    posicion: (n, total) => `Foto ${n} de ${total}`,
    leyenda: (n) => `Leyenda de la foto ${n}`,
    eliminar: (n) => `Eliminar foto ${n}`,
    mover: (n) => `Mover la foto ${n} a otro álbum`,
    portada: (n) => `Usar la foto ${n} como portada`,
    esPortada: 'Portada',
    confirmarTitulo: '¿Eliminar esta foto?',
    confirmarMensaje: 'No se puede deshacer.',
    confirmarAccion: 'Eliminar',
    guardar: 'Guardar orden',
    guardando: 'Guardando…',
    guardado: 'Listo, tu Fototeca quedó ordenada.',
    eliminada: 'Foto eliminada.',
    portadaCambiada: 'Cambiamos la portada.',
    errorGuardar: 'No pudimos guardar los cambios. Probá de nuevo.',
    errorEliminar: 'No pudimos eliminar la foto. Probá de nuevo.',
    errorLeyenda: 'No pudimos guardar la leyenda. Probá de nuevo.',
    errorPortada: 'No pudimos cambiar la portada. Probá de nuevo.',
    sinAlbumes: 'Todavía no tenés álbumes para organizar.',
  }
}

/** Mensaje de una subida fallida: 409 tope, 413 tamaño, 429 límite por hora, 400 el motivo del servidor, red caída. */
export function textoErrorSubida(error) {
  if (error instanceof TypeError) return TEXTOS.sinConexion.texto
  switch (error?.status) {
    case 409:
      return /álbum/i.test(error.message ?? '') ? fototecaTextos.errores.topeAlbum : fototecaTextos.errores.tope
    case 413:
      return fototecaTextos.errores.tamanio
    case 429:
      return fototecaTextos.errores.demasiadas
    case 400:
      return error.message || fototecaTextos.errores.generico
    default:
      return textoDeError(error, fototecaTextos.errores.generico)
  }
}

/** Seguir un lugar como un perfil (copy simple). */
export const seguirLugarTextos = {
  seguir: 'Seguir',
  siguiendo: 'Siguiendo',
  seguidores: (n) => (n === 1 ? '1 seguidor' : `${n.toLocaleString('es-AR')} seguidores`),
  errorSeguir: 'No pudimos seguir el lugar. Probá de nuevo.',
  errorDejar: 'No pudimos dejar de seguir el lugar. Probá de nuevo.',
}

/**
 * Chat: eliminar mensajes (copy simple, sin humor). `{nombre}` se reemplaza por el nombre del otro participante.
 * Va aparte de `TEXTOS` porque no son estados con `texto`/`accion`.
 */
export const chatBorrado = {
  masOpciones: 'Más opciones',
  menu: 'Opciones del mensaje',
  paraTodos: 'Eliminar para todos',
  paraMi: 'Eliminar para mí',
  lapidaOtro: 'Se eliminó este mensaje',
  lapidaPropia: 'Eliminaste este mensaje',
  confirmarTodosTitulo: '¿Eliminar para todos?',
  confirmarTodosMensaje: 'Se va a borrar para vos y para {nombre}.',
  confirmarMiTitulo: '¿Eliminar para vos?',
  confirmarMiMensaje: '{nombre} lo va a seguir viendo.',
  errorEliminar: 'No pudimos eliminar el mensaje. Probá de nuevo.',
}

/** Compartir un evento (hoja "Compartir este evento"): copy simple, sin humor. */
export const compartirEvento = {
  titulo: 'Compartir este evento',
  copiar: 'Copiar enlace',
  copiado: 'Enlace copiado',
  pegalo: 'Pegalo donde quieras',
  copiarDesdeAca: 'Copiá el enlace desde acá.',
  campoEnlace: 'Enlace del evento',
  otrasApps: 'Otras apps',
  otrasAppsDetalle: 'WhatsApp, Instagram…',
  buscar: 'Buscar amigos',
  enviarPorMensaje: 'Enviar por mensaje',
  sinAmigos: 'Todavía no tenés amigos para enviarle esto.',
  sinResultados: 'No encontramos amigos con ese nombre.',
  errorCargar: 'No pudimos cargar tus amigos. Probá de nuevo.',
  tope: (n) => `Podés enviarlo a ${n} personas por vez.`,
  mensaje: 'Mensaje (opcional)',
  enviar: 'Enviar',
  enviarA: (n) => `Enviar a ${n} ${n === 1 ? 'amigo' : 'amigos'}`,
  enviando: 'Enviando…',
  enviadoA: (nombre) => `Enviado a ${nombre}`,
  enviadoAVarios: (n) => `Enviado a ${n} amigos`,
  enviadoAChats: (n) => `Enviado a ${n} chats`,
  enviarATodos: (n) => `Enviar a ${n}`,
  personasDelGrupo: (n) => (n === 1 ? '1 persona' : `${n} personas`),
  noSePudo: (n) => `No se pudo enviar a ${n}.`,
  ningunoEnviado: 'No pudimos enviarlo. Solo podés escribirle a tus amigos.',
  errorEnviar: 'No pudimos enviarlo. Probá de nuevo.',
  errorOtrasApps: 'No pudimos abrir las otras apps. Probá copiando el enlace.',
}

/**
 * Hoja de compartir según el contenido (evento | lugar | perfil): título, nombre accesible del enlace, texto del
 * "Otras apps" nativo y aviso cuando el servidor dice que ya no está disponible (404). Copy simple, sin humor.
 */
export const compartirContenido = {
  evento: {
    titulo: 'Compartir este evento',
    campoEnlace: 'Enlace del evento',
    textoNativo: (nombre) => `${nombre}: mirá este evento en Rumble`,
    noDisponible: 'Este evento ya no está disponible.',
  },
  lugar: {
    titulo: 'Compartir este lugar',
    campoEnlace: 'Enlace del lugar',
    textoNativo: (nombre) => `${nombre}: mirá este lugar en Rumble`,
    noDisponible: 'Este lugar ya no está disponible.',
  },
  perfil: {
    titulo: 'Compartir este perfil',
    campoEnlace: 'Enlace del perfil',
    textoNativo: (nombre) => `${nombre}: mirá este perfil en Rumble`,
    noDisponible: 'Este perfil no está disponible.',
  },
}

/** Chat: evento compartido en el hilo y en la lista (copy simple, sin humor). */
export const chatEvento = {
  ver: 'Ver evento',
  pasado: 'Ya pasó',
  noDisponible: 'Este evento ya no está disponible.',
  teCompartio: 'Te compartió un evento',
  compartiste: 'Compartiste un evento',
}

/** Lista de conversaciones: indicador de que alguien está escribiendo en una 1:1 (los grupos usan `chatGrupos.escribiendo`). */
export const chatLista = {
  escribiendo: 'escribiendo…',
}

/** Chat: lugar compartido en el hilo y en la lista (copy simple, sin humor). */
export const chatLugar = {
  ver: 'Ver lugar',
  noDisponible: 'Este lugar ya no está disponible.',
  teCompartio: 'Te compartió un lugar',
  compartiste: 'Compartiste un lugar',
}

/** Chat: perfil compartido en el hilo y en la lista (copy simple, sin humor). */
export const chatPerfil = {
  ver: 'Ver perfil',
  noDisponible: 'Este perfil no está disponible.',
  teCompartio: 'Te compartió un perfil',
  compartiste: 'Compartiste un perfil',
  privada: 'Cuenta privada',
}

/** Chat: un mensaje de un tipo que esta versión no sabe mostrar (reemplazo neutro). */
export const chatContenido = {
  noSoportado: 'Este mensaje no se puede mostrar en esta versión.',
}

/**
 * Chat: grupos (copy simple, sin humor, voseo). Los mensajes de sistema los arma `utils/grupos.js` con estas frases;
 * `{actor}`, `{lista}`, `{nombre}` y similares se reemplazan al usarlas.
 */
export const chatGrupos = {
  nuevoGrupo: 'Nuevo grupo',
  pasos: ['Elegí personas', 'Nombre y foto'],
  buscarAmigos: 'Buscar amigos',
  elegidos: (n) => (n === 1 ? '1 persona elegida' : `${n} personas elegidas`),
  quitarElegido: (nombre) => `Quitar a ${nombre}`,
  topeElegidos: 'Un grupo admite hasta 32 personas, vos incluido.',
  sinAmigos: 'Todavía no tenés amigos para armar un grupo. Seguí a alguien y que te siga de vuelta.',
  sinResultados: 'No encontramos amigos con ese nombre.',
  errorCargar: 'No pudimos cargar tus amigos. Probá de nuevo.',
  siguiente: 'Siguiente',
  atras: 'Atrás',
  nombre: 'Nombre del grupo',
  foto: 'Foto del grupo (opcional)',
  agregarFoto: 'Elegir una foto',
  crear: 'Crear grupo',
  creando: 'Creando…',
  creado: 'Grupo creado.',
  noAgregados: (n) => `No se pudo agregar a ${n}.`,
  errorCrear: 'No pudimos crear el grupo. Probá de nuevo.',
  errorFoto: 'No pudimos subir la foto; podés agregarla después.',
  personas: (n) => (n === 1 ? '1 persona' : `${n} personas`),
  integrantes: 'Integrantes',
  verIntegrantes: 'Ver integrantes del grupo',
  vos: 'Vos',
  admin: 'Admin',
  agregarPersonas: 'Agregar personas',
  editarGrupo: 'Editar grupo',
  hacerAdmin: 'Hacer admin',
  quitarAdmin: 'Quitar admin',
  quitarDelGrupo: 'Quitar del grupo',
  salir: 'Salir del grupo',
  confirmarQuitarTitulo: '¿Quitar del grupo?',
  confirmarQuitarMensaje: '{nombre} ya no va a ver los mensajes del grupo.',
  confirmarSalirTitulo: '¿Salir del grupo?',
  confirmarSalirMensaje: 'Ya no vas a poder ver los mensajes ni escribir en el grupo.',
  errorAccion: 'No pudimos completar la acción. Probá de nuevo.',
  guardar: 'Guardar',
  agregar: 'Agregar',
  sinCandidatos: 'No quedan amigos para agregar.',
  agregados: 'Personas agregadas.',
  guardado: 'Cambios guardados.',
  quitarFoto: 'Quitar foto',
  fotoDelGrupo: 'Foto del grupo',
  visto: (n) => `Visto por ${n}`,
  alguien: 'Alguien',
  noDisponible: 'Este grupo ya no está disponible.',
  vacio: 'Todavía no hay mensajes. Saludá al grupo.',
  confirmarTodosMensaje: 'Se va a borrar para todas las personas del grupo.',
  confirmarMiMensaje: 'El resto del grupo lo va a seguir viendo.',
  sistema: {
    creoVos: 'Creaste el grupo',
    creo: '{actor} creó el grupo',
    agregoVos: 'Agregaste a {lista}',
    agregoTe: '{actor} te agregó',
    agrego: '{actor} agregó a {lista}',
    quitoVos: 'Quitaste a {lista}',
    quitoTe: '{actor} te quitó',
    quito: '{actor} quitó a {lista}',
    salioVos: 'Saliste del grupo',
    salio: '{actor} salió del grupo',
    nombreVos: 'Cambiaste el nombre del grupo a «{nombre}»',
    nombre: '{actor} cambió el nombre del grupo a «{nombre}»',
    fotoVos: 'Cambiaste la foto del grupo',
    foto: '{actor} cambió la foto del grupo',
    adminVos: 'Ahora sos administrador',
    admin: '{lista} ahora es administrador',
    yMas: (n) => ` y ${n} más`,
  },
  escribiendo: {
    uno: '{a} está escribiendo…',
    dos: '{a} y {b} están escribiendo…',
    varias: 'Varias personas están escribiendo…',
  },
  previa: {
    vos: 'Vos: ',
    compartioVos: 'Compartiste un evento',
    compartio: '{autor} compartió un evento',
    compartioVosLugar: 'Compartiste un lugar',
    compartioLugar: '{autor} compartió un lugar',
    compartioVosPerfil: 'Compartiste un perfil',
    compartioPerfil: '{autor} compartió un perfil',
  },
}

/**
 * Texto para mostrar ante un error de una petición: sin conexión (fallo de red), servidor caído (5xx) o sesión
 * vencida (401) con el copy del producto; en otros casos, el mensaje del error o el `respaldo`.
 */
export function textoDeError(error, respaldo = '') {
  if (error instanceof TypeError) return TEXTOS.sinConexion.texto
  const status = error?.status
  if (status >= 500) return TEXTOS.errorServidor.texto
  if (status === 401) return TEXTOS.sesionVencida.texto
  return error?.message || respaldo
}

/**
 * Personalización (qué aprende Rumble de lo que mirás y buscás): menú de la tarjeta, "¿Por qué veo esto?" y la
 * pantalla de Configuración. Copy simple, voseo y accionable. Aparte de `TEXTOS` por no ser un estado `texto`/`accion`.
 */
export const personalizacionTextos = {
  masOpciones: 'Más opciones',
  menu: 'Opciones del evento',
  noMeInteresa: 'No me interesa',
  porQueVeoEsto: '¿Por qué veo esto?',
  descartado: 'Listo, no te lo vamos a mostrar.',
  deshacer: 'Deshacer',
  errorDescartar: 'No pudimos guardar tu elección. Probá de nuevo.',
  errorDeshacer: 'No pudimos deshacerlo. Probá de nuevo.',
  porQue: {
    titulo: '¿Por qué veo esto?',
    intro: 'Te lo mostramos por esto que hiciste en Rumble:',
    vacio: 'Lo ordenamos por fecha y popularidad en tu zona.',
    error: 'No pudimos cargar los motivos. Probá de nuevo.',
    ajustar: 'Ajustar personalización',
  },
  pagina: {
    titulo: 'Personalización',
    subtitulo: 'Elegí qué aprende Rumble de lo que mirás y buscás.',
    interruptor: 'Aprender de lo que mirás y buscás',
    interruptorTexto:
      'Usamos los eventos que mirás, tus búsquedas y tus filtros para ordenar mejor lo que te recomendamos. Solo lo ves vos.',
    pausada: 'Pausado: no registramos nada nuevo ni lo usamos para recomendarte. Tus "No me interesa" siguen ocultando eventos.',
    resumenTitulo: 'Lo que aprendimos',
    resumenVacio: 'Todavía no aprendimos nada. Mirá y buscá eventos y lo vas a ver acá.',
    generos: 'Géneros',
    tipos: 'Tipos de lugar',
    localidades: 'Localidades',
    lugares: 'Lugares',
    control: 'Controles',
    conteo: (senales, descartes) =>
      `Guardamos ${senales} ${senales === 1 ? 'registro' : 'registros'} de lo que mirás y buscás y ${descartes} ${
        descartes === 1 ? 'evento descartado' : 'eventos descartados'
      }.`,
    retencion: (dias) =>
      `Lo que mirás y buscás se borra solo a los ${dias} días y tus "No me interesa" a los 180 días. Nadie más lo ve, tampoco el equipo de Rumble.`,
    borrar: 'Borrar historial',
    borrarTitulo: '¿Borrar tu historial?',
    borrarMensaje: 'Vamos a olvidar lo que miraste y buscaste. Tus gustos, asistencias y me gusta no se tocan.',
    borrarConfirmar: 'Borrar',
    borrado: 'Historial borrado.',
    restablecer: 'Restablecer "No me interesa"',
    restablecerTitulo: '¿Restablecer "No me interesa"?',
    restablecerMensaje: 'Los eventos que descartaste pueden volver a aparecer.',
    restablecerConfirmar: 'Restablecer',
    restablecido: 'Listo, los eventos descartados pueden volver a aparecer.',
    rastreoBloqueado:
      'Tu navegador pide que no te sigamos (Do Not Track o Global Privacy Control), así que en este dispositivo no registramos lo que mirás ni buscás.',
    errorCargar: 'No pudimos cargar tu personalización. Probá de nuevo.',
    errorGuardar: 'No pudimos guardar el cambio. Probá de nuevo.',
    reintentar: 'Reintentar',
  },
}
