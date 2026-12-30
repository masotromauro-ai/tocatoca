// probar.js (probar-1, 14-dic-2026, Mauro: «agrega una función de test en la pantalla de la carga de los botones y de los sonidos de cada botón, en el que al tocar el botón se esté mostrando en tiempo real cuál es la tecla»).
// Pura (sin pantalla ni audio): dado un botón, el fuelle y de qué sonido dispone, dice QUÉ es y CÓMO suena: es lo que dibuja ProbarBotones.jsx. La prueba es pruebas/probar.mjs.
const NOM = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
const PC = { DO: 0, "DO#": 1, RE: 2, "RE#": 3, MI: 4, FA: 5, "FA#": 6, SOL: 7, "SOL#": 8, LA: 9, "LA#": 10, SI: 11 };
export const nombreNota = (midi) => NOM[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
export const hzDe = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

/** Cómo suena un botón: «propia» (su grabación), «propia-no-coincide» (tiene grabación pero es de otra nota: suena la más cercana), «altura» (la grabación más cercana por altura) o «sintetizador». */
export function tipoDeSonido({ propia, vale, porAltura, aparte }) {
  if (aparte && ((propia && vale) || porAltura)) return "elegido";   // sonidos-1: suena el segundo bandoneón
  if (propia && vale) return "propia";
  if (propia && !vale) return porAltura ? "propia-no-coincide" : "sintetizador";
  return porAltura ? "altura" : "sintetizador";
}
export const TEXTO_SONIDO = {
  propia: "Suena su grabación propia",
  elegido: "Suena el sonido «Más grave», el que elegiste",
  "propia-no-coincide": "Su grabación es de OTRA nota: suena la más cercana por altura (revisar)",
  altura: "Sin grabación propia: suena la más cercana por altura",
  sintetizador: "Sin grabación: suena el sintetizador",
};

const bonita = (n) => { const p = PC[String(n || "").toUpperCase()]; return p === undefined ? "—" : NOM[p]; };

/** Todo lo que hay que saber de un botón apretado. `nota`: el nombre en latín que tiene el botón para ese fuelle (DO, SOL#…); `oct`: su octava como la escribe el teclado (Do4 = 60);
 *  `octavaReal`: cuánto más agudo suena el bandoneón grabado (12). Devuelve null si el botón no tiene nota para ese fuelle. */
export function infoBoton({ btn, fuelle, oct, sonido, octavaReal = 12 }) {
  const nota = fuelle === "abre" ? btn.abre : btn.cierra, pc = PC[String(nota || "").toUpperCase()];
  if (pc === undefined) return null;
  const midi = 12 * (oct + 1) + pc, real = midi + octavaReal;
  return {
    id: btn.id, mano: btn.id.startsWith("L") ? "izquierda" : "derecha", fuelle, nota: NOM[pc], oct,
    escrita: NOM[pc] + oct, midi, real: nombreNota(real), hz: Math.round(hzDe(real) * 10) / 10,
    sonido, texto: TEXTO_SONIDO[sonido] || "",
    otro: fuelle === "abre" ? { fuelle: "cierra", nota: bonita(btn.cierra) } : { fuelle: "abre", nota: bonita(btn.abre) },
  };
}
