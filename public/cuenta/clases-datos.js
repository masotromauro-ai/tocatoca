/* ═══════════════════════════════════════════════════════════
   cuenta/clases-datos.js — las clases con sus tareas, en la base (23-dic-2026). Sello: VERSION.

   Mauro, 23-dic-2026: «ya no se precisa el JSON porque todo se trabaja desde la base de datos». Reemplaza a `clases.json`, que se bajaba y se subía a mano.
   No importa el SDK: recibe `fb` (cuenta/firebase.js: { F, db }) y `yo` ({ id, rol, activo }). La prueba es pruebas/clases.mjs, con una base de mentira.
     clases/{id}      { docente, nombre, ejercicios, alumnos: [uid], creada, editada }   la escribe el docente que la creó (o un administrador); la lee cada alumno que está en `alumnos`
     progreso/{uid}   .hechas = { <id del ejercicio>: true | false }                     lo que el alumno marcó como hecho; lo leen él, su profesor y los administradores
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "clases-datos-1";

const POR_TIPO = { escala: ["root", "escala", "mano", "dir", "fuelle", "inicio", "dedos", "ruta"], acorde: ["ac", "fuelle"], cancion: ["cancion", "cancionTitulo", "modo", "fuelleCancion"], texto: ["texto"] };
/** Un ejercicio con sólo lo suyo (el formulario trae los campos de todos los tipos) y sin huecos, que la base no acepta. */
export function limpiarEjercicio(e) {
  const o = { id: String(e.id), tipo: POR_TIPO[e.tipo] ? e.tipo : "texto" };
  [...POR_TIPO[o.tipo], "indic"].forEach((k) => { if (e[k] !== undefined && e[k] !== "") o[k] = e[k]; });
  return JSON.parse(JSON.stringify(o));
}
/** Lo que se guarda de una clase. */
export function cuerpoClase(c, ahora) {
  return { docente: c.docente, nombre: String(c.nombre || "").trim().slice(0, 120) || "Clase", ejercicios: (c.ejercicios || []).slice(0, 60).map(limpiarEjercicio),
    alumnos: [...new Set((c.alumnos || []).filter((u) => typeof u === "string" && u))], creada: c.creada || ahora, editada: ahora };
}
/** Cuántos ejercicios de esta clase ya hizo alguien (`hechas` es el mapa de su progreso). */
export const cuantasHechas = (c, hechas) => (c.ejercicios || []).filter((e) => hechas && hechas[e.id] === true).length;

/** Las clases que quedaron guardadas en este aparato, de cuando viajaban en un archivo: listas para pasar a la base. Los alumnos se reconocen por el nombre con que entraban. */
export function deAntes(org, alumnos) {
  const n = (x) => String(x || "").trim().toLowerCase();
  return ((org && org.clases) || []).filter((c) => c && Array.isArray(c.ejercicios)).map((c) => {
    const nombres = Object.entries((org && org.asign) || {}).filter(([, l]) => (l || []).includes(c.id)).map(([u]) => n(u));
    return { nombre: [c.nombre, c.titulo].filter(Boolean).join(": "), ejercicios: c.ejercicios, alumnos: alumnos.filter((a) => nombres.some((x) => x && (x === n(a.usuario) || x === n(a.nombre)))).map((a) => a.id) };
  });
}

export function crearApi(fb, yo, ahora = () => Date.now()) {
  const { F, db } = fb;
  const col = () => F.collection(db, "clases"), equipo = !!yo && yo.activo === true && (yo.rol === "admin" || yo.rol === "docente");
  const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => (b.creada || 0) - (a.creada || 0));   // la más nueva, primera
  const mia = (c) => { if (!equipo || (yo.rol !== "admin" && c.docente !== yo.id)) throw Object.assign(new Error("Esta clase es de otro profesor."), { code: "permission-denied" }); };
  return {
    yo, equipo,
    /** Las clases que `yo` maneja: el profesor, las suyas; el administrador, todas. */
    async delEquipo() { return !equipo ? [] : lista(await F.getDocs(yo.rol === "admin" ? col() : F.query(col(), F.where("docente", "==", yo.id)))); },
    /** Las clases asignadas a un alumno. */
    async deAlumno(uid) { return uid ? lista(await F.getDocs(F.query(col(), F.where("alumnos", "array-contains", uid)))) : []; },
    /** Una clase nueva, a nombre de `yo`. Devuelve la clase ya con su id y la promesa del guardado (sin señal queda en el aparato y sale sola). */
    nueva(c) {
      if (!equipo) throw Object.assign(new Error("Sólo un profesor arma clases."), { code: "permission-denied" });
      const r = F.doc(col()), d = cuerpoClase({ ...c, docente: yo.id }, ahora());
      return { clase: { id: r.id, ...d }, listo: F.setDoc(r, d) };
    },
    async guardar(c) { mia(c); await F.setDoc(F.doc(db, "clases", c.id), cuerpoClase(c, ahora())); },
    async borrar(c) { mia(c); await F.deleteDoc(F.doc(db, "clases", c.id)); },
    /** Lo que ese alumno marcó como hecho. */
    async hechas(uid) { const d = await F.getDoc(F.doc(db, "progreso", uid)); return (d.exists() && d.data().hechas) || {}; },
    /** El alumno marca (o desmarca) un ejercicio suyo. */
    async marcar(id, si) { await F.setDoc(F.doc(db, "progreso", yo.id), { hechas: { [id]: si === true } }, { merge: true }); },
  };
}
