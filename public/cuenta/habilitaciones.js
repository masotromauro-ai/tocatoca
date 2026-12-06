/* ═══════════════════════════════════════════════════════════
   cuenta/habilitaciones.js — qué herramientas tiene habilitadas cada alumno y cómo se aprueba.
   Sello: habilitaciones-1 (6-dic-2026) · plan: PROPUESTA-ALUMNO-ADMIN.md § 4

   Lógica PURA (sin pantalla ni Firebase): la prueba pruebas/habilitaciones.mjs con node a secas. El acceso a la base está
   en habilitaciones-datos.js. Las reglas (firestore.rules) son la garantía; esto evita ofrecer lo que la base va a rechazar.

   Lo avanzado de un alumno es la CANTIDAD de herramientas que se le habilitan (Mauro, 6-dic-2026). Cada herramienta lleva el
   id de su pestaña (así `extras` dice directamente qué pestañas se abren). Lo básico (Práctica guiada, Canciones, Mis tareas,
   Colores y Quintas) lo tiene todo alumno y no se habilita.
   Quién decide: el administrador habilita directo; el profesor del alumno (`usuarios/{uid}.docente`) PROPONE y vale cuando
   el administrador aprueba; mientras tanto el alumno sigue viendo lo vigente.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "habilitaciones-1";

/** Lo que se puede habilitar. `id` = id de la pestaña de la app. */
export const CATALOGO = [
  { id: "teoria", etiqueta: "Teoría", icono: "♩", texto: "El manual de teoría paso a paso." },
  { id: "codigo", etiqueta: "El Código", icono: "◐", texto: "El sistema de colores explicado." },
  { id: "bandoneon", etiqueta: "Bandoneón", icono: "♬", texto: "El teclado completo para tocar y escuchar." },
  { id: "entrenador", etiqueta: "Entrenador", icono: "◎", texto: "Los ejercicios de improvisación." },
  { id: "chord", etiqueta: "Acorde", icono: "♪", texto: "Analiza un acorde." },
  { id: "prog", etiqueta: "Progresión", icono: "→", texto: "Analiza una progresión." },
  { id: "biblioteca", etiqueta: "Biblioteca", icono: "▤", texto: "Progresiones de tango y jazz." },
  { id: "modos", etiqueta: "Modos", icono: "≋", texto: "Los modos de cada escala." },
];
export const IDS = CATALOGO.map((x) => x.id);
export const etiquetaDe = (id) => (CATALOGO.find((x) => x.id === id) || {}).etiqueta || id;

/** Atajos para marcar varios de una vez. Lo guardado es la lista de herramientas; el perfil es sólo su nombre. */
export const PERFILES = {
  basico: { etiqueta: "Básico", extras: [] },
  teoria: { etiqueta: "Con teoría", extras: ["teoria", "codigo"] },
  completo: { etiqueta: "Completo", extras: IDS },
};

/** La lista limpia: sólo ids conocidos, sin repetir, en el orden del catálogo. */
export const limpiar = (lista) => IDS.filter((id) => Array.isArray(lista) && lista.includes(id));

/** Nombre del perfil que coincide exacto con esa lista, o «personalizado». */
export function perfilDe(extras) {
  const l = limpiar(extras).join();
  const k = Object.keys(PERFILES).find((p) => PERFILES[p].extras.join() === l);
  return k || "personalizado";
}

/** Lo VIGENTE de un documento `habilitaciones/{uid}` (null = no hay: el alumno básico). */
export function vigente(doc) {
  const extras = limpiar(doc && doc.extras);
  return { extras, perfil: perfilDe(extras), aprobadoPor: (doc && doc.aprobadoPor) || "", aprobadoEn: (doc && doc.aprobadoEn) || 0 };
}

/** El pedido que espera al administrador (null si no hay o ya se resolvió). */
export const pendiente = (doc) => (doc && doc.pedido && doc.pedido.estado === "pendiente" ? doc.pedido : null);
/** El pedido que el administrador rechazó (lo ve el profesor, con su nota). */
export const rechazado = (doc) => (doc && doc.pedido && doc.pedido.estado === "rechazado" ? doc.pedido : null);

/** Qué cambia de `antes` a `despues`. */
export function diferencia(antes, despues) {
  const a = limpiar(antes), d = limpiar(despues);
  return { suma: d.filter((x) => !a.includes(x)), quita: a.filter((x) => !d.includes(x)) };
}
export const sinCambios = (dif) => !dif.suma.length && !dif.quita.length;
/** «Suma Teoría, El Código · Quita Entrenador» (o «Sin cambios»). */
export function resumen(dif) {
  const p = [];
  if (dif.suma.length) p.push("Suma " + dif.suma.map(etiquetaDe).join(", "));
  if (dif.quita.length) p.push("Quita " + dif.quita.map(etiquetaDe).join(", "));
  return p.join(" · ") || "Sin cambios";
}

/** Cómo actúa `yo` sobre `alumno`: «directo» (administrador), «propone» (su profesor) o null (nada). */
export function comoActua(yo, alumno) {
  if (!yo || yo.activo !== true || !alumno || alumno.rol !== "alumno") return null;
  if (yo.rol === "admin") return "directo";
  if (yo.rol === "docente" && alumno.docente === yo.id) return "propone";
  return null;
}

// ── Los documentos que se escriben (las reglas aceptan exactamente estas formas) ──
/** Lo vigente: lo escribe sólo el administrador. */
export const docVigente = (extras, yo, ahora) => {
  const e = limpiar(extras);
  return { perfil: perfilDe(e), extras: e, aprobadoPor: yo.id, aprobadoEn: ahora };
};
/** El pedido de un profesor. */
export const docPedido = (extras, yo, ahora) => {
  const e = limpiar(extras);
  return { perfil: perfilDe(e), extras: e, por: yo.id, en: ahora, estado: "pendiente" };
};
/** El mismo pedido, rechazado con una nota corta. */
export const docRechazo = (pedido, nota, yo, ahora) => ({ ...pedido, estado: "rechazado", nota: String(nota || "").trim().slice(0, 200), resueltoPor: yo.id, resueltoEn: ahora });
/** Una línea del registro (`habilitaciones/{uid}/registro/{id}`): quién, cuándo y qué cambió. Sin registro no hay cambio. */
export function lineaRegistro(tipo, { yo, extras, antes, nota, ahora }) {
  const l = { tipo, por: yo.id, en: ahora, perfil: perfilDe(extras), extras: limpiar(extras), de: limpiar(antes) };
  if (nota) l.nota = String(nota).trim().slice(0, 200);
  return l;
}
export const TIPOS_REGISTRO = { habilito: "Habilitó", propuso: "Propuso", aprobo: "Aprobó", rechazo: "Rechazó", retiro: "Retiró su pedido" };

/** Los alumnos de un profesor (los suyos), y los que no tienen profesor. */
export const alumnosDe = (personas, docenteId) => personas.filter((p) => p.rol === "alumno" && p.activo === true && p.docente === docenteId);
export const sinProfesor = (personas) => personas.filter((p) => p.rol === "alumno" && p.activo === true && !p.docente);

/** Los profesores que pueden recibir alumnos: docentes y administradores activos (un administrador puede ser también profesor). */
export const posiblesProfesores = (personas) => personas.filter((p) => (p.rol === "docente" || p.rol === "admin") && p.activo === true);
