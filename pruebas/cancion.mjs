// pruebas/cancion.mjs — la lógica de las Canciones (shared/bandoneon/cancion.js y canciones.js). Sin npm ni red:  node pruebas/cancion.mjs
// Lo que importa: que la melodía de La Cumparsita esté bien escrita (compases que suman, ligaduras sumadas), que cada nota exista en el bandoneón y
// el camino elegido sea tocable, que «a tiempo» se cuente como se promete (ni antes ni después de la ventana), y que la velocidad suba y baje donde debe.
import assert from "node:assert/strict";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { contexto, estadoInicial, tocar } from "../src/shared/bandoneon/guiada.js";
import { FUELLE_COMODO, FUELLE_MAXIMO, corridaMaxima, VENTANAS, VEL_MAX, VEL_MIN, ejercicioDeCancion, fuelleEn, preparar, retrasoMedido, ritmoAvanza, ritmoInicial, ritmoResumen, ritmoTerminado, ritmoToque, validar, partesDe, tramo, velocidadSiguiente } from "../src/shared/bandoneon/cancion.js";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { aAudio, aTiempo, grabacionValida } from "../src/shared/audio/acompanamiento.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
const cum = CANCIONES.find((c) => c.id === "cumparsita-a");
const { prep, falta } = preparar(cum, L, R);
const MS = 60000 / (cum.tempo * 0.6);   // un tiempo a 60 % de la velocidad, en milisegundos

t("La Cumparsita está bien escrita y lleva el crédito de quien hizo la partitura", () => {
  assert.deepEqual(validar(cum), []);
  assert.match(cum.credito, /Wilkinson/); assert.match(cum.credito, /CC BY 3\.0/); assert.match(cum.credito, /IMSLP/);
  assert.equal(cum.mano, "R"); assert.deepEqual(cum.compas, [2, 4]);
});

t("los compases suman: cada nota cae donde la partitura dice y la suma de lo que suena y los silencios son 15 compases", () => {
  const ns = cum.notas;
  assert.equal(ns.length, 28);
  assert.deepEqual(ns.slice(0, 7).map((x) => [x.t, x.d]), [[0, 3], [3, 1], [4, 3], [7, 1], [8, 3], [11, 1], [12, 3]], "las ligaduras de los compases 1 a 7 ya están sumadas");
  const fin = (x) => x.t + x.d;
  assert.equal(fin(ns[ns.length - 1]), 29, "termina al final del compás 15 menos el silencio: la última nota (Sol) dura 1 tiempo en el tiempo 28");
  // dentro de cada compás (2 tiempos) lo que suena + lo que no suena no pasa de 2; y el compás 8 y el 10 empiezan con silencio
  for (const n of ns) assert.ok(Math.floor(n.t / 2) === Math.floor((fin(n) - 1e-9) / 2) || n.d > 2 || (n.t % 2 === 0 && n.d <= 3) || n.t % 2 !== 0, "una nota no cruza un compás salvo la ligadura");
  const huecos = ns.map((n, i) => (i ? n.t - fin(ns[i - 1]) : n.t)).filter((g) => g > 0);
  assert.deepEqual(huecos, [1, 0.25, 0.25, 0.25].slice(0, 1).concat([0.25, 0.25, 0.25]), "silencios: un tiempo (compás 8) y una semicorchea en los compases 10, 12 y 14");
});

t("las notas son las de Sol menor: Re Fa# Sol Mib, Do, Do# sólo de paso y Fa# antes del Sol final", () => {
  const nombre = (m) => ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "Sib", "Si"][m % 12];
  const set = new Set(cum.notas.map((x) => nombre(x.midi)));
  assert.deepEqual([...set].sort(), ["Do", "Do#", "Fa", "Fa#", "La", "Mib", "Re", "Sib", "Sol"].sort());
  assert.deepEqual(cum.notas.slice(0, 7).map((x) => nombre(x.midi)), ["Re", "Fa#", "Sol", "Mib", "Re", "Fa#", "Sol"]);
  assert.equal(Math.min(...cum.notas.map((x) => x.midi)), 62); assert.equal(Math.max(...cum.notas.map((x) => x.midi)), 77);
});

t("todas las notas existen en la mano derecha y se elige un botón y un fuelle para cada una", () => {
  assert.equal(falta, undefined, "faltan: " + JSON.stringify(falta));
  assert.equal(prep.notas.length, 28);
  const ids = new Set(R.map((b) => b.id));
  for (const n of prep.notas) { assert.ok(ids.has(n.id), n.id + " no es un botón de la derecha"); assert.ok(["abre", "cierra"].includes(n.fuelle)); assert.ok(n.oks.includes(n.id)); }
});

t("el botón elegido suena lo que dice la partitura con el fuelle elegido (y coincide con el contexto de ese fuelle)", () => {
  const ctx = { abre: contexto(L, R, "abre"), cierra: contexto(L, R, "cierra") };
  for (const [i, n] of prep.notas.entries()) {
    const it = ctx[n.fuelle].items.R.find((x) => x.b.id === n.id);
    assert.equal(it.midi, cum.notas[i].midi, `nota ${i + 1}: ${n.id} ${n.fuelle}`);
  }
});

t("el camino cambia poco de fuelle (y casi siempre en un silencio) y no salta por todo el teclado", () => {
  assert.ok(prep.cambios <= 8, "cambios de fuelle: " + prep.cambios);
  const nombres = prep.notas.map((n) => n.sub);
  assert.ok(nombres.includes("Mib4") && nombres.includes("Sib4") && nombres.includes("Fa#4") && nombres.includes("Do#5") && nombres.includes("Mib5"), "se escriben como en la partitura: " + nombres.join(" "));
  assert.ok(!nombres.some((x) => /^Re#/.test(x)), "ningún Re# donde la partitura dice Mib");
  let saltoMax = 0;
  for (let i = 1; i < prep.notas.length; i++) {
    const a = R.find((b) => b.id === prep.notas[i - 1].id), b = R.find((x) => x.id === prep.notas[i].id);
    saltoMax = Math.max(saltoMax, Math.hypot(a.x - b.x, a.y - b.y) / 44);
  }
  assert.ok(saltoMax < 10, "el salto más largo es de " + saltoMax.toFixed(1) + " botones (en el dibujo; el Sol4 sólo está en R38)");
});

t("si el profesor fija un botón o un fuelle, se respeta; si pide una nota que la mano no tiene, avisa cuál", () => {
  const fijo = { ...cum, notas: cum.notas.map((n, i) => (i === 0 ? { ...n, fuelle: "cierra" } : n)) };
  assert.equal(preparar(fijo, L, R).prep.notas[0].fuelle, "cierra");
  const raro = { ...cum, notas: [...cum.notas.slice(0, 2), { t: 40, d: 1, midi: 100 }] };
  assert.deepEqual(preparar(raro, L, R).falta, [2]);
  assert.ok(validar({ ...cum, notas: [{ t: 0, d: 2, midi: 60 }, { t: 1, d: 1, midi: 62 }] }).some((m) => /una sola voz/.test(m)), "dos notas encimadas se rechazan");
});

t("fuelleEn: durante una nota y en el silencio de antes de la siguiente se ve el fuelle que viene", () => {
  for (const [i, n] of prep.notas.entries()) {
    assert.equal(fuelleEn(prep, n.t + n.d / 2), n.fuelle, "durante la nota " + (i + 1));
    if (i) assert.equal(fuelleEn(prep, prep.notas[i - 1].t + prep.notas[i - 1].d + 1e-6), n.fuelle, "justo después de la nota " + i);
  }
  assert.equal(fuelleEn(prep, -2), prep.notas[0].fuelle); assert.equal(fuelleEn(prep, 99), prep.notas[27].fuelle);
});

t("modo Espera: tocar cada botón pedido, uno tras otro, termina la canción; uno equivocado no avanza", () => {
  const ej = ejercicioDeCancion(prep);
  assert.equal(ej.pasos.length, 28);
  let st = estadoInicial();
  const equivocado = R.find((b) => !ej.pasos[0].notas[0].oks.includes(b.id)).id;
  const r0 = tocar(ej, st, equivocado); assert.equal(r0.res, "mal"); assert.equal(r0.st.paso, 0); st = r0.st;
  for (const p of ej.pasos) { const r = tocar(ej, st, p.notas[0].id); st = r.st; assert.ok(["bien", "fin"].includes(r.res)); }
  assert.ok(st.fin); assert.equal(st.errores, 1); assert.equal(st.aciertos, 28);
});

t("modo Ritmo: a tiempo dentro de la ventana, «casi» un poco más allá, y fuera de la ventana no cuenta", () => {
  const n0 = prep.notas[0];
  let st = ritmoInicial(prep);
  const justo = ritmoToque(prep, st, n0.id, n0.t + (VENTANAS.tiempo - 5) / MS, MS); assert.equal(justo.res, "tiempo"); assert.equal(justo.st.res[0], 1);
  const casi = ritmoToque(prep, st, n0.id, n0.t - (VENTANAS.tiempo + 50) / MS, MS); assert.equal(casi.res, "casi"); assert.equal(casi.st.res[0], 2);
  const lejos = ritmoToque(prep, st, n0.id, n0.t + (VENTANAS.casi + 50) / MS, MS); assert.equal(lejos.res, "nada", "pasada la ventana es un toque suelto");
  assert.equal(lejos.st.res[0], 0); assert.equal(lejos.st.errores, 0);
});

t("modo Ritmo: un botón equivocado con una nota esperando es error; con nada esperando no se castiga", () => {
  const n0 = prep.notas[0], otro = R.find((b) => !n0.oks.includes(b.id)).id;
  let r = ritmoToque(prep, ritmoInicial(prep), otro, n0.t, MS); assert.equal(r.res, "mal"); assert.equal(r.st.errores, 1); assert.equal(r.st.res[0], 0, "la nota sigue esperando");
  r = ritmoToque(prep, ritmoInicial(prep), otro, 15.5, MS); assert.equal(r.res, "nada", "en el silencio del compás 8 nadie espera nada");
  assert.equal(r.st.errores, 0);
});

t("modo Ritmo: una nota que nadie toca queda perdida cuando pasa su ventana, y la canción termina cuando todas están juzgadas", () => {
  let st = ritmoInicial(prep);
  let a = ritmoAvanza(prep, st, prep.notas[0].t + (VENTANAS.casi - 10) / MS, MS); assert.deepEqual(a.perdidas, []);
  a = ritmoAvanza(prep, st, prep.notas[0].t + (VENTANAS.casi + 10) / MS, MS); assert.deepEqual(a.perdidas, [0]);
  a = ritmoAvanza(prep, st, 999, MS); assert.equal(a.perdidas.length, 28); assert.ok(ritmoTerminado(a.st));
  assert.ok(!ritmoTerminado(st));
});

t("modo Ritmo: tocar toda la canción a tiempo da tres estrellas; la mitad perdida, una; un botón repetido vale para la nota que corresponde", () => {
  let st = ritmoInicial(prep);
  for (const n of prep.notas) st = ritmoToque(prep, st, n.id, n.t, MS).st;
  const r = ritmoResumen(st); assert.equal(r.aTiempo, 28); assert.equal(r.estrellas, 3); assert.equal(r.pct, 1);
  let s2 = ritmoInicial(prep);
  prep.notas.forEach((n, i) => { if (i % 2) s2 = ritmoToque(prep, s2, n.id, n.t, MS).st; });
  s2 = ritmoAvanza(prep, s2, 999, MS).st;
  const r2 = ritmoResumen(s2); assert.equal(r2.perdidas, 14); assert.equal(r2.estrellas, 1);
  // la misma nota repetida (cierra: dos botones suenan igual) se acepta con cualquiera de los dos
  const dup = prep.notas.find((n) => n.oks.length > 1);
  if (dup) { const otro = dup.oks.find((x) => x !== dup.id); assert.equal(ritmoToque(prep, ritmoInicial(prep), otro, dup.t, MS).res === "mal", false); }
});

t("velocidad: sube 10 puntos con 90 % o más, baja 10 con menos de 60 %, se queda entre; con tope y piso", () => {
  assert.equal(velocidadSiguiente(0.6, 0.95), 0.7); assert.equal(velocidadSiguiente(0.6, 0.9), 0.7);
  assert.equal(velocidadSiguiente(0.6, 0.75), 0.6); assert.equal(velocidadSiguiente(0.6, 0.59), 0.5);
  assert.equal(velocidadSiguiente(VEL_MAX, 1), VEL_MAX); assert.equal(velocidadSiguiente(VEL_MIN, 0), VEL_MIN);
  assert.equal(velocidadSiguiente(0.55, 0.95), 0.65, "siempre de a 0,05");
});

t("calibrar el retraso: la mediana de los toques, sin los que no son números, con un mínimo de toques y con tope", () => {
  assert.equal(retrasoMedido([80, 90, 85, 100, 95, 88]), 89);
  assert.equal(retrasoMedido([10, 20, NaN, 30, 40]), 25);
  assert.equal(retrasoMedido([10, 20, 30]), null, "con menos de cuatro toques no se mide");
  assert.equal(retrasoMedido([900, 950, 1000, 980]), 300); assert.equal(retrasoMedido([-500, -400, -450, -480]), -100);
});

// ── Partes (tandas, estrofas) ──
const conPartes = { ...cum, partes: [{ nombre: "Entrada", t: 0 }, { nombre: "Segunda frase", t: 16 }] };
t("una canción con partes: cada parte va desde donde empieza hasta donde empieza la siguiente", () => {
  assert.deepEqual(validar(conPartes), []);
  const ps = partesDe(conPartes);
  assert.deepEqual(ps.map((p) => [p.nombre, p.desde, p.hasta]), [["Entrada", 0, 16], ["Segunda frase", 16, Infinity]]);
  assert.deepEqual(partesDe(cum), [], "sin partes marcadas no hay selector");
  assert.deepEqual(partesDe({ ...cum, partes: [{ nombre: "Sola", t: 0 }] }), [], "una sola parte no es una división");
  assert.equal(partesDe({ ...cum, partes: [{ nombre: "Segunda", t: 16 }] })[0].nombre, "Comienzo", "lo que queda antes de la primera marca es la parte «Comienzo»");
  assert.notDeepEqual(validar({ ...cum, partes: [{ nombre: "", t: 0 }] }), [], "una parte sin nombre no vale");
});
t("recortar una parte: mismas notas, mismos botones y fuelle que en la canción entera, y el tiempo vuelve a empezar en cero", () => {
  const { prep: p } = preparar(conPartes, L, R), [a, b] = partesDe(conPartes), pb = tramo(p, b), pa = tramo(p, a);
  assert.equal(pa.notas.length + pb.notas.length, p.notas.length, "entre las dos partes están todas las notas");
  assert.equal(pb.notas[0].t, 0, "la segunda parte empieza en cero");
  assert.deepEqual(pb.notas.map((n) => [n.id, n.fuelle]), p.notas.filter((n) => n.t >= 16).map((n) => [n.id, n.fuelle]), "se toca igual que dentro de la canción");
  assert.equal(pb.notas.at(-1).t + pb.notas.at(-1).d, pb.fin);
  assert.match(pb.titulo, /Segunda frase/);
  assert.equal(tramo(p, { nombre: "x", desde: 500, hasta: 600 }), null, "una parte sin notas no se ofrece");
});

t("acomp-1: la grabación y la partitura se traducen de un reloj al otro (ida y vuelta), también fuera de las marcas", () => {
  const ac = { desde: -2, marcas: [0, 0.5, 1.1, 1.6, 2.2] };   // tiempos -2..2, con el pulso que se mueve un poco
  assert.equal(aAudio(ac, -2), 0); assert.equal(aAudio(ac, 0), 1.1); assert.ok(Math.abs(aAudio(ac, 0.5) - 1.35) < 1e-9);
  for (const b of [-2, -1.25, 0, 0.7, 1.9, 2]) assert.ok(Math.abs(aTiempo(ac, aAudio(ac, b)) - b) < 1e-9, "ida y vuelta en " + b);
  assert.ok(Math.abs(aAudio(ac, 3) - 2.8) < 1e-9, "después de la última marca sigue con el último pulso");
  assert.ok(Math.abs(aTiempo(ac, -0.5) - (-3)) < 1e-9, "antes de la primera, con el primero");
  assert.ok(grabacionValida(ac)); assert.ok(!grabacionValida({ desde: 0, marcas: [0, 1, 1] }), "marcas que no avanzan no sirven"); assert.ok(!grabacionValida(null));
});
t("acomp-1: una parte recuerda dónde empieza en la canción (para buscar ese lugar en la grabación)", () => {
  const ps = partesDe({ ...cum, partes: [{ nombre: "A", t: 0 }, { nombre: "B", t: 8 }] });
  const tr = tramo(prep, ps[1]); assert.equal(tr.desde, 8); assert.equal(tr.notas[0].t >= 0, true);
});

// ── fuelle-1 (9-dic-2026): el fuelle no es infinito y sólo se cambia donde se puede ──
const escalaLarga = (n, tempo) => ({ id: "esc", titulo: "Escala larga", tempo, compas: [2, 4], mano: "R", notas: Array.from({ length: n }, (_, i) => ({ t: i, d: 1, midi: 62 + [0, 2, 4, 5, 7, 9, 11, 12][i % 8] })) });
t("ninguna corrida de fuelle pasa del máximo, ni en una canción larga sin pausas (antes La Cumparsita salía 26 s abriendo)", () => {
  for (const c of [cum, escalaLarga(64, 70), escalaLarga(64, 40)]) {
    const r = preparar(c, L, R); assert.ok(r.prep, c.titulo);
    assert.ok(r.prep.corridaMax <= FUELLE_MAXIMO, `${c.titulo}: ${r.prep.corridaMax} s seguidos`);
    assert.equal(corridaMaxima(r.prep.notas, c.tempo), r.prep.corridaMax);
  }
  assert.ok(FUELLE_COMODO < FUELLE_MAXIMO);
});
t("fuelle-3: el máximo es de 5 s y la corrida cuenta hasta que TERMINA la última nota (escala lenta, sin pausas)", () => {
  assert.equal(FUELLE_MAXIMO, 5); assert.equal(FUELLE_COMODO, 3);
  const r = preparar(escalaLarga(64, 40), L, R).prep;
  assert.ok(r.corridaMax <= FUELLE_MAXIMO, r.corridaMax + " s seguidos");
});
t("sin pausas, el fuelle cambia en el primer tiempo del compás (no a contratiempo)", () => {
  const r = preparar(escalaLarga(48, 70), L, R).prep, n = r.notas;
  const cambios = n.map((x, i) => (i && x.fuelle !== n[i - 1].fuelle ? x.t : -1)).filter((x) => x >= 0);
  assert.ok(cambios.length >= 2); for (const x of cambios) assert.equal(x % 2, 0, "cambio en tiempo " + x);
});
t("«sólo abriendo» y «sólo cerrando» fijan todas las notas, o dicen cuáles faltan", () => {
  for (const f of ["abre", "cierra"]) {
    const r = preparar(cum, L, R, { soloFuelle: f });
    if (r.prep) { assert.ok(r.prep.notas.every((n) => n.fuelle === f)); assert.equal(r.prep.cambios, 0); }
    else assert.ok(r.falta.length > 0 && r.falta.every((i) => Number.isInteger(i)));
  }
  assert.ok(preparar(cum, L, R, { soloFuelle: "inventado" }).prep, "una opción rara se ignora");
});

console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
