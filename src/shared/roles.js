// roles-1 (6-dic-2026) — las tres vistas de BandoMaps y qué pantallas le tocan a cada una. Lógica pura, sin React ni navegador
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

/** ¿Puede esta vista abrir esta pestaña? El profesor y el administrador, todas. El alumno, sólo las de arriba, y el Entrenador
 *  únicamente cuando viene de una tarea que le dejó su profesor (`desdeTarea`): ahí se abre ese ejercicio y no el menú de modos. */
export function puedeVerTab(vista, tab, { desdeTarea = false } = {}) {
  if (vista !== "alumno") return true;
  if (tab === "inicio") return true;
  if (tab === "entrenador") return !!desdeTarea;
  return INICIO_ALUMNO.includes(tab) || CONSULTA_ALUMNO.includes(tab);
}

/** La pestaña que de verdad se muestra: la pedida si le toca, y si no, el inicio. */
export function tabSegura(vista, tab, opciones) {
  return puedeVerTab(vista, tab, opciones) ? tab : "inicio";
}
