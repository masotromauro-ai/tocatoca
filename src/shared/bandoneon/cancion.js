// Canciones para aprender tocando: una melodía en el tiempo convertida a botones del bandoneón, y la cuenta de «a tiempo» del modo Ritmo.
// Lógica pura (sin pantalla): la usan la pestaña Canciones y la prueba `pruebas/cancion.mjs`. El modo «Espera» reutiliza el motor de `guiada.js`.
//
// Una canción: {id, titulo, autor, credito, tempo (negras por minuto), compas:[2,4], mano:"L"|"R", notas:[{t, d, midi, boton?, fuelle?}]}
//   t y d van en TIEMPOS (la negra vale 1; una corchea, 0,5; una semicorchea, 0,25). Las ligaduras ya vienen sumadas en una sola nota.
//   nom es opcional: cómo se escribe la nota en la partitura («Mib», «Fa#»); si falta se usa la ortografía por defecto del sitio.
//   dedo es opcional: la digitación sugerida («2», o «1/2» si vale uno u otro); se muestra sobre el botón y en la barra.
//   izq es opcional (dosmanos-1, 27-dic-2026): lo que toca la mano izquierda, en una canción A DOS MANOS; ahí `notas` es la derecha y cada mano puede llevar acordes. Se prepara con dosmanos.js.
//   boton / fuelle son opcionales: si el profesor los fija se respetan; si no, `preparar` elige el botón y el fuelle que menos mueven la mano.
// Una canción preparada: lo mismo pero cada nota lleva {id (el botón), fuelle, oks (los que suenan igual), lat (nombre de la nota para el color), sub}.

import { contexto, nota, nombreOct } from "./guiada.js";
import { BTN_SIZE } from "./layouts.js";
import { ajustarContexto } from "./afinacion.js";

export const FUELLES = ["abre", "cierra"];
const MANOS = ["L", "R"];

// Problemas de una canción escrita a mano (lista vacía = está bien)
export function validar(c) {
  const mal = [];
  if (!c || typeof c !== "object") return ["no es una canción"];
  if (!c.id || !c.titulo) mal.push("falta el id o el título");
  if (!(c.tempo > 20 && c.tempo < 300)) mal.push("el tempo no es creíble");
  if (!MANOS.includes(c.mano)) mal.push("la mano tiene que ser L o R");
  if (c.partes !== undefined && (!Array.isArray(c.partes) || c.partes.length > 40 || c.partes.some((p) => !p || typeof p.nombre !== "string" || !p.nombre || p.nombre.length > 40 || !Number.isFinite(p.t) || p.t < 0))) mal.push("las partes están mal escritas");
  if (!Array.isArray(c.notas) || !c.notas.length) { mal.push("no tiene notas"); return mal; }
  if (c.izq !== undefined && !Array.isArray(c.izq)) { mal.push("la mano izquierda está mal escrita"); return mal; }
  const dos = !!(c.izq && c.izq.length); let fin = -Infinity;
  if (dos) c.izq.forEach((n, i) => { if (!Number.isFinite(n.t) || n.t < 0 || !Number.isFinite(n.d) || n.d <= 0 || !Number.isInteger(n.midi) || n.midi < 24 || n.midi > 108 || (n.fuelle && !FUELLES.includes(n.fuelle))) mal.push(`izquierda, nota ${i + 1}: mal escrita`); });
  c.notas.forEach((n, i) => {
    if (!Number.isFinite(n.t) || !Number.isFinite(n.d) || n.d <= 0) mal.push(`nota ${i + 1}: tiempo o duración inválidos`);
    else if (!dos && n.t < fin - 1e-9) mal.push(`nota ${i + 1}: empieza antes de que termine la anterior (una sola voz)`);
    if (!Number.isInteger(n.midi) || n.midi < 24 || n.midi > 108) mal.push(`nota ${i + 1}: altura inválida`);
    if (n.fuelle && !FUELLES.includes(n.fuelle)) mal.push(`nota ${i + 1}: fuelle inválido`);
    fin = Math.max(fin, n.t + n.d);
  });
  return mal;
}

// El fuelle no es infinito (fuelle-1, 9-dic-2026, Mauro: «revisá el cambio entre apertura y cierre; si hay algún criterio para pasar, buscá uno»).
// Criterios para elegir el fuelle de cada nota, además de «que la mano se mueva poco»:
//  1. NO SE PUEDE SEGUIR ABRIENDO (o cerrando) sin parar: pasados FUELLE_COMODO segundos en una dirección cada segundo cuesta cada vez más, y pasados FUELLE_MAXIMO
//     casi no se admite (el aire se acaba). Antes se elegía sólo por distancia: «La Cumparsita» salía 26 s seguidos abriendo, lo que ningún fuelle aguanta.
//  2. Cambiar de dirección es más fácil en una pausa (más larga, mejor) y, si no la hay, EN EL PRIMER TIEMPO del compás (el cambio de fuelle se oye como un
//     acento: se cae en el tiempo fuerte); a contratiempo, en medio de una frase, es lo más caro.
// Los tres números son una estimación para tango a tempo de estudio: el profesor los ajusta aquí (y el banco los compara).
export const FUELLE_COMODO = 3, FUELLE_MAXIMO = 5;   // segundos seguidos en una misma dirección (fuelle-3, 22-dic-2026, Mauro: «están muy distanciados… por lo menos tendrían que reducirse a la mitad»: antes 6 y 10)
export const costoCambio = (gap, enTiempoFuerte) => (gap >= 1 ? 1 : gap >= 0.5 ? 3 : enTiempoFuerte ? 3 : 8);
export const penaCorrida = (seg) => Math.max(0, seg - FUELLE_COMODO) * 0.8 + Math.max(0, seg - FUELLE_MAXIMO) * 40;

// Elige botón y fuelle para cada nota: el camino que menos mueve la mano y mejor reparte el fuelle (criterios arriba).
// `opciones.soloFuelle` = "abre" | "cierra": todas las notas con ese fuelle (para estudiar sólo abriendo o sólo cerrando; si la mano no tiene alguna nota así, vuelve en `falta`).
// `opciones.fijos` = {índice de nota: "abre"|"cierra"}: el fuelle que alguien fijó a mano (fuelle-2, 10-dic-2026: «que sean editables… o quebrar el momento de cambio»); manda sobre la elección automática
// (una nota con `fuelle` escrito en la canción manda sobre todo). `opciones.afinacion` = el registro de afinación real del bandoneón (afinacion.js): con él, cada tecla registrada suena lo que de verdad suena.
// Devuelve {prep} o {falta:[índices de notas que la mano no tiene]}.
export function preparar(c, leftBtns, rightBtns, opciones = {}) {
  const mano = c.mano, ctxs = { abre: ajustarContexto(contexto(leftBtns, rightBtns, "abre"), opciones.afinacion), cierra: ajustarContexto(contexto(leftBtns, rightBtns, "cierra"), opciones.afinacion) };
  const fijos = opciones.fijos || {};
  const fuelles = opciones.soloFuelle && FUELLES.includes(opciones.soloFuelle) ? [opciones.soloFuelle] : FUELLES;
  const cand = c.notas.map((n, i) => {
    const out = [], fijo = n.fuelle || (FUELLES.includes(fijos[i]) ? fijos[i] : null);
    for (const f of fuelles) {
      if (fijo && fijo !== f) continue;
      for (const it of ctxs[f].items[mano]) if (it.midi === n.midi && (!n.boton || it.b.id === n.boton)) out.push({ it, f });
    }
    return out;
  });
  const falta = cand.map((x, i) => (x.length ? -1 : i)).filter((i) => i >= 0);
  if (falta.length) return { falta };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / BTN_SIZE;
  const porTiempo = 60 / c.tempo, porCompas = Array.isArray(c.compas) && c.compas[0] > 0 && c.compas[1] > 0 ? (c.compas[0] * 4) / c.compas[1] : 0;
  const fuerte = (t) => porCompas > 0 && Math.abs(t / porCompas - Math.round(t / porCompas)) * porCompas < 1e-6;
  // Estado: (candidato, cuánto lleva el fuelle en la misma dirección, en cuartos de tiempo). Es un camino mínimo por capas.
  let capa = new Map(cand[0].map((_, j) => [j + "|" + Math.min(Math.round(c.notas[0].d * 4), 4 * 40), { costo: 0, ant: null }]));   // la corrida cuenta desde que empieza hasta que TERMINA la nota actual (fuelle-3: antes no sumaba la última nota y una corrida salía más larga de lo que decía)
  const capas = [capa];
  for (let i = 1; i < cand.length; i++) {
    const paso = c.notas[i].t - c.notas[i - 1].t, gap = paso - c.notas[i - 1].d, nueva = new Map();
    cand[i].forEach((cur, k) => {
      for (const [clave, est] of capa) {
        const [j, r] = clave.split("|").map(Number), prev = cand[i - 1][j];
        let costo = est.costo + dist(prev.it.b, cur.it.b), run;
        if (prev.f !== cur.f) { costo += costoCambio(gap, fuerte(c.notas[i].t)); run = Math.round(c.notas[i].d * 4); }
        else { run = r + Math.round((paso + c.notas[i].d - c.notas[i - 1].d) * 4); costo += penaCorrida(run / 4 * porTiempo) - penaCorrida(r / 4 * porTiempo); }
        const nk = k + "|" + Math.min(run, 4 * 40);
        const viejo = nueva.get(nk);
        if (!viejo || costo < viejo.costo) nueva.set(nk, { costo, ant: clave });
      }
    });
    capa = nueva; capas.push(capa);
  }
  let clave = null, mejor = Infinity;
  for (const [k, e] of capa) if (e.costo < mejor) { mejor = e.costo; clave = k; }
  const elegidas = new Array(cand.length);
  for (let i = cand.length - 1; i >= 0; i--) { elegidas[i] = cand[i][Number(clave.split("|")[0])]; clave = capas[i].get(clave).ant; }
  const notas = c.notas.map((n, i) => {
    const { it, f } = elegidas[i], x = nota(ctxs[f], mano, it, {});
    return { ...x, t: n.t, d: n.d, fuelle: f, lat: f === "abre" ? it.b.abre : it.b.cierra, sub: n.nom ? n.nom + it.oct : nombreOct(it), ...(n.dedo ? { dedo: n.dedo } : {}) };
  });
  const fin = Math.max(...notas.map((n) => n.t + n.d));
  return { prep: { ...c, notas, fin, cambios: notas.filter((n, i) => i && n.fuelle !== notas[i - 1].fuelle).length, corridaMax: corridaMaxima(notas, c.tempo) } };
}

/** La corrida más larga, en segundos, que el fuelle sigue en la misma dirección. */
export function corridaMaxima(notas, tempo) {
  let max = 0, ini = 0;
  for (let i = 1; i <= notas.length; i++) {
    if (i === notas.length || notas[i].fuelle !== notas[i - 1].fuelle) { max = Math.max(max, (notas[i - 1].t + notas[i - 1].d - notas[ini].t) * 60 / tempo); ini = i; }
  }
  return Math.round(max * 10) / 10;
}

// ─── Partes (tandas, estrofas) de una canción ───
// c.partes = [{nombre, t}]: dónde empieza cada una (en tiempos). Se practica una parte sola o la canción entera; los botones y el fuelle se eligen sobre la canción ENTERA
// (así una parte se toca igual que dentro de la canción) y la parte se recorta después.
const r4 = (x) => Math.round(x * 10000) / 10000;
/** Las partes de una canción como [{nombre, desde, hasta}] (hasta = donde empieza la siguiente). Vacío si no hay al menos dos con notas. */
export function partesDe(c) {
  const ps = Array.isArray(c && c.partes) ? c.partes.filter((p) => p && typeof p.nombre === "string" && Number.isFinite(p.t) && p.t >= 0).sort((a, b) => a.t - b.t) : [];
  if (!ps.length || !Array.isArray(c.notas)) return [];
  if (ps[0].t > 1e-6) ps.unshift({ nombre: "Comienzo", t: 0 });
  const out = ps.map((p, i) => ({ nombre: p.nombre, desde: p.t, hasta: i + 1 < ps.length ? ps[i + 1].t : Infinity }))
    .filter((p) => c.notas.some((n) => n.t >= p.desde - 1e-6 && n.t < p.hasta - 1e-6));
  return out.length >= 2 ? out : [];
}
/** Una canción preparada, recortada a una parte (los tiempos vuelven a empezar en cero). Null si la parte no tiene notas. */
export function tramo(prep, p) {
  const notas = prep.notas.filter((n) => n.t >= p.desde - 1e-6 && n.t < p.hasta - 1e-6).map((n) => ({ ...n, t: r4(n.t - p.desde) }));
  if (!notas.length) return null;
  const corta = (l) => l.filter((n) => n.t >= p.desde - 1e-6 && n.t < p.hasta - 1e-6).map((n) => ({ ...n, t: r4(n.t - p.desde) }));
  if (prep.eventos) {   // a dos manos: la otra mano y el fuelle se recortan igual
    const otras = corta(prep.otras), eventos = corta(prep.eventos);
    return { ...prep, titulo: `${prep.titulo} · ${p.nombre}`, desde: (prep.desde || 0) + p.desde, notas, otras, eventos, fin: Math.max(...[...notas, ...otras].map((n) => n.t + n.d)), cambios: eventos.filter((n, i) => i && n.fuelle !== eventos[i - 1].fuelle).length };
  }
  return { ...prep, titulo: `${prep.titulo} · ${p.nombre}`, desde: (prep.desde || 0) + p.desde, notas, fin: Math.max(...notas.map((n) => n.t + n.d)), cambios: notas.filter((n, i) => i && n.fuelle !== notas[i - 1].fuelle).length };
}

// El fuelle que hay que tener en el tiempo bt: el de la nota que suena o la que viene (en una pausa ya se ve el del próximo)
export function fuelleEn(prep, bt) {
  const l = prep.eventos || prep.notas, n = l.find((x) => x.t + x.d > bt + 1e-9) || l[l.length - 1];
  return n.fuelle;
}

/** El próximo cambio de dirección del fuelle después del tiempo bt: {t, a} (cuándo y a qué dirección) o null si no hay más. Es lo que avisa el cartel grande antes de que cambie. */
export function proximoCambio(prep, bt) {
  const actual = fuelleEn(prep, bt), n = (prep.eventos || prep.notas).find((x) => x.t > bt + 1e-9 && x.fuelle !== actual);
  return n ? { t: n.t, a: n.fuelle } : null;
}

// ─── Modo Espera: el motor de la Práctica guiada, un paso por nota (o por acorde: lo que arranca junto) ───
const pasosDe = (notas) => notas.reduce((o, n) => { const u = o[o.length - 1]; if (u && Math.abs(u.t - n.t) < 1e-6) u.notas.push(n); else o.push({ t: n.t, notas: [n] }); return o; }, []);
export const ejercicioDeCancion = (prep) => ({
  id: prep.id, titulo: prep.titulo, detalle: "Esperamos a que toques cada botón", mano: prep.mano, fuelle: prep.notas[0].fuelle,
  pasos: pasosDe(prep.notas),
});

// ─── Modo Ritmo: a tiempo, casi, perdida ───
// res[i]: 0 pendiente · 1 a tiempo · 2 casi · 3 perdida. Las ventanas van en milisegundos.
export const VENTANAS = { tiempo: 150, casi: 300 };
export const ritmoInicial = (prep) => ({ res: prep.notas.map(() => 0), errores: 0 });

// Un toque en el botón «id» cuando la canción va por el tiempo bt. msTiempo = milisegundos que dura un tiempo a la velocidad de ahora.
// Devuelve el estado nuevo y qué pasó: "tiempo", "casi" (acierto), "mal" (botón equivocado con una nota esperando) o "nada" (toque suelto, no cuenta).
export function ritmoToque(prep, st, id, bt, msTiempo, vent = VENTANAS) {
  const ms = (i) => Math.abs(bt - prep.notas[i].t) * msTiempo;
  let mejor = -1;
  prep.notas.forEach((n, i) => { if (st.res[i] === 0 && n.oks.includes(id) && ms(i) <= vent.casi && (mejor < 0 || ms(i) < ms(mejor))) mejor = i; });
  if (mejor >= 0) {
    const tipo = ms(mejor) <= vent.tiempo ? "tiempo" : "casi", res = st.res.slice();
    res[mejor] = tipo === "tiempo" ? 1 : 2;
    return { st: { ...st, res }, res: tipo, idx: mejor };
  }
  let espera = -1; prep.notas.forEach((n, i) => { if (st.res[i] === 0 && ms(i) <= vent.casi && (espera < 0 || ms(i) < ms(espera))) espera = i; });
  return espera >= 0 ? { st: { ...st, errores: st.errores + 1, donde: [...(st.donde || []), espera] }, res: "mal", idx: -1 } : { st, res: "nada", idx: -1 };
}

// Las notas que ya pasaron sin que nadie las toque quedan perdidas
export function ritmoAvanza(prep, st, bt, msTiempo, vent = VENTANAS) {
  const perdidas = [];
  prep.notas.forEach((n, i) => { if (st.res[i] === 0 && (bt - n.t) * msTiempo > vent.casi) perdidas.push(i); });
  if (!perdidas.length) return { st, perdidas };
  const res = st.res.slice(); perdidas.forEach((i) => { res[i] = 3; });
  return { st: { ...st, res }, perdidas };
}

export const ritmoTerminado = (st) => st.res.every((r) => r !== 0);

export function ritmoResumen(st) {
  const n = st.res.length, aTiempo = st.res.filter((r) => r === 1).length, casi = st.res.filter((r) => r === 2).length, perdidas = st.res.filter((r) => r === 3).length;
  const pct = n ? (aTiempo + casi) / n : 0;
  return { total: n, aTiempo, casi, perdidas, errores: st.errores, pct, estrellas: pct >= 0.95 ? 3 : pct >= 0.8 ? 2 : pct >= 0.5 ? 1 : 0 };
}

// La velocidad de la próxima vuelta (1 = tempo de la partitura): sube 10 puntos si salió bien, baja 10 si costó mucho
export const VEL_MIN = 0.25, VEL_MAX = 1.25;
export function velocidadSiguiente(vel, pct) {
  const v = pct >= 0.9 ? vel + 0.1 : pct < 0.6 ? vel - 0.1 : vel;
  return Math.min(VEL_MAX, Math.max(VEL_MIN, Math.round(v * 20) / 20));
}

// ─── Calibrar el retraso: toques contra un metrónomo que sólo se ve ───
// Cada toque se compara con el tiempo del metrónomo más cercano; la mediana es lo que hay que restarle a todos los toques.
export function retrasoMedido(diferenciasMs) {
  const d = diferenciasMs.filter(Number.isFinite).sort((a, b) => a - b);
  if (d.length < 4) return null;
  const m = d.length % 2 ? d[(d.length - 1) / 2] : (d[d.length / 2 - 1] + d[d.length / 2]) / 2;
  return Math.max(-100, Math.min(300, Math.round(m)));
}
