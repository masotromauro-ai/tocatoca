// acordeon-1 (7-dic-2026) — el ACORDEÓN A PIANO: la transposición de las herramientas del bandoneón a un acordeón a piano chico (experimental).
// Mauro, 7-dic-2026: «BandoMaps incluirá una sección para el acordeón a piano pequeño… en la que se hará la transposición de todas las mismas
// herramientas que se utilizan para el bandoneón, en un desarrollo paralelo… en una etapa experimental, pero que será una fuerte base del
// aprendizaje y de las experiencias musicales». Lógica PURA (sin pantalla ni base): la usa features/acordeon/ y la prueba pruebas/acordeon.mjs.
//
// Lo que se toma del bandoneón, sin copiarlo: los colores de cada nota (`nc` de shared/teoria/color.js, la paleta del manual), las canciones
// (el mismo texto y la misma lista: shared/canciones/), la forma de practicar de la Práctica guiada (se ilumina lo que hay que tocar y se espera
// el toque; un error no avanza y se anota) y la medición del avance (`medir`, el mismo resumen por día). Lo que es propio del acordeón vive acá:
//   · la mano DERECHA es un teclado de piano (cada tecla, una nota; no hay fuelle que cambie la nota);
//   · la mano IZQUIERDA son los BAJOS Stradella: columnas por quintas y filas de bajo, acorde mayor, menor y séptima.
// El modelo exacto del instrumento (cuántas teclas, desde qué nota, cuántos bajos) se elige en la pantalla: son modelos comunes de acordeones
// chicos y se corrigen acá si el instrumento real es otro.

export const VERSION = "acordeon-1";

const NOMBRES = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Lab", "La", "Sib", "Si"];
const INGLES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
const NEGRAS = new Set([1, 3, 6, 8, 10]);
export const pcDe = (midi) => ((midi % 12) + 12) % 12;
export const nombreNota = (midi) => NOMBRES[pcDe(midi)];
export const nombreConOctava = (midi) => NOMBRES[pcDe(midi)] + (Math.floor(midi / 12) - 1);
/** El nombre en inglés que entiende la paleta (`nc`) y el sonido (`playTone`). */
export const ingles = (pc) => INGLES[((pc % 12) + 12) % 12];

/** Modelos comunes de acordeón a piano chico. `desde` es la tecla más grave (midi); `teclas` cuenta blancas y negras. */
export const MODELOS = {
  "17-8": { etiqueta: "17 teclas · 8 bajos", desde: 65, teclas: 17, bajos: 8 },     // Fa4 a La5
  "22-8": { etiqueta: "22 teclas · 8 bajos", desde: 55, teclas: 22, bajos: 8 },     // Sol3 a Mi5
  "25-12": { etiqueta: "25 teclas · 12 bajos", desde: 55, teclas: 25, bajos: 12 },  // Sol3 a Sol5
  "26-48": { etiqueta: "26 teclas · 48 bajos", desde: 55, teclas: 26, bajos: 48 },  // Sol3 a La5
  "30-60": { etiqueta: "30 teclas · 60 bajos", desde: 53, teclas: 30, bajos: 60 },  // Fa3 a La#5
};
export const MODELO_INICIAL = "25-12";
export const modeloDe = (id) => MODELOS[id] || MODELOS[MODELO_INICIAL];

/** Las teclas de la mano derecha, de la más grave a la más aguda. */
export function teclado(modelo) {
  const m = typeof modelo === "string" ? modeloDe(modelo) : modelo;
  return Array.from({ length: m.teclas }, (_, i) => { const midi = m.desde + i; return { midi, pc: pcDe(midi), negra: NEGRAS.has(pcDe(midi)), nombre: nombreConOctava(midi) }; });
}

// ── Los bajos Stradella ──────────────────────────────────────────────────────
const QUINTAS = [1, 8, 3, 10, 5, 0, 7, 2, 9, 4, 11, 6];   // Reb Lab Mib Sib Fa DO Sol Re La Mi Si Fa#: el orden del teclado de bajos
const FILAS = { bajo: { etiqueta: "", sufijo: "", int: [0] }, M: { etiqueta: "M", sufijo: "", int: [0, 4, 7] }, m: { etiqueta: "m", sufijo: "m", int: [0, 3, 7] },
  7: { etiqueta: "7", sufijo: "7", int: [0, 4, 10] }, dis: { etiqueta: "dis", sufijo: "°", int: [0, 3, 6] } };
const FORMA_BAJOS = { 8: [4, ["bajo", "M"]], 12: [6, ["bajo", "M"]], 24: [8, ["bajo", "M", "m"]], 32: [8, ["bajo", "M", "m", "7"]], 48: [12, ["bajo", "M", "m", "7"]], 60: [12, ["bajo", "M", "m", "7", "dis"]] };
/** Columnas y filas de los bajos de un modelo: columnas por quintas, centradas en Do. */
export function bajos(modelo) {
  const m = typeof modelo === "string" ? modeloDe(modelo) : modelo;
  const [cols, filas] = FORMA_BAJOS[m.bajos] || FORMA_BAJOS[8];
  const iDo = QUINTAS.indexOf(0), desde = Math.max(0, Math.min(QUINTAS.length - cols, iDo - Math.floor((cols - 1) / 2)));
  const raices = QUINTAS.slice(desde, desde + cols);
  return { raices, filas, botones: filas.flatMap((f) => raices.map((r) => ({ id: f + ":" + r, fila: f, raiz: r, pcs: FILAS[f].int.map((x) => (r + x) % 12), nombre: NOMBRES[r] + (f === "bajo" ? "" : FILAS[f].sufijo || "M") }))) };
}
export const nombreBajo = (id) => { const [f, r] = String(id).split(":"); const fila = FILAS[f]; return fila ? NOMBRES[Number(r)] + (f === "bajo" ? " (bajo)" : f === "M" ? " mayor" : f === "m" ? " menor" : f === "7" ? "7" : "°") : id; };

// ── Los ejercicios, por niveles (se abren a medida que avanza) ──────────────
// Un paso: { mano: "R", midi, dedo? } o { mano: "L", bajo: "<fila>:<raíz>" }. Lo que el instrumento no tiene se saltea (no se inventa).
const R = (base, intervalos, dedos) => intervalos.map((x, i) => ({ mano: "R", midi: base + x, ...(dedos ? { dedo: String(dedos[i]) } : {}) }));
const L = (ids) => ids.map((b) => ({ mano: "L", bajo: b }));
const ida_vuelta = (a) => [...a, ...a.slice(0, -1).reverse()];
export const NIVELES = ["Primeros sonidos", "Cinco dedos", "Escalas y arpegios", "Bajo y acorde", "Las dos manos"];
export function catalogo() {
  const C4 = 60, G3 = 55, F4 = 65;
  return [
    { id: "do-central", nivel: 1, titulo: "¿Dónde está el Do?", texto: "Tocá el Do, que es azul. Después el Do más agudo.", pasos: [...R(C4, [0, 0, 12, 12, 0], [1, 1, 1, 1, 1])] },
    { id: "do-re-mi", nivel: 1, titulo: "Do, Re, Mi", texto: "Tres dedos, tres colores: azul, verde y marrón.", pasos: R(C4, [0, 2, 4, 2, 0, 2, 4, 4, 4], [1, 2, 3, 2, 1, 2, 3, 3, 3]) },
    { id: "bajo-do", nivel: 1, titulo: "El bajo de Do", texto: "Con la mano izquierda: el botón del bajo de Do, cuatro veces, parejo.", pasos: L(["bajo:0", "bajo:0", "bajo:0", "bajo:0"]) },
    { id: "cinco-do", nivel: 2, titulo: "Cinco dedos en Do", texto: "Un dedo para cada tecla: Do Re Mi Fa Sol y de vuelta.", pasos: ida_vuelta(R(C4, [0, 2, 4, 5, 7], [1, 2, 3, 4, 5])) },
    { id: "cinco-sol", nivel: 2, titulo: "Cinco dedos en Sol", texto: "La misma forma de la mano, empezando en Sol (amarillo).", pasos: ida_vuelta(R(G3 + 12, [0, 2, 4, 5, 7], [1, 2, 3, 4, 5])) },
    { id: "cinco-fa", nivel: 2, titulo: "Cinco dedos en Fa", texto: "Empezando en Fa; ojo con el Sib (rosa), que es una tecla negra.", pasos: ida_vuelta(R(F4, [0, 2, 4, 5, 7], [1, 2, 3, 4, 5])) },
    { id: "escala-do", nivel: 3, titulo: "Escala de Do mayor", texto: "Con el paso del pulgar después del Mi.", pasos: ida_vuelta(R(C4, [0, 2, 4, 5, 7, 9, 11, 12], [1, 2, 3, 1, 2, 3, 4, 5])) },
    { id: "escala-sol", nivel: 3, titulo: "Escala de Sol mayor", texto: "Tiene un Fa# (la tecla negra crema).", pasos: ida_vuelta(R(G3, [0, 2, 4, 5, 7, 9, 11, 12], [1, 2, 3, 1, 2, 3, 4, 5])) },
    { id: "arpegio-do", nivel: 3, titulo: "Arpegio de Do", texto: "Do, Mi, Sol y el Do de arriba: el acorde de Do, de a una nota.", pasos: ida_vuelta(R(C4, [0, 4, 7, 12], [1, 2, 3, 5])) },
    { id: "vals-do", nivel: 4, titulo: "Bajo y acorde: vals en Do", texto: "Bajo, acorde, acorde (un, dos, tres), dos veces.", pasos: L(["bajo:0", "M:0", "M:0", "bajo:0", "M:0", "M:0"]) },
    { id: "do-sol", nivel: 4, titulo: "Do y Sol", texto: "Bajo y acorde de Do, después de Sol: el botón de al lado.", pasos: L(["bajo:0", "M:0", "bajo:7", "M:7", "bajo:0", "M:0"]) },
    { id: "do-fa-sol", nivel: 4, titulo: "Do, Fa y Sol", texto: "Los tres acordes de muchas canciones.", pasos: L(["bajo:0", "M:0", "bajo:5", "M:5", "bajo:7", "M:7", "bajo:0", "M:0"]) },
    { id: "juntas-do", nivel: 5, titulo: "Mi primera canción con bajo", texto: "Un bajo con la izquierda y, después, la melodía con la derecha.", pasos: [...L(["bajo:0"]), ...R(C4, [0, 2, 4], [1, 2, 3]), ...L(["bajo:7"]), ...R(C4, [5, 4, 2], [4, 3, 2]), ...L(["bajo:0"]), ...R(C4, [0], [1])] },
  ];
}
/** ¿El instrumento tiene este paso? */
export function tienePaso(paso, modelo) {
  if (paso.mano === "R") return teclado(modelo).some((t) => t.midi === paso.midi);
  return bajos(modelo).botones.some((b) => b.id === paso.bajo);
}
/** Los ejercicios que este instrumento puede tocar enteros (si se puede, corriendo la mano una octava). */
export function ejerciciosPara(modelo) {
  const out = [];
  for (const e of catalogo()) {
    let pasos = null;
    for (const k of [0, 12, -12, 24]) {
      const p = e.pasos.map((x) => (x.mano === "R" ? { ...x, midi: x.midi + k } : x));
      if (p.every((x) => tienePaso(x, modelo))) { pasos = p; break; }
    }
    if (pasos) out.push({ ...e, pasos });
  }
  return out;
}
/** ¿Es este toque el que pide el paso? En la derecha, la tecla exacta; en la izquierda, el botón exacto. */
export const juzgar = (paso, toque) => (paso.mano === "R" ? toque.mano === "R" && toque.midi === paso.midi : toque.mano === "L" && toque.bajo === paso.bajo);
/** La nota (0–11) de un paso, para el color y para medir qué notas cuestan. */
export const pcDePaso = (paso) => (paso.mano === "R" ? pcDe(paso.midi) : Number(String(paso.bajo).split(":")[1]));

// ── Cómo avanza: se abre según su evolución ─────────────────────────────────
// Una vuelta es LIMPIA con a lo sumo un error. Un ejercicio está DOMINADO con 3 vueltas limpias. Un nivel se abre cuando todos los ejercicios del
// anterior (los que este instrumento tiene) tienen al menos una vuelta limpia. `hechos` = { [id]: { limpias, vueltas } } (lo guarda el teléfono).
export const LIMPIA_MAX_ERRORES = 1, DOMINADO = 3;
export function anotarVuelta(hechos, id, errores) {
  const h = { ...(hechos || {}) }, x = { limpias: 0, vueltas: 0, ...(h[id] || {}) };
  x.vueltas++; if (errores <= LIMPIA_MAX_ERRORES) x.limpias++;
  h[id] = x; return h;
}
export function nivelAbierto(ejercicios, hechos) {
  let abierto = 1;
  for (let n = 1; n < NIVELES.length; n++) {
    const del = ejercicios.filter((e) => e.nivel === n);
    if (del.length && del.every((e) => ((hechos || {})[e.id] || {}).limpias >= 1)) abierto = n + 1; else break;
  }
  return abierto;
}
/** Lo que conviene practicar ahora: el primer ejercicio abierto que todavía no está dominado. */
export function siguiente(ejercicios, hechos) {
  const abierto = nivelAbierto(ejercicios, hechos);
  return ejercicios.find((e) => e.nivel <= abierto && (((hechos || {})[e.id] || {}).limpias || 0) < DOMINADO) || null;
}

// ── Las canciones del sitio, en el acordeón ─────────────────────────────────
/** Una canción (las mismas de la pestaña Canciones: {notas:[{t,d,midi,dedo?}], tempo}) → los pasos para la mano derecha, corrida de octava si
 *  hace falta para que entre en el teclado. Devuelve { pasos, corrimiento (semitonos), faltan (cuántas notas no entran) }. */
export function cancionEnAcordeon(c, modelo) {
  const tec = new Set(teclado(modelo).map((t) => t.midi)), notas = (c && c.notas) || [];
  let mejor = null;
  for (const k of [0, -12, 12, -24, 24, -36, 36]) {
    const faltan = notas.filter((n) => !tec.has(n.midi + k)).length;
    if (!mejor || faltan < mejor.faltan) mejor = { k, faltan };
    if (!faltan) break;
  }
  if (!mejor) return { pasos: [], corrimiento: 0, faltan: 0 };
  return { corrimiento: mejor.k, faltan: mejor.faltan,
    pasos: notas.filter((n) => tec.has(n.midi + mejor.k)).map((n) => ({ mano: "R", midi: n.midi + mejor.k, t: n.t, d: n.d, ...(n.dedo ? { dedo: String(n.dedo) } : {}) })) };
}
