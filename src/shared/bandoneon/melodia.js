// Melodías al azar para el «Estudio diario» (melodia-1, 26-dic-2026, pedido de Mariano: «ejercicios aleatorios sobre las escalas… de melodías cualquiera… que van a quedar bien, para no tocar siempre
// la escala subiendo y bajando»; después, «aproximaciones, que son notas que están fuera de las escalas, pero se usan para embellecer»). Lógica pura, sin inteligencia artificial ni red. Banco: pruebas/melodia.mjs.
// Son ocho compases de 4/4, como una canción: una idea (1-2), su respuesta (3-4, que queda en suspenso), algo distinto (5-6) y el cierre en la tónica (7-8).
// En los tiempos fuertes (1 y 3) suena una nota del acorde del compás; las del medio la unen de a pasos o con saltos chicos. Nunca la misma nota dos veces seguidas.
// Una nota: {m: altura, deg: grado (null si está fuera de la escala), tipo, d: lo que dura en tiempos, t: en qué tiempo del compás cae, c: compás, g: el grado del acorde de ese compás, fuera}

const RITMOS = [[1, 1, 1, 1], [1, 0.5, 0.5, 1, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 1, 1, 1], [1, 1, 1, 0.5, 0.5], [1.5, 0.5, 1, 0.5, 0.5], [2, 1, 1]];
const PAUSA = [[1, 1, 2], [1.5, 0.5, 2]];   // el final de cada mitad: una nota larga
/** El acorde de cada compás (grado, desde 0). El cuarto queda en el V, el séptimo es el V y el octavo vuelve al I. La melódica no usa el sexto, que en ella es disminuido. */
export const VUELTAS = [[0, 5, 1, 4, 3, 1, 4, 0], [0, 3, 0, 4, 5, 1, 4, 0], [0, 3, 1, 4, 0, 3, 4, 0], [0, 0, 3, 4, 3, 0, 4, 0]];
// Las pentatónicas no llevan acordes: los tiempos fuertes alternan entre las notas de reposo (1, 3 y 5) y las otras
const PENTA = { pentaM: [[0, 2, 3], [1, 3, 4]], pentam: [[0, 1, 3], [2, 3, 4]] }, VUELTA_PENTA = [0, 1, 0, 1, 1, 0, 1, 0];
const FUERTE = (t) => t === 0 || t === 2;

/** Los grados de la escala que son del acorde de ese compás. */
export const delAcorde = (tipo, g) => (PENTA[tipo] ? PENTA[tipo][g] : [g, (g + 2) % 7, (g + 4) % 7]);

/** Una melodía con esas notas (de grave a aguda, sin huecos). `azar`: función de 0 a 1. `ancho`: true si hay todo el teclado (cada mitad va por una zona distinta). */
export function melodia(notas, azar, o) {
  let mejor = null;
  for (let k = 0; k < 24 && !(mejor && mejor.n <= CORRIDA); k++) { const l = intento(notas, azar, o), n = corrida(l); if (!mejor || n < mejor.n) mejor = { l, n }; }
  return mejor.l;
}
/** Más de estas notas seguidas para el mismo lado ya suenan a escala: se busca otra melodía. */
export const CORRIDA = 5;
export function corrida(l) { let n = 2, m = 2; for (let i = 2; i < l.length; i++) { n = Math.sign(l[i].m - l[i - 1].m) === Math.sign(l[i - 1].m - l[i - 2].m) ? n + 1 : 2; m = Math.max(m, n); } return m; }
function intento(notas, azar, { tipo, ancho = false }) {
  const uno = (l) => l[Math.floor(azar() * l.length)], ult = notas.length - 1;
  const vuelta = PENTA[tipo] ? VUELTA_PENTA : uno(VUELTAS.filter((v) => tipo !== "menorM" || !v.includes(5)));
  const a = uno(RITMOS), b = uno(RITMOS), c = uno(RITMOS), ritmos = [a, b, a, uno(PAUSA), c, c, b, uno(PAUSA)], espejo = [null, null, 0, null, null, 4, 1, null];
  // El centro de cada mitad: así una melodía de todo el teclado se mueve de zona sin perder la forma
  const medio = ult / 2, lejos = ancho ? Math.min(medio - 3, 6) : 0, lado = azar() < 0.5 ? -1 : 1;
  const c1 = medio + (lejos > 0 ? lado * lejos * (0.3 + azar() * 0.7) : 0), c2 = lejos > 0 ? Math.max(3, Math.min(ult - 3, c1 - lado * (3 + azar() * 4))) : medio;
  const pasos = []; ritmos.forEach((r, i) => { let t = 0; r.forEach((d) => { pasos.push({ t, d, c: i, g: vuelta[i] }); t += d; }); });
  const en = pasos.map(() => -1), primero = ritmos.map((_, i) => pasos.findIndex((p) => p.c === i)), modelo = (k) => { const e = espejo[pasos[k].c]; return e === null ? -1 : primero[e] + k - primero[pasos[k].c]; };
  // 1) los tiempos fuertes: notas del acorde, cerca de la anterior y del dibujo (sube hasta la mitad de la frase y vuelve)
  let antes = null;
  pasos.forEach((p, k) => {
    if (!FUERTE(p.t)) return;
    const frase = (p.c % 4) * 4 + p.t, centro = p.c < 4 ? c1 : c2, ideal = centro - 2 + 4 * Math.sin((Math.PI * (frase + 1)) / 16), ms = modelo(k), ma = ms > 0 ? en.slice(0, ms).filter((x) => x >= 0).pop() : undefined;
    const final = k === pasos.length - 1, grados = final ? [0] : delAcorde(tipo, p.g), pegadas = k > 0 && FUERTE(pasos[k - 1].t);
    let mejor = null;
    notas.forEach((n, i) => {
      if (!grados.includes(n.deg) || (pegadas && i === antes)) return;
      const s = antes === null ? 0 : Math.abs(i - antes), motivo = ma !== undefined && antes !== null ? Math.abs(i - antes - (en[ms] - ma)) * 0.5 : 0;
      const x = Math.abs(i - ideal) * 0.45 + (s > 4 ? (s - 4) * 2 : 0) + (s === 0 ? 0.8 : 0) + motivo + azar() * 1.6;
      if (!mejor || x < mejor.x) mejor = { x, i };
    });
    en[k] = antes = mejor.i;
  });
  // 2) las del medio (una o dos): de todas las maneras de unir dos tiempos fuertes, la de menos saltos y la más parecida al compás que se repite
  const costo = (d, i, j) => { const s = Math.abs(d); if (s === 1 && !PENTA[tipo] && Math.abs(notas[j].m - notas[i].m) === 3) return 1.5;   // el paso y medio de la menor armónica, sólo de vez en cuando
    return s === 1 ? 0 : s === 2 ? 0.6 : s === 3 ? 1.8 : s * 1.2; };
  for (let k = 0; k < pasos.length; k++) {
    if (en[k] >= 0) continue;
    const n = en[k + 1] >= 0 ? 1 : 2, de = en[k - 1], venia = k > 1 ? Math.sign(de - en[k - 2]) : 0, a2 = en[k + n], ms = modelo(k); let mejor = null;
    const probar = (l) => {
      const v = [de, ...l, a2], ds = v.slice(1).map((x, i) => x - v[i]);
      if (ds.some((d) => !d)) return;
      const motivo = ms > 0 ? l.reduce((s, x, i) => s + Math.abs(ds[i] - (en[ms + i] - en[ms + i - 1])) * 0.5, 0) : 0, x = ds.reduce((s, d, i) => s + costo(d, v[i], v[i + 1]), 0) + motivo + (venia && ds.every((d) => Math.sign(d) === venia) ? 1.6 : 0) + azar() * 1.1;   // si ya venía para ese lado, mejor que dé una vuelta
      if (!mejor || x < mejor.x) mejor = { x, l };
    };
    const cerca = (x) => { const l = []; for (let i = Math.max(0, Math.min(x, a2) - 3); i <= Math.min(ult, Math.max(x, a2) + 3); i++) l.push(i); return l; };
    for (const x of cerca(de)) if (n === 1) probar([x]); else for (const y of cerca(x)) probar([x, y]);
    mejor.l.forEach((x, i) => { en[k + i] = x; });
  }
  return pasos.map((p, k) => ({ ...notas[en[k]], ...p, fuera: false }));
}

/** La misma melodía con notas de paso: en algunos tiempos débiles, una nota de fuera de la escala que resuelve enseguida, a medio tono, en una nota de la escala que cae en un tiempo fuerte.
 *  Dos maneras: la que está justo entre dos notas a un tono (cromatismo), o la de medio tono abajo o arriba de la que viene (aproximación). A lo sumo una por compás, y ninguna en el último.
 *  `hay(m)`: si el teclado tiene esa altura con los fuelles que se usan. `escala`: las alturas (0 a 11) de la escala. */
export function conPaso(mel, azar, hay, escala) {
  const l = mel.map((x) => ({ ...x })), ya = new Set();
  const lugares = l.map((x, k) => k).filter((k) => k > 0 && k < l.length - 1 && !FUERTE(l[k].t) && FUERTE(l[k + 1].t) && l[k].d <= 1 && l[k].c < 7);
  const opciones = (k) => [-1, 1].map((s) => {
    const a = l[k - 1].m, z = l[k + 1].m, m = z + s, entre = (a < m && m < z) || (z < m && m < a);
    return escala.includes(m % 12) || !hay(m) || m === a || Math.abs(m - a) > 5 ? null : { m, x: (entre ? (Math.abs(z - a) === 2 ? 0 : 0.8) : s < 0 ? 1.2 : 2) + Math.abs(m - a) * 0.15 + azar() * 0.8 };
  }).filter(Boolean).sort((p, q) => p.x - q.x);
  for (const { k, o } of lugares.flatMap((k) => opciones(k).map((o) => ({ k, o }))).sort((p, q) => p.o.x - q.o.x)) {
    if (ya.has(l[k].c) || ya.size >= 5) continue;
    const antes = l[k].m; l[k].m = o.m;
    if (corrida(l) > CORRIDA) { l[k].m = antes; continue; }   // que el adorno no la convierta en una escala
    ya.add(l[k].c); l[k] = { ...l[k], m: o.m, deg: null, fuera: true };
  }
  return l;
}
