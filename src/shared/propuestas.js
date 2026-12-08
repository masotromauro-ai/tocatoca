// propuestas.js (propuestas-1, 8-dic-2026) — QUÉ CONVIENE PROPONERLE a un alumno, para su profesor.
//
// Mauro, 8-dic-2026: «que Mauro tenga dentro de BandoMaps la visualización de propuestas de ejercicios para los alumnos que dependen de él»
// (Kala y Yacko: bandoneón o acordeón, y más adelante otros instrumentos). Sale SÓLO de lo que ya se guarda: el resumen de sus días
// (`resumir` de public/cuenta/estadisticas.js) y su avance del Acordeón (progreso/{uid}.acordeon). Nada se escribe. Sin DOM ni red
// (banco pruebas/clase.mjs). La pantalla es «Mis alumnos» → Propuestas (features/habilitaciones/PropuestasAlumnos.jsx).
import { resumen, ejerciciosPara, MODELO_INICIAL } from "./acordeon/acordeon.js";

export const VERSION = "propuestas-1";
const NOTAS = ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const DE_BANDONEON = ["bandoneon", "ejecucion", "guiada", "cancion", "entrenador"];

/** El nombre legible de un ejercicio medido («acordeon-<id>» → su título; si no, el id con espacios). */
export function nombreEjercicio(id, modelo = MODELO_INICIAL) {
  const s = String(id || "");
  if (s === "acordeon-cancion") return "Acordeón · canciones";
  if (s.startsWith("acordeon-")) { const e = ejerciciosPara(modelo).find((x) => x.id === s.slice(9)); if (e) return "Acordeón · " + e.titulo; }
  return s.replace(/-/g, " ");
}

/** Las propuestas para UN alumno: [{ id, icono, texto, detalle, importante }], de lo más urgente a lo de siempre.
 *  `r` = resumir(dias), `acordeon` = progreso/{uid}.acordeon (o null), `docs` = sus días, `extras` = sus herramientas. */
export function propuestas({ r, acordeon = null, docs = [], hoy, extras = [] }) {
  const out = [], min = (ids) => (r && r.porHerr ? r.porHerr.filter((h) => ids.includes(h.id)).reduce((s, h) => s + h.min, 0) : 0);
  if (!r || !r.ult) {
    out.push({ id: "empezar", icono: "▶", importante: true, texto: "Todavía no practicó en BandoMaps.",
      detalle: extras.includes("acordeon") ? "Proponele empezar por el Acordeón → Ejercicios → «Para hoy» (nivel 1), 10 minutos." : "Proponele empezar por la Práctica guiada (la primera serie), 10 minutos." });
  } else if (r.sinEntrar >= 3) out.push({ id: "volver", icono: "⏳", importante: true, texto: "No practica hace " + r.sinEntrar + " días.", detalle: "Una práctica corta de lo que ya le sale ayuda a retomar." });

  if (acordeon || extras.includes("acordeon")) {
    const a = resumen(acordeon || {}, docs, hoy);
    out.push({ id: "acordeon", icono: "▥", texto: a.siguiente ? "Acordeón · para hoy: «" + a.siguiente + "»" : "Acordeón · todos los ejercicios abiertos están dominados",
      detalle: "Nivel " + a.nivel + " de " + a.niveles + " · " + a.dominados + " de " + a.ejercicios + " dominados · hoy " + a.hoy + " de " + a.meta + " min" + (a.diasConMeta < 3 ? " · llegó a la meta " + a.diasConMeta + " de 7 días: acompañar el hábito" : ""),
      importante: false });
    if (a.cancion) out.push({ id: "cancion", icono: "♫", texto: "Su canción: «" + a.cancion.titulo + "»",
      detalle: a.cancion.intentos ? "Mejor vuelta " + a.cancion.mejor + " % (" + a.cancion.intentos + " vueltas)" + (a.cancion.mejor < 80 ? " · conviene seguir por partes, en Esperar" : " · lista para subir la velocidad o elegir otra") : "Todavía no la tocó entera." });
    else if (!a.siguiente) out.push({ id: "cancion", icono: "♫", texto: "Proponele elegir una canción (☆ en Acordeón → Canciones).", detalle: "" });
  }
  const mb = min(DE_BANDONEON);
  if (mb > 0 || extras.includes("bandoneon")) out.push({ id: "bandoneon", icono: "♬", texto: "Bandoneón · " + Math.round(r && r.ult ? mb : 0) + " min en 30 días", detalle: "Práctica guiada y Canciones: lo que el profesor deja en «Mis tareas» aparece primero." });

  if (r && r.flojas && r.flojas.length) out.push({ id: "notas", icono: "◎", importante: true, texto: "Para reforzar: " + r.flojas.map((n) => NOTAS[n.nota]).join(", "),
    detalle: "Aciertos " + r.flojas.map((n) => NOTAS[n.nota] + " " + Math.round((n.prec || 0) * 100) + " %").join(", ") + ". En el Entrenador → Notas, o un ejercicio que las use." });
  if (r && r.ejercicios && r.ejercicios.length) out.push({ id: "errores", icono: "✎", texto: "Con más errores: " + r.ejercicios.slice(0, 3).map((e) => nombreEjercicio(e.id)).join(" · "),
    detalle: "Repetirlos más lento, hasta una vuelta limpia." });
  if (extras.includes("escuela")) out.push({ id: "escuela", icono: "🎓", texto: "Sus clases van a la escuela (🎓 Mi clase).", detalle: "Al terminar elige la propuesta: Entrenamiento, Canción, Experimentación libre o Clase con el profe." });
  return out.sort((x, y) => (y.importante ? 1 : 0) - (x.importante ? 1 : 0));
}
