// pruebas/afinacion.mjs — la afinación real del bandoneón (shared/bandoneon/afinacion.js) y el fuelle fijado a mano (preparar con `fijos`), con node a secas.
// Lo que cuida: que un registro del aparato no se crea a ciegas, que se distinga «afinado», «otra nota» y «desafinado», que la afinación general del instrumento no se tome por
// desafinación, que «ajustar» cambie de verdad qué botón toca cada nota y «ignorar» deje las melodías como están, y que el fuelle fijado se respete (o se diga que no se puede).
import assert from "node:assert/strict";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { contexto } from "../src/shared/bandoneon/guiada.js";
import { preparar, corridaMaxima } from "../src/shared/bandoneon/cancion.js";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { UMBRAL_CENTS, aceptadas, ajustarContexto, claveTecla, juzgar, limpiarRegistro, objetivosDe, objetivosTodos, resumen, teclasQueSuenan, vale } from "../src/shared/bandoneon/afinacion.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };
const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
const cum = CANCIONES.find((c) => c.id === "cumparsita-a");
const { prep } = preparar(cum, L, R);

t("un registro del aparato se limpia: sólo teclas con forma de tecla y números creíbles", () => {
  const r = limpiarRegistro({ "R5|abre": { midi: 60, cents: 12.34 }, "R5|cierra": { midi: 60, cents: 900 }, "X1|abre": { midi: 60, cents: 0 }, "R6|abre": { midi: 5, cents: 0 }, "R7|abre": "hola", "L2|cierra": { midi: 50 } });
  assert.deepEqual(Object.keys(r).sort(), ["L2|cierra", "R5|abre", "R5|cierra"]);
  assert.equal(r["R5|abre"].cents, 12.3); assert.equal(r["R5|cierra"].cents, 100, "tope"); assert.equal(r["L2|cierra"].cents, 0);
  assert.deepEqual(limpiarRegistro(null), {}); assert.deepEqual(limpiarRegistro("x"), {});
});

t("juzgar: la nota esperada, su octava, otra nota, o nada", () => {
  assert.equal(juzgar(60, [{ midi: 60, cents: 8 }]).estado, "ok");
  assert.equal(juzgar(60, [{ midi: 48, cents: -3 }]).estado, "ok", "la octava de abajo vale (las lengüetas duplican)");
  assert.equal(juzgar(60, [{ midi: 72, cents: 0 }]).estado, "ok");
  const o = juzgar(60, [{ midi: 61, cents: 4 }]); assert.equal(o.estado, "otra"); assert.equal(o.midi, 61);
  assert.equal(juzgar(60, []).estado, "nada"); assert.equal(juzgar(60, null).estado, "nada");
  assert.equal(juzgar(60, [{ midi: 61 }, { midi: 60, cents: 2 }]).midi, 60, "si entre varias está la esperada, es ésa");
});

t("los objetivos de una canción: una vez cada tecla, en el orden en que aparecen; los de todo el teclado, las dos direcciones", () => {
  const ob = objetivosDe(prep), claves = ob.map((o) => o.clave);
  assert.equal(new Set(claves).size, claves.length); assert.equal(claves[0], claveTecla(prep.notas[0].id, prep.notas[0].fuelle));
  assert.ok(ob.length > 3 && ob.length <= prep.notas.length);
  const todos = objetivosTodos(contexto(L, R, "abre"), contexto(L, R, "cierra"), "R");
  assert.equal(todos.length, R.length * 2, "cada botón, abriendo y cerrando");
});

t("el resumen: la afinación general no cuenta como desafinación; sí una tecla que se aparta, y la que suena otra nota", () => {
  const ob = [1, 2, 3, 4, 5].map((i) => ({ id: "R" + i, fuelle: "abre", midi: 60 + i, mano: "R", clave: "R" + i + "|abre" }));
  const reg = (cs, midis = []) => Object.fromEntries(ob.map((o, i) => [o.clave, { midi: midis[i] || o.midi, cents: cs[i] }]));
  let r = resumen(reg([20, 20, 20, 20, 20]), ob);
  assert.equal(r.general, 20); assert.equal(r.flojas.length, 0); assert.ok(r.afinado, "todo el instrumento 20 centésimas alto es una afinación general, no una falla");
  r = resumen(reg([20, 20, 20, 20, 60]), ob); assert.deepEqual(r.flojas.map((o) => o.id), ["R5"]); assert.ok(!r.afinado);
  r = resumen(reg([0, 0, 0, 0, 0], [0, 0, 0, 0, 66]), ob); assert.deepEqual(r.otras.map((o) => o.id), ["R5"]); assert.ok(!r.afinado);
  r = resumen(reg([60, 60, 60, 60, 60]), ob); assert.ok(!r.afinado, "más de un cuarto de tono de afinación general también se avisa");
  assert.equal(resumen({}, ob).registradas, 0); assert.equal(UMBRAL_CENTS, 25);
});

t("aceptadas / vale: la nota de la partitura y la que sonó al calibrar; la octava también", () => {
  const reg = { "R5|abre": { midi: 63, cents: 0 } };
  assert.deepEqual(aceptadas(reg, "R5", "abre", 62), [62, 63]); assert.deepEqual(aceptadas(reg, "R5", "cierra", 62), [62]); assert.deepEqual(aceptadas({}, "R5", "abre", 62), [62]);
  assert.ok(vale([62, 63], 63) && vale([62, 63], 50) && vale([62, 63], 75)); assert.ok(!vale([62, 63], 64));
});

t("«ajustar»: con una tecla registrada medio tono arriba, la nota que antes tocaba esa tecla pasa a otra, y la tecla toca la nota que de verdad suena", () => {
  const n0 = prep.notas.find((n) => n.fuelle === "abre"), tecla = n0.id, reg = { [claveTecla(tecla, "abre")]: { midi: n0.midi + 1, cents: 0 } };
  const base = contexto(L, R, "abre"), aj = ajustarContexto(base, reg);
  assert.equal(base.items.R.find((i) => i.b.id === tecla).midi, n0.midi, "el original no se toca");
  assert.equal(aj.items[n0.mano].find((i) => i.b.id === tecla).midi, n0.midi + 1);
  assert.ok(!(aj.porMidi[n0.mano].get(n0.midi) || []).includes(tecla) && (aj.porMidi[n0.mano].get(n0.midi + 1) || []).includes(tecla));
  assert.strictEqual(ajustarContexto(base, {}), base, "sin registro, el mismo contexto");
  const con = preparar(cum, L, R, { afinacion: reg });
  if (con.prep) for (const n of con.prep.notas) assert.ok(!(n.id === tecla && n.fuelle === "abre" && n.midi === n0.midi), "ninguna nota usa la tecla corrida para lo que antes sonaba");
});

t("calib-2: lo que se oye ilumina la tecla que lo suena; con una tecla registrada, ilumina ésa (y nada si nadie lo suena)", () => {
  const base = contexto(L, R, "abre"), it = base.items.R[3], otra = base.items.R.find((x) => x.midi !== it.midi && !base.porMidi.R.has(x.midi + 1) && !base.porMidi.R.has(x.midi + 1 - 12) && !base.porMidi.R.has(x.midi + 13));
  assert.ok(teclasQueSuenan(base, "R", it.midi).includes(it.b.id), "la nota exacta");
  assert.ok(teclasQueSuenan(base, "R", it.midi + 12).length > 0, "o su octava");
  assert.deepEqual(teclasQueSuenan(base, "R", 5), [], "nada que suene así");
  if (otra) {
    const raro = otra.midi + 1, aj = ajustarContexto(base, { [claveTecla(otra.b.id, "abre")]: { midi: raro, cents: 0 } });
    assert.deepEqual(teclasQueSuenan(base, "R", raro), [], "antes de corregir, esa nota no ilumina nada");
    assert.ok(teclasQueSuenan(aj, "R", raro).includes(otra.b.id), "corregida, ilumina la tecla que de verdad suena así");
  }
});

t("«ignorar»: sin pasar el registro a preparar, las melodías son las mismas", () => {
  assert.deepEqual(preparar(cum, L, R).prep.notas.map((n) => [n.id, n.fuelle]), prep.notas.map((n) => [n.id, n.fuelle]));
});

t("el fuelle fijado a mano manda: una nota fijada «cierra» sale cerrando, o se dice cuáles no se pueden", () => {
  const i = prep.notas.findIndex((n) => n.fuelle === "abre"), otro = preparar(cum, L, R, { fijos: { [i]: "cierra" } });
  if (otro.prep) assert.equal(otro.prep.notas[i].fuelle, "cierra"); else assert.ok(otro.falta.includes(i), "si no se puede, lo dice");
  const todas = Object.fromEntries(prep.notas.map((n, k) => [k, n.fuelle])), igual = preparar(cum, L, R, { fijos: todas });
  assert.deepEqual(igual.prep.notas.map((n) => n.fuelle), prep.notas.map((n) => n.fuelle), "fijar lo mismo que ya estaba no cambia nada");
  assert.ok(corridaMaxima(igual.prep.notas, cum.tempo) > 0);
  assert.equal(preparar(cum, L, R, { fijos: { 0: "cualquiera" } }).prep.notas.length, prep.notas.length, "un valor inválido se ignora");
});

console.log(`\n  ${ok} pasan, ${mal} fallan`);
process.exit(mal ? 1 : 0);
