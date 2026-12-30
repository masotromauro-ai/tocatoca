// roles-10 (22-dic-2026, interfaz-1): el inicio es UNO para todos (Practicar · Canciones · Explorar), las salas del equipo son Alumnos/Personas, Mensajes, Practicar y Administración, y se entra por los alumnos · roles-9 (11-dic-2026: sin 🎓 Mi clase —la escuela se sacó de BandoMaps—) · roles-8 (10-dic-2026: el LÍMITE del profesor, niveles-1: el administrador le da más o menos herramientas; sin límite, todas) · roles-7 (8-dic-2026: 🎓 Mi clase —`escuela`— se habilita como una herramienta más) · roles-6 (7-dic-2026: el Acordeón se habilita como una herramienta más) · roles-5 (7-dic-2026: el Entrenador modo por modo, etapa 7; roles-4: Estadísticas, etapa 4; roles-3, 6-dic: las herramientas habilitadas, etapa 3; roles-2: las salas; roles-1: la vista del alumno) — las tres vistas de BandoMaps y qué pantallas le tocan a cada una. Lógica pura, sin React ni navegador
// (banco: pruebas/alumno.mjs). El rol sale de la ficha (`usuarios/{uid}.rol`: admin | docente | alumno) y lo pone Puerta.jsx en window.__ROL.
//
//   alumno          practica: ve lo que se le habilita. Hoy (lanzamiento básico) = Práctica guiada y Canciones, más Mis tareas y
//                   los dos mapas de color de consulta. Nada de menús ni ajustes técnicos.
//   profesor (docente)  la app completa + «Clases y tareas» (arma clases y tareas, ve el avance de SUS alumnos) y, desde la etapa 3,
//                   habilita herramientas a sus alumnos.
//   administrador   todo lo del profesor + la gestión de cuentas, estadísticas y asignar profesor a cada alumno (etapas siguientes).
//
// Plan completo: PROPUESTA-ALUMNO-ADMIN.md. Esto ordena lo que SE VE; no es una barrera de seguridad (la protegen las reglas).

export const VISTAS = ["alumno", "profesor", "admin"];
/** logo-2: el ícono del encabezado, con el pin del color de quien entra (herramientas/logo/). */
export const ICONO = { alumno: "/fuelle-96.png", profesor: "/fuelle-profesor-96.png", admin: "/fuelle-admin-96.png" };

/** Rol de la ficha → vista. Un rol desconocido es alumno (lo menos que se ve), igual que en public/cuenta/puerta.js. */
export function vistaDe(rol) {
  return rol === "admin" ? "admin" : rol === "docente" ? "profesor" : "alumno";
}

// Lanzamiento básico (Mariano, 6-dic-2026: C7, C15, C21): dos botones grandes y poco más.
export const INICIO_ALUMNO = ["guiada", "cancion"];     // lo grande del inicio (interfaz-1: con un toque se está practicando)
export const ACCESOS_ALUMNO = ["mensajes", "tareas", "calibrar"];   // los accesos chicos del inicio (calib-6: la calibración sigue a mano desde el inicio)
export const ACCESOS_EQUIPO = ["inclinado", "calibrar", "afinador"];   // los del profesor y el administrador (Mauro, 22-dic: «fueron muy ocultos y no los encontró»)
export const CONSULTA_ALUMNO = [...ACCESOS_ALUMNO, "colors", "circle"];   // lo que un alumno abre siempre; Colores y Quintas viven en «Explorar»

/** entrada-1 (26-dic-2026): lo de una cuenta no se le ofrece a quien todavía no la tiene. `recorre`: "visita" (sin cuenta) | "pendiente" (pidió ser alumno) | "" (alumno).
 *  `charla`: la conversación con los administradores ya se puede usar (quien pidió). */
export const accesosDe = (recorre, charla) => ACCESOS_ALUMNO.filter((id) => !recorre || id === "calibrar" || (id === "mensajes" && recorre === "pendiente" && charla));

// Etapa 3: las pestañas que se pueden HABILITAR a un alumno (el mismo catálogo que public/cuenta/habilitaciones.js y las reglas; el banco los compara).
// Aunque un documento dijera otra cosa, un alumno nunca abre algo que no esté acá.
export const HABILITABLES = ["teoria", "codigo", "bandoneon", "entrenador", "chord", "prog", "biblioteca", "modos", "acordeon"];   // roles-6: el acordeón a piano (experimental); roles-7 (8-dic-2026): 🎓 Mi clase, mandar la clase a la escuela de los chicos
// Etapa 7: los seis modos del Entrenador que se pueden habilitar de a uno (ids `entrenador:<modo>` en `extras`; el banco los compara con habilitaciones.js).
/** pestanas-1 (11-dic-2026, Mauro: «los ejercicios que ha estado desarrollando Mariano y que aparecen para los administradores siguen en etapas de
 *  desarrollo»): todo lo que se habilita, más Ejecución, está EN DESARROLLO. El profesor y el administrador lo ven marcado (●) en el menú; el
 *  alumno no lo ve salvo que se lo den. */
/** inclinado-1 (29-dic-2026): propuestas que se prueban antes de decidir si entran al sitio. Las ve SÓLO el administrador; viven en «Practicar», no en Administración. */
export const SOLO_PRUEBA = ["inclinado"];
export const EN_DESARROLLO = [...HABILITABLES, "ejecucion", "afinador", ...SOLO_PRUEBA];   // afinacion-2: «Afinar lengüetas» (sólo profesor y administrador: no está entre las habilitables)
export const MODOS_ENTRENADOR = ["forma", "lineas", "notas", "colores", "escalas", "acordes"];
/** El grupo (uno de los seis) al que pertenece un modo de adentro del Entrenador: camino→escalas, arpegio/voz/construir/armonizar→acordes. */
export function grupoDeModo(modo) {
  if (modo === "camino") return "escalas";
  if (["arpegio", "voz", "construir", "armonizar"].includes(modo)) return "acordes";
  return MODOS_ENTRENADOR.includes(modo) ? modo : "forma";
}
/** Qué modos del Entrenador abre esta vista: null = todos; si no, la lista de grupos. El alumno ve los que se le habilitaron
 *  (todos con «entrenador») y, si viene de una tarea, además el de esa tarea (`tipoTarea`: «escala» o «acorde»). */
export function modosDelEntrenador(vista, extras = [], tipoTarea = "", limite = null) {
  if (vista === "profesor" && Array.isArray(limite)) return modosDelEntrenador("alumno", limite);   // roles-8: el profesor con límite, como un alumno con esas herramientas
  if (vista !== "alumno") return null;
  if (extras.includes("entrenador")) return null;
  const m = MODOS_ENTRENADOR.filter((x) => extras.includes("entrenador:" + x));
  const t = tipoTarea === "escala" ? "escalas" : tipoTarea === "acorde" ? "acordes" : "";
  return t && !m.includes(t) ? [...m, t] : m;
}

// Etapa 2: lo que es sólo del administrador (se abre desde la franja, no desde el menú de la práctica).
export const SOLO_ADMIN = ["admin", "avanzado", "habilitaciones", "profesores", "estadisticas", "contenido", "niveles", "desarrollo", "manual"];   // niveles-1: los paquetes de cada nivel   // etapa 3: la aprobación de habilitaciones y la asignación de profesores
// Las tres «salas» de quien enseña o administra. La franja de arriba las ofrece según la vista.
//   practicar: la app de siempre (menú lateral) · alumnos: sus alumnos, con sus clases, tareas y avance · admin: la Administración.
export const SALAS = {
  alumnos: { etiqueta: "Mis alumnos", icono: "☰", etiquetaAdmin: "Personas" },   // el administrador ve ahí a los alumnos y a los profesores
  mensajes: { etiqueta: "Mensajes", icono: "✉" },
  practicar: { etiqueta: "Practicar", icono: "◉" },
  admin: { etiqueta: "Administración", icono: "★" },
};
export const SALAS_DE = { alumno: [], profesor: ["alumnos", "mensajes", "practicar"], admin: ["alumnos", "mensajes", "practicar", "admin"] };
// La pestaña donde cae cada sala al tocarla (practicar vuelve a donde estaba, lo decide App.jsx).
export const TAB_DE_SALA = { alumnos: "alumnos", mensajes: "mensajes", admin: "admin" };
/** Por dónde entra cada vista: el alumno a practicar; el profesor, a sus alumnos; el administrador, al menú con El Código (30-dic-2026, Mariano: «el menú con el código como estaba al principio»). */
export const ENTRADA = { alumno: "inicio", profesor: "alumnos", admin: "codigo" };
/** En qué sala está esa pestaña. */
export function salaDe(tab) {
  if (tab === "mensajes") return "mensajes";
  if (tab === "clases" || tab === "alumnos") return "alumnos";   // «Mis alumnos» (etapa 3) trae adentro «Clases y tareas»
  if (SOLO_ADMIN.includes(tab)) return "admin";
  return "practicar";
}
/** Rótulo y color de la franja de cada vista: el alumno no lleva franja. */
export const FRANJA = {
  profesor: { rotulo: "Profesor", color: "#2dd4bf", fondo: "#0c1a1a", linea: "#1f5c55" },
  admin: { rotulo: "Administrador", color: "#f2d77a", fondo: "#1b1408", linea: "#6b5a1f" },
};

/** ¿Puede esta vista abrir esta pestaña? El profesor y el administrador, todas. El alumno, sólo las de arriba, y el Entrenador
 *  únicamente cuando viene de una tarea que le dejó su profesor (`desdeTarea`): ahí se abre ese ejercicio y no el menú de modos.
 *  Además, desde la etapa 3, las pestañas que figuran en `extras` (las herramientas habilitadas al alumno; para el Entrenador alcanza con estar habilitado). */
export function puedeVerTab(vista, tab, { desdeTarea = false, extras = [], limite = null, ocultas = [] } = {}) {
  if (SOLO_ADMIN.includes(tab) || SOLO_PRUEBA.includes(tab)) return vista === "admin";   // ni el profesor ni el alumno
  if (vista === "profesor" && Array.isArray(limite)) {   // roles-8: lo habilitable, sólo lo de su límite; lo demás (salas, práctica básica, Ejecución…) igual que siempre
    if (tab === "entrenador") return !!desdeTarea || limite.includes("entrenador") || limite.some((x) => x.startsWith("entrenador:"));
    return !HABILITABLES.includes(tab) || limite.includes(tab);
  }
  if (vista !== "alumno") return true;
  if (tab === "inicio" || tab === "explorar") return true;
  if (ocultas.includes(tab)) return false;   // niveles-6: Canciones, Colores o Quintas, si se las destildaron
  if (tab === "entrenador") return !!desdeTarea || extras.includes("entrenador") || extras.some((x) => x.startsWith("entrenador:"));   // etapa 7: alcanza con un modo habilitado
  if (INICIO_ALUMNO.includes(tab) || CONSULTA_ALUMNO.includes(tab)) return true;
  return HABILITABLES.includes(tab) && extras.includes(tab);   // etapa 3: lo que el administrador le habilitó (ids de pestaña; sin pedido aprobado, nada)
}

/** La pestaña que de verdad se muestra: la pedida si le toca, y si no, el inicio (el mismo para las tres vistas). */
export function tabSegura(vista, tab, opciones) {
  return puedeVerTab(vista, tab, opciones) ? tab : "inicio";
}
