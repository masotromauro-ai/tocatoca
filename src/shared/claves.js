// Las claves con que se guarda algo en el teléfono (localStorage). Un solo dueño: acá se declaran y de acá se importan.
// Las que todavía están escritas a mano en App.jsx pasan acá a medida que sus áreas salgan de ese archivo.
export const CLAVES = {
  visita: "bandomaps_visita",           // entrada-1: está probando sin cuenta ({nivel}); vive sólo en este aparato
  grupo: "bandomaps_grupo",             // integrantes-1: el uid de la cuenta que acá entró siendo de varias personas (se espera a saber quién toca)
  conCuenta: "bandomaps_con_cuenta",    // entrada-1: acá ya entró alguien con su cuenta → se abre directo en «Entrar»
  entra: "bandomaps_entra",             // iconos-1 (en sessionStorage): por qué ícono se abrió la app, «alumno» o «administrador» (shared/entrada.js)
  nivelIcono: "bandomaps_nivel_icono",  // iconos-1: el nivel con que el equipo mira la app desde el ícono de alumno
  idioma: "bandomaps_idioma",   // «es» | «en» (idioma-1): la misma clave que usa public/idioma/idioma.js
  estiloCifrado: "bandomaps_estilo_cifrado",
  nombresAcordes: "bandomaps_nombres_acordes",
  romanos: "bandomaps_romanos",
  org: "bandomaps_org",                 // las clases de antes de la base (23-dic-2026): sólo se leen, para ofrecer traerlas una vez
  recargada: "bandomaps_recargada",     // espera-1 (en sessionStorage): la versión por la que ya se recargó, para no hacerlo dos veces
  lado: "bandomaps_lado",
  invertir: "bandomaps_invertir",
  misAcordes: "bandomaps_mis_acordes",  // las tarjetas de acordes guardadas en el Entrenador (fase 6)
  ejecucion: "bandomaps_ejecucion",     // los ajustes de la pestaña Ejecución (forma, mano, medida calibrada)
  capas: "bandomaps_capas",             // capas-1: las capas grabadas en Ejecución (qué botón, cuándo, cuánto y la presión; nunca audio), la velocidad y el compás
  guiada: "bandomaps_guiada",           // los ajustes de la Práctica guiada (mano, fuelle, sentido, forma, serie)
  estudio: "bandomaps_estudio",         // estudio-1: los ajustes de «Escala y acordes» (tonalidad, mano, tempo…) de la pestaña Bandoneón
  cancion: "bandomaps_cancion",          // los ajustes de Canciones (canción, modo, velocidad, retraso medido, nombres, silicona)
  inclinado: "bandomaps_inclinado",      // inclinado-1: «Dos manos en tablet»: en V o encastrados, la inclinación y qué mano va más arriba ({forma, grados, alta})
  inclinadoCancion: "bandomaps_inclinado_cancion",   // inclinado-1: la canción, el modo y la velocidad de esa pantalla (los mismos campos que «cancion», aparte)
  grabaciones: "bandomaps_grabaciones",  // Grabarme-1 (en IndexedDB): lo que la persona se grabó en Canciones, dos tomas por canción; nunca sale del aparato
  sonido: "bandomaps_sonido",             // sonidos-1: con qué bandoneón suena la app en este aparato («clasico» | «grave»)
  escucha: "bandomaps_escucha",           // calib-4: cuánto se escucha del ambiente en este aparato ({umbral 0–100}); lo mira crearEscucha cada vez que abre el micrófono
  afinacion: "bandomaps_afinacion",     // afinacion-1: lo que suena de verdad cada tecla del bandoneón de esta persona (calibración por micrófono) y cómo seguir ({reg, modo})
  lenguetas: "bandomaps_lenguetas",     // afinacion-3: la hoja de «Afinar lengüetas» (lo anotado en este aparato)
  lenguetasVer: "bandomaps_lenguetas_ver", // afinacion-3: cómo se ve el afinador ({numeros, tol, mano, fuelle, leido})
  acordeon: "bandomaps_acordeon",       // acordeon-1: el modelo del acordeón, nombres, modo y qué ejercicios hizo (el avance del teléfono)
};
