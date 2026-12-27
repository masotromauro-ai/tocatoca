// Las canciones a dos manos (dosmanos-1) y dar vuelta el fuelle a mano (fuelle-4): la lógica, sin navegador.   node pruebas/dosmanos.mjs
import assert from "node:assert/strict";
import { CANCIONES } from "../src/shared/bandoneon/canciones.js";
import { ejercicioDeCancion, fuelleEn, partesDe, preparar, proximoCambio, ritmoAvanza, ritmoInicial, ritmoToque, tramo, validar } from "../src/shared/bandoneon/cancion.js";
import { esDeDos, eventosDe, golpes, prepararDos, voltearFuelle } from "../src/shared/bandoneon/dosmanos.js";
import { estadoInicial, tocar } from "../src/shared/bandoneon/guiada.js";
import { loadBtns } from "../src/shared/bandoneon/almacen.js";
import { cancionDeFormulario, formularioDeCancion, notasATexto, textoANotas } from "../src/shared/canciones/texto.js";

let bien = 0, mal = 0;
const t = (n, f) => { try { f(); bien++; console.log("✔ " + n); } catch (e) { mal++; console.log("✖ " + n + "\n   " + e.message); } };
const { left, right } = loadBtns(), est = CANCIONES.find((c) => c.id === "estudio-dos-manos"), cum = CANCIONES[0];
const pr = (o = {}) => prepararDos(est, left, right, o).prep, midiDe = (id, f) => { const b = [...left, ...right].find((x) => x.id === id); return [f === "abre" ? b.abre : b.cierra, f === "abre" ? b.oct_abre : b.oct_cierra].join(""); };

t("la canción de ejemplo es válida y de dos manos; las de siempre, no", () => { assert.deepEqual(validar(est), []); assert.ok(esDeDos(est)); assert.ok(!esDeDos(cum)); });
t("a dos manos se admiten acordes; en una sola mano siguen sin poder encimarse", () => {
  const n = [{ t: 0, d: 2, midi: 60 }, { t: 0, d: 2, midi: 64 }];
  assert.deepEqual(validar({ ...est, notas: n }), []); assert.notDeepEqual(validar({ ...est, notas: n, izq: undefined }), []);
  assert.match(validar({ ...est, izq: [{ t: 0, d: 0, midi: 45 }] }).join(), /izquierda, nota 1/);
});
t("en cada momento las dos manos van en la MISMA dirección del fuelle, y cada nota está en ese botón", () => {
  const p = pr({ practica: "dos" }); assert.equal(p.notas.length, est.notas.length + est.izq.length);
  for (const n of p.notas) { const e = p.eventos.find((x) => Math.abs(x.t - n.t) < 1e-6); assert.equal(n.fuelle, e.fuelle); assert.equal(n.id[0], n.mano === "L" ? "L" : "R"); assert.ok(midiDe(n.id, n.fuelle)); }
});
t("el fuelle no pasa de 5 s seguidos y cambia sólo donde arranca un compás", () => { const p = pr(); assert.ok(p.corridaMax <= 5, p.corridaMax); p.eventos.forEach((e, i) => { if (i && e.fuelle !== p.eventos[i - 1].fuelle) assert.equal(e.t % 3, 0); }); });
t("practicar una mano: la otra queda aparte, y el fuelle es el mismo que con las dos", () => {
  const d = pr({ practica: "R" }), i = pr({ practica: "L" }), dos = pr({ practica: "dos" });
  assert.equal(d.notas.length, est.notas.length); assert.equal(d.otras.length, est.izq.length); assert.equal(i.notas.length, est.izq.length); assert.equal(i.mano, "L"); assert.equal(dos.otras.length, 0);
  assert.deepEqual(d.eventos, dos.eventos); assert.deepEqual(i.eventos, dos.eventos);
});
t("no cambia el fuelle mientras otra nota sigue sonando, si puede evitarlo", () => {
  const c = { ...est, tempo: 120, compas: [4, 4], notas: [{ t: 0, d: 4, midi: 69 }], izq: [0, 1, 2, 3].map((k) => ({ t: k, d: 1, midi: 45 })) };
  assert.equal(prepararDos(c, left, right).prep.cambios, 0);
});
t("lo que no se puede tocar junto se dice, con el momento", () => { const r = prepararDos({ ...est, izq: [...est.izq, { t: 3, d: 1, midi: 100 }] }, left, right); assert.ok(r.falta.length >= 1); assert.equal(eventosDe(est)[r.falta[0]].t, 3); });
t("Espera: un acorde es UN paso, y se toca en cualquier orden", () => {
  const p = pr({ practica: "L" }), ej = ejercicioDeCancion(p); assert.equal(ej.pasos[1].notas.length, 2);
  let st = estadoInicial(); st = tocar(ej, st, ej.pasos[0].notas[0].id).st; let r = tocar(ej, st, ej.pasos[1].notas[1].id); assert.equal(r.res, "parcial"); r = tocar(ej, r.st, ej.pasos[1].notas[0].id); assert.equal(r.res, "bien");
});
t("Ritmo: las dos notas de un acorde valen, cada una con su botón", () => {
  const p = pr({ practica: "L" }); let st = ritmoInicial(p); st = ritmoAvanza(p, st, 1, 500).st; const [a, b] = p.notas.filter((n) => n.t === 1);
  let r = ritmoToque(p, st, a.id, 1, 500); assert.equal(r.res, "tiempo"); r = ritmoToque(p, r.st, b.id, 1.02, 500); assert.equal(r.res, "tiempo");
});
t("una parte recorta las dos manos y el fuelle juntos", () => { const p = tramo(pr(), partesDe(est)[1]); assert.equal(p.desde, 24); assert.equal(p.notas[0].t, 0); assert.equal(p.otras[0].t, 0); assert.equal(p.eventos[0].t, 0); assert.equal(fuelleEn(p, 0), p.eventos[0].fuelle); });
t("el cartel sigue el fuelle de los momentos, no sólo el de la mano que se practica", () => { const p = pr(), x = proximoCambio(p, 0); assert.equal(x.t, p.eventos.find((e, i) => i && e.fuelle !== p.eventos[0].fuelle).t); });

t("dar vuelta el fuelle: cambia desde lo que suena hasta el próximo cambio, y nada más", () => {
  const p = pr(), pb = (f) => prepararDos(est, left, right, { fijos: f }), v = voltearFuelle(p.eventos, 13.5, pb); assert.equal(v.no, undefined);
  const q = pb(v.fijos).prep; q.eventos.forEach((e, i) => assert.equal(e.fuelle === p.eventos[i].fuelle, i < v.desde || i > v.hasta, "momento " + i)); assert.equal(p.eventos[v.desde].t, 13);
});
t("dar vuelta el fuelle en una canción de una mano, y volver a darlo vuelta deja todo como estaba", () => {
  const p = preparar(cum, left, right).prep, pb = (f) => preparar(cum, left, right, { fijos: f }), i = p.notas.findIndex((_, k) => voltearFuelle(p.notas, p.notas[k].t, pb).no === undefined), v = voltearFuelle(p.notas, p.notas[i].t, pb), q = pb(v.fijos).prep;
  assert.notEqual(q.notas[i].fuelle, p.notas[i].fuelle);
});
t("si la nota no está en la otra dirección, no se da vuelta y se dice", () => { const l = [{ t: 0, d: 1, fuelle: "abre" }, { t: 1, d: 1, fuelle: "abre" }]; assert.deepEqual(voltearFuelle(l, 0, () => ({ falta: [0] })), { no: 0, a: "cierra" }); assert.equal(voltearFuelle(l, 0, (f) => (f[1] === "cierra" ? { falta: [1] } : { prep: {} })).hasta, 0); });

t("el metrónomo: el primer tiempo del compás es el fuerte, también en la cuenta previa y dentro de una parte", () => {
  assert.deepEqual(golpes([3, 4], -2, 4).map((x) => x.t + (x.fuerte ? "!" : "")), ["-2", "-1", "0!", "1", "2", "3!"]);
  assert.deepEqual(golpes([4, 4], 0, 3, 2).map((x) => x.t + (x.fuerte ? "!" : "")), ["0", "1", "2!"]); assert.equal(golpes([6, 8], 0, 3).length, 6);
  const todos = []; for (let b = 0; b < 6; b += 0.07) todos.push(...golpes([4, 4], b, b + 0.07)); assert.equal(todos.length, new Set(todos.map((x) => x.t)).size, "de a pedacitos no se repite ni se saltea ninguno"); assert.deepEqual(todos.slice(0, 6).map((x) => x.t), [0, 1, 2, 3, 4, 5]);
});

t("se escribe con acordes y voces, y vuelve igual", () => {
  for (const x of ["La2:1 Do3+Mi3:1 Do3+Mi3:1", "Do2:4 // Mi3:1 Sol3:1 Mi3:1 Sol3:1", "Re4:1@2 R:1 Fa#4+La4:2"]) { const r = textoANotas(x); assert.deepEqual(r.errores, []); assert.equal(notasATexto(r.notas), x); }
  assert.equal(textoANotas("Do3+Xx:1").errores.length, 1);
});
t("el formulario arma la canción a dos manos y la vuelve a abrir", () => {
  const f = { titulo: "Prueba", tempo: "80", compas: "3/4", mano: "dos", texto: "[A] La4:3 Si4:3", textoIzq: "La2:1 Do3+Mi3:1 Do3+Mi3:1" }, r = cancionDeFormulario(f); assert.deepEqual(r.errores, []); assert.equal(r.c.izq.length, 5);
  const g = formularioDeCancion(r.c); assert.equal(g.mano, "dos"); assert.equal(g.textoIzq, f.textoIzq); assert.equal(g.texto, f.texto);
  assert.match(cancionDeFormulario({ ...f, textoIzq: "" }).errores.join(), /izquierda/); assert.equal(cancionDeFormulario({ ...f, mano: "R" }).c.izq, undefined);
});
console.log(`\n${bien} pasan, ${mal} fallan`); process.exit(mal ? 1 : 0);
