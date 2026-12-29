// inclinado-1 (29-dic-2026, Mauro: «practicar el toque en 2 manos desde una tablet… hacer coincidir lo máximo posible las teclas de una y otra mano por sus geometrías… inclinando los
// teclados completos sin cambiar las relaciones entre las teclas»). PROPUESTA EN PRUEBA. La cuenta, sin pantalla (banco: pruebas/inclinado.mjs):
//   · cada teclado gira ENTERO (las medidas reales de disposicionReal.js no se tocan), el izquierdo en el sentido del reloj y el derecho al revés: la V que piden dos antebrazos
//     que llegan desde los codos, abiertos, hacia el centro de la pantalla;
//   · se corren uno contra el otro hasta que sus teclas encastran y se agrandan todo lo que entra;
//   · un dedo vale para la tecla más CERCANA (no hay que acertarle al dibujo);
//   · las barras viajan por la inclinación de cada teclado: las de la izquierda llegan desde la izquierda y las de la derecha, desde la derecha.
import { U } from "./ejecucionGeometria.js";

export const INC_MIN = 0, INC_MAX = 60;
// De dónde sale 25°: codos a unos 46 cm uno del otro, unos 33 cm del codo al centro del teclado y manos a 6 cm del medio dan unos 31° de antebrazo; la muñeca acompaña unos 5° sin esfuerzo.
// Es una estimación para empezar: se cambia en la pantalla y la confirma quien toca.
export const INC_INICIAL = 25;
const LIBRE = 1.1;     // entre una tecla de cada mano queda, como mínimo, un 10 % más que entre dos vecinas del mismo teclado
const BORDE = 11;      // mm entre el centro de la última tecla y el borde de la pantalla
const CALLE = 8;       // mm más a los costados: por ahí entran las barras
// Qué mano queda más arriba. Con una más alta que la otra, los teclados encastran mucho mejor (a 25°, teclas ~20 % más grandes en un iPad y ~8 % en una tablet ancha); parejas, las dos muñecas quedan a la misma altura. En mm: cuánto se puede correr el derecho.
export const ALTAS = { der: [-104, 0], igual: [-12, 12], izq: [0, 104] };
export const ALCANCE = 0.95;   // hasta dónde llega una tecla, en separaciones entre teclas: más lejos es la palma o un roce
export const FAVOR = 1.2;      // si el dedo cae casi en el medio de dos, gana la que se está pidiendo

const girar = (p, grados) => { const r = (grados * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return p.map((q) => ({ ...q, x: c * q.x - s * q.y, y: s * q.x + c * q.y })); };
const centrar = (p) => { const m = (k) => (Math.min(...p.map((q) => q[k])) + Math.max(...p.map((q) => q[k]))) / 2, x = m("x"), y = m("y"); return p.map((q) => ({ ...q, x: q.x - x, y: q.y - y })); };
const caja = (p) => [Math.min(...p.map((q) => q.x)), Math.min(...p.map((q) => q.y)), Math.max(...p.map((q) => q.x)), Math.max(...p.map((q) => q.y))];
export function separacion(p, q = null) {
  let m = Infinity;
  p.forEach((a, i) => (q || p.slice(i + 1)).forEach((b) => { m = Math.min(m, Math.hypot(a.x - b.x, a.y - b.y)); }));
  return m;
}

/** Los dos teclados girados y encastrados en una pantalla de W × H píxeles. `izq` y `der`: los botones de cada mano con sus medidas (conMedidas). `alta`: qué mano va más arriba.
 *  Devuelve {k: píxeles por mm, sep: separación entre teclas en píxeles, teclas: Map id → {b, mano, x, y}, rumbo: {izq, der}: hacia dónde viajan las barras}. */
export function encastrar(izq, der, grados, W, H, alta = "der") {
  const a = Math.max(INC_MIN, Math.min(INC_MAX, grados)), mm = (l) => centrar(l.map((b) => ({ b, x: b.x / U, y: b.y / U })));
  const L0 = mm(izq), R0 = mm(der), sep = Math.min(separacion(L0), separacion(R0)), junto = sep * LIBRE;
  const L = centrar(girar(L0, a)), R = centrar(girar(R0, -a));
  const [arriba, abajo] = ALTAS[alta] || ALTAS.der, opciones = [];
  for (let dy = arriba; dy <= abajo; dy += 2) {
    let dx = -Infinity;   // lo mínimo que hay que correr el derecho para que ninguna tecla suya quede a menos de `junto` de una del izquierdo
    for (const p of L) for (const q of R) { const v = q.y + dy - p.y; if (Math.abs(v) < junto) dx = Math.max(dx, p.x - q.x + Math.sqrt(junto * junto - v * v)); }
    if (dx === -Infinity) continue;
    const R1 = R.map((q) => ({ ...q, x: q.x + dx, y: q.y + dy })), c = caja([...L, ...R1]);
    opciones.push({ dy, R1, c, k: Math.min(W / (c[2] - c[0] + 2 * (BORDE + CALLE)), H / (c[3] - c[1] + 2 * BORDE)) });
  }
  const tope = Math.max(...opciones.map((o) => o.k)), mejor = opciones.filter((o) => o.k >= tope * 0.99).sort((o, p) => Math.abs(o.dy) - Math.abs(p.dy))[0];   // a tamaño casi igual, las manos lo más parejas posible
  const { k, R1, c } = mejor, x0 = W / 2 - ((c[0] + c[2]) / 2) * k, y0 = H - BORDE * k - c[3] * k;   // apoyados abajo: lo que sobra queda arriba, para los mandos
  const teclas = new Map();
  for (const [l, mano] of [[L, "izq"], [R1, "der"]]) for (const q of l) teclas.set(q.b.id, { b: q.b, mano, x: x0 + q.x * k, y: y0 + q.y * k });
  const r = (a * Math.PI) / 180;
  return { k, sep: sep * k, dy: mejor.dy, teclas, rumbo: { izq: { x: Math.cos(r), y: Math.sin(r) }, der: { x: -Math.cos(r), y: Math.sin(r) } } };
}

// inclinado-2 (29-dic-2026): «En V», la posición que armó Mauro arrastrando los teclados: «es más o menos así», y «hacé las optimizaciones necesarias». Es la de entrada.
// Suyos: los grados de cada mano y cuánto más arriba va la derecha. Optimizado: las dos manos al mismo tamaño (él las había dejado al 88 % y al 82 % del real) y el mayor que entra en cada
// pantalla, con el rincón de abajo a la derecha libre para los mandos. Se probaron otras inclinaciones cercanas: ninguna gana más de un 4 %.
export const EN_V = { izq: 64, der: 55, sube: 26, corre: 14 };   // grados, grados, mm, y los mm que se puede apartar de ahí si así las teclas entran más grandes
export const RINCON = { w: 462, h: 134 };   // px: los mandos con la canción andando
const JUSTO = 9, TOPE = 5.3;                // mm hasta el borde · px por mm: el tamaño real en un iPad; más grande enseñaría distancias que no son

/** Los dos teclados en V en una pantalla de W × H. Devuelve lo mismo que encastrar. */
export function enV(izq, der, W, H) {
  const mm = (l, g) => centrar(girar(centrar(l.map((b) => ({ b, x: b.x / U, y: b.y / U }))), g)), L = mm(izq, EN_V.izq), R = mm(der, -EN_V.der);
  const junto = Math.max(separacion(L), separacion(R)) * LIBRE, opciones = [];
  for (let c = -EN_V.corre; c <= EN_V.corre; c += 2) {
    const dy = c - EN_V.sube; let dx = -Infinity;
    for (const p of L) for (const q of R) { const v = q.y + dy - p.y; if (Math.abs(v) < junto) dx = Math.max(dx, p.x - q.x + Math.sqrt(junto * junto - v * v)); }
    if (dx === -Infinity) continue;
    const [x0, y0, x1, y1] = caja([...L, ...R.map((q) => ({ x: q.x + dx, y: q.y + dy }))]);
    for (let k = Math.min(W / (x1 - x0 + 2 * JUSTO), H / (y1 - y0 + 2 * JUSTO), TOPE); k > 0.5; k *= 0.995) {
      // Lo que sobra a lo ancho se reparte: un tercio a cada costado y un tercio entre las manos
      const aire = (W - (x1 - x0) * k) / 2 - JUSTO * k, ox = (JUSTO - x0) * k + (aire * 2) / 3, oy = H / 2 - ((y0 + y1) / 2) * k;
      const D = R.map((q) => ({ b: q.b, x: ox + (aire * 2) / 3 + (q.x + dx) * k, y: oy + (q.y + dy) * k }));
      if (D.some((q) => q.x + 5 * k > W - RINCON.w && q.y + 5 * k > H - RINCON.h)) continue;
      opciones.push({ c, k, l: [[L.map((q) => ({ b: q.b, x: ox + q.x * k, y: oy + q.y * k })), "izq"], [D, "der"]] }); break;
    }
  }
  const tope = Math.max(...opciones.map((o) => o.k)), { k, l } = opciones.filter((o) => o.k >= tope * 0.985).sort((o, p) => Math.abs(o.c) - Math.abs(p.c))[0];
  const teclas = new Map(), sep = Math.min(separacion(L), separacion(R)) * k, r = (g) => (g * Math.PI) / 180;
  for (const [m, mano] of l) for (const q of m) teclas.set(q.b.id, { b: q.b, mano, x: q.x, y: q.y });
  return { k, sep, teclas, rumbo: { izq: { x: Math.cos(r(EN_V.izq)), y: Math.sin(r(EN_V.izq)) }, der: { x: -Math.cos(r(EN_V.der)), y: Math.sin(r(EN_V.der)) } } };
}

/** La tecla que toca un dedo en (x, y): la más cercana, hasta ALCANCE. `pide`: ids que se piden ahora (un empate se resuelve a su favor). null = no hay ninguna cerca. */
export function teclaEn(enc, x, y, pide = null) {
  let id = null, menor = Infinity;
  enc.teclas.forEach((t, i) => { const d = Math.hypot(t.x - x, t.y - y); if (d > enc.sep * ALCANCE) return; const v = pide && pide.has(i) ? d / FAVOR : d; if (v < menor) { menor = v; id = i; } });
  return id;
}

/** Cuántos píxeles recorre una barra desde que entra a la pantalla hasta la tecla `t`, viniendo por `r` (el rumbo de su teclado). */
export const pista = (t, r, W) => { const alCostado = r.x > 0 ? t.x / r.x : (t.x - W) / r.x; return r.y > 1e-6 ? Math.min(alCostado, t.y / r.y) : alCostado; };
