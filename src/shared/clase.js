// clase.js (clase-1, 8-dic-2026) — LA CLASE de quien practica, para mandarla a la escuela de los chicos.
//
// Mauro, 8-dic-2026: «un registro de la clase tomada, del tiempo de lo que trabajó, que se guarde como evolución dentro de la escuela para dejar registro
// sellado del proceso… que se suscriba a una propuesta de aprendizaje musical (experimentación libre, entrenamiento, etcétera) que vaya junto con una
// ficha para los padres». La clase es lo que se practicó desde que se abrió la app (o desde la última clase guardada): Puerta.jsx la junta con la misma
// medición de siempre (`window.__CLASE`) y la pestaña 🎓 Mi clase (features/escuela/) la manda con `registrarClase` del contrato de la escuela
// (conector-1.js de maurogasta-crypto/roli, por public/cuenta/escuela.js). Acá sólo la cuenta, sin DOM ni red (banco pruebas/clase.mjs).
//
// La FORMA de lo que se manda (`musica`) la decide la escuela (`docMusica` de su educacion.js y su regla v13): modalidad, instrumento, herramientas,
// ejercicios, canciones, inicio, fin. Si allá cambia, cambia acá en la misma tanda.

export const VERSION = "clase-2";   // clase-2 (8-dic-2026): una sola sesión de la escuela para los dos chicos (`chicoPorNombre`)

/** Las cuatro propuestas de la escuela (mismos ids que `MUSICA.modalidades` de su educacion.js; el banco los compara si `roli` está al lado). */
export const MODALIDADES = [
  { id: "entrenamiento", nombre: "Entrenamiento", texto: "Ejercicios y práctica por niveles." },
  { id: "cancion", nombre: "Canción", texto: "Aprender o repasar una canción." },
  { id: "libre", nombre: "Experimentación libre", texto: "Tocar, inventar y probar sonidos." },
  { id: "clase", nombre: "Clase con el profe", texto: "Una clase guiada por un adulto o el profesor." },
];

// Qué pestaña es de qué instrumento (para decir con qué se tocó).
const DE_BANDONEON = ["bandoneon", "ejecucion", "guiada", "cancion", "entrenador"];
// Lo que no es práctica (no se manda como herramienta).
const NO_CUENTA = ["inicio", "escuela", "tareas", "admin", "alumnos", "organizador", "avanzado", "habilitaciones", "profesores", "estadisticas", "contenido"];

const r1 = (x) => Math.round(x * 10) / 10;

/** La clase lista para mandar. `p` = lo medido ({ min: {pestaña: minutos}, ej: {id: {a, f}} }), `canciones` = títulos tocados.
 *  Devuelve { minutos, sugerida, musica: { modalidad, instrumento, herramientas, ejercicios, canciones, inicio, fin }, hayAlgo }. */
export function resumenClase({ inicio, fin = Date.now(), p = {}, canciones = [] } = {}, modalidad = "") {
  const herramientas = {};
  for (const [k, v] of Object.entries(p.min || {})) if (!NO_CUENTA.includes(k) && Number(v) >= 0.05) herramientas[k] = r1(Number(v));
  const total = Object.values(herramientas).reduce((s, v) => s + v, 0);
  const ejercicios = Object.entries(p.ej || {}).map(([id, v]) => ({ id, a: v.a | 0, f: v.f | 0 })).filter((e) => e.a + e.f > 0).sort((x, y) => (y.a + y.f) - (x.a + x.f)).slice(0, 20);
  const acordeon = herramientas.acordeon || 0, bando = DE_BANDONEON.reduce((s, k) => s + (herramientas[k] || 0), 0);
  const instrumento = acordeon > 0 && acordeon >= bando ? "Acordeón" : bando > 0 ? "Bandoneón" : "";
  const cs = [...new Set(canciones.map((c) => String(c || "").trim()).filter(Boolean))].slice(0, 8);
  const sugerida = cs.length ? "cancion" : ejercicios.length ? "entrenamiento" : "libre";
  const mod = MODALIDADES.some((m) => m.id === modalidad) ? modalidad : sugerida;
  return {
    minutos: Math.round(total), sugerida, hayAlgo: total >= 1 || ejercicios.length > 0,
    musica: { modalidad: mod, instrumento, herramientas, ejercicios, canciones: cs, inicio: Math.round(inicio || fin), fin: Math.round(fin) },
  };
}

/** La fecha local del día (AAAA-MM-DD), la misma que usa la escuela. */
export function hoyLocal(ms = Date.now()) {
  const d = new Date(ms), p = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
}

/** Una canción que se empezó a tocar (Canciones, Acordeón): entra a la clase en curso. Sin la Puerta, no hace nada. */
export function anotarCancion(titulo) { try { window.__CLASE && window.__CLASE.cancion(titulo); } catch (e) { /* sin clase: nada */ } }

const plano = (x) => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
/** clase-2 · Con la sesión compartida de la escuela (la cuenta de la casa), qué chico viene elegido: el que se llama como la cuenta de BandoMaps
 *  (sin mayúsculas ni tildes; también si uno empieza con el otro). Si no coincide ninguno, null: elige la persona. */
export function chicoPorNombre(chicos = [], nombre = "") {
  const n = plano(nombre); if (!n) return null;
  const igual = chicos.find((c) => plano(c.alias) === n); if (igual) return igual.kidId;
  const casi = chicos.filter((c) => plano(c.alias) && (n.startsWith(plano(c.alias)) || plano(c.alias).startsWith(n)));
  return casi.length === 1 ? casi[0].kidId : null;
}
