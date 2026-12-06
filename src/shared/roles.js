// roles-2 (6-dic-2026; roles-1: la vista del alumno) — las tres vistas de BandoMaps y qué pantallas le tocan a cada una. Lógica pura, sin React ni navegador
// (banco: pruebas/alumno.mjs). El rol sale de la ficha (`usuarios/{uid}.rol`: admin | docente | alumno) y lo pone Puerta.jsx en window.__ROL.
//
//   alumno          practica: ve lo que se le habilita. Hoy (lanzamiento básico) = Práctica guiada y Canciones, más Mis tareas y
//                   los dos mapas de color de consulta. Nada de menús ni ajustes técnicos.
//   profesor (docente)  la app completa + Organizador (arma clases y tareas, ve el avance de SUS alumnos) y, desde la etapa 3,
//                   habilita herramientas a sus alumnos.
//   administrador   todo lo del profesor + la gestión de cuentas, estadísticas y asignar profesor a cada alumno (etapas siguientes).
//
// Plan completo: PROPUESTA-ALUMNO-ADMIN.md. Esto ordena lo que SE VE; no es una barrera de seguridad (la protegen las reglas).

export const VISTAS = ["alumno", "profesor", "admin"];

/** Rol de la ficha → vista. Un rol desconocido es alumno (lo menos que se ve), igual que en public/cuenta/puerta.js. */
export function vistaDe(rol) {
  return rol === "admin" ? "admin" : rol === "docente" ? "profesor" : "alumno";
}

// Lanzamiento básico (Mariano, 6-dic-2026: C7, C15, C21): dos botones grandes y poco más.
export const INICIO_ALUMNO = ["guiada", "cancion"];     // las dos tarjetas grandes de la pantalla de inicio
export const CONSULTA_ALUMNO = ["tareas", "colors", "circle"]; // enlaces chicos: Mis tareas, Colores y Quintas

// Etapa 2: lo que es sólo del administrador (se abre desde la franja, no desde el menú de la práctica).
export const SOLO_ADMIN = ["admin", "avanzado"];
// Las tres «salas» de quien enseña o administra. La franja de arriba las ofrece según la vista.
//   practicar: la app de siempre (menú lateral) · alumnos: el Organizador (clases, tareas, avance) · admin: la Administración.
export const SALAS = {
  practicar: { etiqueta: "Practicar", icono: "◉" },
  alumnos: { etiqueta: "Mis alumnos", icono: "☰" },
  admin: { etiqueta: "Administración", icono: "★" },
};
export const SALAS_DE = { alumno: [], profesor: ["practicar", "alumnos"], admin: ["practicar", "alumnos", "admin"] };
// La pestaña donde cae cada sala al tocarla (practicar vuelve a donde estaba, lo decide App.jsx).
export const TAB_DE_SALA = { alumnos: "organizador", admin: "admin" };
/** En qué sala está esa pestaña. */
export function salaDe(tab) {
  if (tab === "organizador") return "alumnos";
  if (SOLO_ADMIN.includes(tab)) return "admin";
  return "practicar";
}
/** Rótulo y color de la franja de cada vista: el alumno no lleva franja. */
export const FRANJA = {
  profesor: { rotulo: "Profesor", color: "#2dd4bf", fondo: "#0c1a1a", linea: "#1f5c55" },
  admin: { rotulo: "Administrador", color: "#f2d77a", fondo: "#1b1408", linea: "#6b5a1f" },
};

/** ¿Puede esta vista abrir esta pestaña? El profesor y el administrador, todas. El alumno, sólo las de arriba, y el Entrenador
 *  únicamente cuando viene de una tarea que le dejó su profesor (`desdeTarea`): ahí se abre ese ejercicio y no el menú de modos. */
export function puedeVerTab(vista, tab, { desdeTarea = false } = {}) {
  if (SOLO_ADMIN.includes(tab)) return vista === "admin";   // ni el profesor ni el alumno
  if (vista !== "alumno") return true;
  if (tab === "inicio") return true;
  if (tab === "entrenador") return !!desdeTarea;
  return INICIO_ALUMNO.includes(tab) || CONSULTA_ALUMNO.includes(tab);
}

/** La pestaña que de verdad se muestra: la pedida si le toca, y si no, el inicio. */
export function tabSegura(vista, tab, opciones) {
  return puedeVerTab(vista, tab, opciones) ? tab : "inicio";
}
