// compases.js (compases-1, 28-dic-2026, Mariano: «siempre importante repetir pasajes difíciles»; «lo difícil es el pasaje, no la nota»; Mauro: «los compases difíciles se puedan sacar
// después de la primera prueba en ritmo… y proponer la repetición de esos compases»). Pura: qué compases tiene una canción, cuáles costaron en una vuelta de Ritmo y cuándo un tramo ya sale. Banco: pruebas/compases.mjs.
// Los compases se cuentan desde 1 y desde el principio de la canción ENTERA (aunque se practique una parte: prep.desde dice dónde empieza).
const E = 1e-6;
/** Cuánto dura un compás, en tiempos (la negra vale 1). */
export const largoCompas = (compas) => (Array.isArray(compas) && compas[0] > 0 && compas[1] > 0 ? (compas[0] * 4) / compas[1] : 4);
export const compasDe = (compas, t) => 1 + Math.floor(t / largoCompas(compas) + E);
/** El último compás con una nota. */
export const cuantosCompases = (c) => Math.max(1, ...[...(c.notas || []), ...(c.izq || [])].map((n) => compasDe(c.compas, n.t)));
export const TRAMO_MAX = 4;   // un tramo propuesto no pasa de cuatro compases: se repite entero en la memoria

/** El rango elegido, dentro de la canción y al derecho. Null si no hay rango. */
export function rangoValido(r, total) {
  if (!r || !Number.isInteger(r.desde) || !Number.isInteger(r.hasta)) return null;
  const a = Math.max(1, Math.min(total, r.desde)), b = Math.max(1, Math.min(total, r.hasta));
  return { desde: Math.min(a, b), hasta: Math.max(a, b) };
}
/** Ese rango, como una parte de la canción (lo que recorta `tramo` de cancion.js). */
export const parteDeCompases = (compas, { desde, hasta }) => { const l = largoCompas(compas); return { nombre: desde === hasta ? `compás ${desde}` : `compases ${desde} a ${hasta}`, desde: (desde - 1) * l, hasta: hasta * l }; };

/** Los compases para elegir en la pantalla: [{ n, notas, abre, cierra }] (con qué dirección del fuelle se toca cada uno). `prep` es la canción entera preparada. */
export function mapaCompases(prep, total) {
  const m = Array.from({ length: total }, (_, i) => ({ n: i + 1, notas: 0, abre: false, cierra: false }));
  for (const n of prep.notas) { const x = m[compasDe(prep.compas, n.t) - 1]; if (x) { x.notas++; x[n.fuelle] = true; } }
  return m;
}

/** Cuánto costó cada nota de una vuelta en Ritmo: perdida 1, «casi» hasta 0,3 (cuantos más «casi» haya en toda la vuelta, menos pesa cada uno: quien toca parejo pero un poco tarde no tiene un compás difícil) y cada botón equivocado 0,7 en la nota que se esperaba. */
export function costos(prep, rit) {
  const casi = rit.res.filter((r) => r === 2).length, bien = casi + rit.res.filter((r) => r === 1).length, pesa = bien ? 0.3 * (1 - casi / bien) : 0;
  const c = prep.notas.map((_, i) => (rit.res[i] === 3 ? 1 : rit.res[i] === 2 ? pesa : 0));
  for (const i of rit.donde || []) if (c[i] !== undefined) c[i] += 0.7;
  return c;
}
/** Qué costó: hasta dos tramos para repetir [{ desde, hasta, costo }], del más difícil al menos, y el pasaje que más falló { de, a, veces } (los nombres los pone la pantalla: son índices de prep.notas).
 *  Si no se tocó casi nada (menos de la mitad) no se deduce: no fue un compás, fue la velocidad. */
export function dificiles(prep, rit) {
  const c = costos(prep, rit), tocadas = rit.res.filter((r) => r === 1 || r === 2).length;
  if (!c.length || tocadas < c.length / 2) return { tramos: [], pasaje: null, lento: tocadas < c.length / 2 };
  const base = prep.desde || 0, por = new Map();
  const suma = (k, v) => por.set(k, (por.get(k) || 0) + v);
  const antes = (i) => { let j = i - 1; while (j >= 0 && prep.notas[j].t > prep.notas[i].t - E) j--; return j; };   // en un acorde, lo de antes es el momento anterior
  c.forEach((v, i) => {
    if (v <= 0) return;
    const n = compasDe(prep.compas, prep.notas[i].t + base), j = antes(i);
    suma(n, v);
    if (j >= 0 && v >= 0.6) { const m = compasDe(prep.compas, prep.notas[j].t + base); if (m === n - 1) suma(m, v * 0.01); }   // el pasaje empieza en el compás anterior: va junto
  });
  const pesados = [...por].filter(([, v]) => v >= 0.6), marcado = new Set(pesados.map(([n]) => n));
  for (const [n] of pesados) if (por.get(n - 1) > 0) marcado.add(n - 1);
  const tramos = [];
  for (const n of [...marcado].sort((a, b) => a - b)) {
    const u = tramos[tramos.length - 1];
    if (u && n === u.hasta + 1 && n - u.desde < TRAMO_MAX) { u.hasta = n; u.costo += por.get(n); } else tramos.push({ desde: n, hasta: n, costo: por.get(n) });
  }
  const pares = new Map();
  c.forEach((v, i) => { const j = antes(i); if (v < 0.6 || j < 0) return; const a = prep.notas[j], b = prep.notas[i], k = a.midi + ">" + b.midi, x = pares.get(k) || { de: j, a: i, veces: 0, costo: 0 }; x.veces++; x.costo += v; pares.set(k, x); });
  const p = [...pares.values()].sort((x, y) => y.costo - x.costo)[0];
  return { tramos: tramos.filter((t) => t.costo >= 0.6).sort((x, y) => y.costo - x.costo).slice(0, 2).map((t) => ({ ...t, costo: Math.round(t.costo * 100) / 100 })), pasaje: p ? { de: p.de, a: p.a, veces: p.veces } : null, lento: false };
}

/** ¿Salió limpia esta vuelta del tramo? En Ritmo: nada perdido y a lo sumo un botón equivocado; en Espera: sin errores. */
export const vueltaLimpia = (modo, r) => (modo === "ritmo" ? r.perdidas === 0 && r.errores <= 1 : modo === "espera" ? r.errores === 0 : false);
export const LIMPIAS = 2;   // con dos vueltas limpias seguidas, el tramo ya sale

// ─── Lo que queda en la cuenta: progreso/{uid}.cuestan.{canción} = { titulo, tramos, pasaje, vel, pct, en } (useCuestan.js). ───
/** Qué compases cubre lo que se practicó (la canción entera, una parte o un tramo). */
export function rangoDe(prep) {
  const b = prep.desde || 0, t = prep.notas.map((n) => n.t + b);
  return { desde: compasDe(prep.compas, Math.min(...t)), hasta: compasDe(prep.compas, Math.max(...t)) };
}
/** Suma una vuelta a lo anotado: lo que se acaba de practicar reemplaza a lo de antes en esos compases; lo de los demás queda. Hasta cuatro tramos. */
export function actualizarCosto(antes, { titulo, tramos, pasaje = null, rango, vel, pct, en }) {
  const a = antes || {}, nuevos = tramos.map(({ desde, hasta }) => ({ desde, hasta }));
  const quedan = (a.tramos || []).filter((t) => !(t.desde >= rango.desde && t.hasta <= rango.hasta) && !nuevos.some((n) => t.desde <= n.hasta && n.desde <= t.hasta)).map(({ desde, hasta }) => ({ desde, hasta }));
  const todos = [...nuevos, ...quedan].slice(0, TRAMO_MAX);
  return { titulo: String(titulo || "").slice(0, 120), tramos: todos, pasaje: todos.length ? pasaje || (quedan.length ? a.pasaje || null : null) : null, vel, pct: Math.round(pct * 100) / 100, en };
}
/** Lo anotado, de lo más reciente a lo más viejo, sin lo que esté mal formado. */
export function leerCuestan(d, max = 5) {
  return Object.entries(d && typeof d === "object" ? d : {}).filter(([, c]) => c && Number.isFinite(c.en) && Number.isFinite(c.vel) && Array.isArray(c.tramos))
    .map(([id, c]) => ({ ...c, id, tramos: c.tramos.filter((t) => t && Number.isInteger(t.desde) && Number.isInteger(t.hasta)) })).sort((x, y) => y.en - x.en).slice(0, max);
}
