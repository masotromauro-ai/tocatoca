// pruebas/melodia.mjs — las melodías al azar del «Estudio diario» (melodia-1) y la escala por terceras y cuartas. Sin npm ni red:  node pruebas/melodia.mjs
// Lo que importa: que siempre se puedan tocar, que tengan forma de melodía (tiempos fuertes en el acorde, pasos chicos, cierre en la tónica) y que cada nota de afuera resuelva.
import assert from "node:assert/strict";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { ESC_ENT } from "../src/shared/bandoneon/camino.js";
import { noteIdx } from "../src/shared/teoria/notas.js";
import { contexto, itemDe } from "../src/shared/bandoneon/guiada.js";
import { CORRIDA, corrida, delAcorde } from "../src/shared/bandoneon/melodia.js";
import { ORDENES, TIPOS_ESTUDIO, acordesDeEscala, duraciones, encendidos, estudio, grados, raicesDe, soloEscala, sostenido } from "../src/shared/bandoneon/estudio.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };
const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b })), ctxs = { abre: contexto(L, R, "abre"), cierra: contexto(L, R, "cierra") };
const ivs = (tipo) => ESC_ENT.find((e) => e.id === tipo).ivs, fuerte = (x) => x === 0 || x === 2;
const casos = [];
for (const orden of ["melodia", "paso"]) for (const tipo of TIPOS_ESTUDIO) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) for (const todo of [true, false]) for (const fue of ["uno", "dos", "cuatro"]) for (const semilla of [1, 2, 9]) {
  const o = { orden, tipo, root, mano, todo, fue, semilla }; casos.push({ o, q: JSON.stringify(o), e: estudio(ctxs.abre, o) });
}
// Una vuelta de la melodía (con «dos» la segunda es la misma, cerrando), con el tiempo de cada nota dentro del compás
const vuelta = ({ e, o }) => { let c = -1, x = 0; return e.pasos.slice(0, o.fue === "dos" ? e.pasos.length / 2 : undefined).map((p) => { if (p.c !== c) { c = p.c; x = 0; } const r = { ...p, t: x, m: p.esc.midi }; x += p.d; return r; }); };

t("salen siempre: 6 escalas, 12 tonalidades, dos manos, una octava o todo el teclado y los tres fuelles; cada botón suena lo que dice", () => {
  assert.equal(casos.length, 2 * 6 * 12 * 2 * 2 * 3 * 3);
  for (const { e, q } of casos) { assert.ok(e, q); for (const p of e.pasos) { assert.equal(itemDe(ctxs[p.fue], e.mano, p.esc.id).midi, p.esc.midi, q); for (const a of p.acorde) assert.equal(itemDe(ctxs[p.fue], a.mano, a.id).midi, a.midi, q); } }
});
t("ocho compases justos de cuatro tiempos, con más de una figura; el acorde se sostiene hasta el compás que sigue", () => {
  for (const x of casos) { const v = vuelta(x); assert.equal(new Set(v.map((p) => p.c)).size, 8, x.q); for (let c = 0; c < 8; c++) assert.equal(v.filter((p) => p.c === c).reduce((s, p) => s + p.d, 0), 4, x.q); assert.ok(new Set(v.map((p) => p.d)).size > 1, x.q);
    const d = duraciones(x.e, 0.25); if (!soloEscala(x.o.tipo)) x.e.pasos.forEach((p, i) => { if (p.ataca) assert.equal(sostenido(x.e, d, i), 4, x.q); }); }
});
t("los tiempos fuertes son notas del acorde del compás, y el acorde es el de ese grado", () => {
  for (const x of casos) for (const p of vuelta(x)) { if (fuerte(p.t)) { const deg = ivs(x.o.tipo).indexOf((p.m - noteIdx(x.o.root) + 120) % 12); assert.ok(delAcorde(x.o.tipo, p.g).includes(deg) || (p.c === 7 && deg === 0), x.q); }
    if (p.acorde.length) assert.equal(p.romano, acordesDeEscala(x.o.tipo, x.o.root)[p.g].romano, x.q); }
});
t("termina en la tónica con una nota larga, y a la mitad descansa en otra larga", () => { for (const x of casos) { const v = vuelta(x), u = v.at(-1); assert.equal(u.m % 12, noteIdx(x.o.root), x.q); assert.equal(u.d, 2); assert.equal(v.filter((p) => p.c === 3).at(-1).d, 2); } });
t("nunca repite la nota pegada, no salta más de una octava y no es la escala: va casi siempre de a pasos o saltos chicos, y no corre más de cinco notas para el mismo lado", () => {
  let chicos = 0, todos = 0; for (const x of casos) { const m = vuelta(x).map((p) => p.m), d = m.slice(1).map((y, i) => y - m[i]); assert.ok(d.every((y) => y && Math.abs(y) <= 12), x.q + " " + d);
    todos += d.length; chicos += d.filter((y) => Math.abs(y) <= 5).length; const c = corrida(vuelta(x)); assert.ok(c <= CORRIDA, x.q + ": corre " + c); }
  assert.ok(chicos / todos > 0.88, "saltos chicos: " + (chicos / todos).toFixed(2));
});
t("«Una melodía» usa sólo notas de la escala; «con notas de paso» lleva algunas de afuera: en tiempo débil, a medio tono de la que sigue, a lo sumo una por compás", () => {
  let n = 0, k = 0; for (const x of casos) { const v = vuelta(x), es = ivs(x.o.tipo).map((i) => (i + noteIdx(x.o.root)) % 12), f = v.filter((p) => !es.includes(p.m % 12));
    if (x.o.orden === "melodia") { assert.equal(f.length, 0, x.q); continue; }
    k++; n += f.length; assert.ok(f.length <= 5 && new Set(f.map((p) => p.c)).size === f.length, x.q);
    v.forEach((p, i) => { assert.equal(p.fuera, f.includes(p), x.q); if (!p.fuera) return; assert.ok(!fuerte(p.t) && Math.abs(v[i + 1].m - p.m) === 1 && !v[i + 1].fuera && fuerte(v[i + 1].t), x.q); }); }
  assert.ok(n / k >= 3, "notas de paso por melodía: " + (n / k).toFixed(1)); assert.ok(casos.filter((x) => x.o.orden === "paso").every((x) => vuelta(x).some((p) => p.fuera)), "alguna sale sin ninguna");
});
t("abriendo y cerrando es la MISMA melodía; en «cada compás» el fuelle cambia al empezar el compás", () => { for (const { o, e, q } of casos) { const m = e.pasos.map((p) => p.esc.midi), h = m.length / 2;
  if (o.fue === "dos") assert.deepEqual(m.slice(0, h), m.slice(h), q); if (o.fue === "cuatro") for (const p of e.pasos) assert.equal(p.fue, p.c % 2 ? "cierra" : "abre", q); } });
t("la misma semilla da la misma y otra semilla, otra; una nota de paso se enciende sólo cuando toca y no tiene botón", () => {
  const de = (s) => estudio(ctxs.abre, { orden: "paso", tipo: "pentam", root: "A", todo: true, semilla: s }), m = (s) => de(s).pasos.map((p) => p.esc.midi).join(); assert.equal(m(5), m(5)); assert.equal(new Set(Array.from({ length: 200 }, (_, i) => m(i + 1))).size, 200);
  const e = de(5), i = e.pasos.findIndex((p) => p.fuera), id = e.pasos[i].esc.id; assert.ok(encendidos(e, i).ids[id]); assert.ok(!encendidos(e, 0).ids[id]); assert.equal(grados(e).length, 5);
});
t("por terceras y por cuartas: Do Mi Re Fa…, en las dos direcciones, en todas las tonalidades y sin repetir la nota pegada", () => {
  const n = (o) => estudio(ctxs.abre, { root: "C", ...o }).pasos.map((p) => p.esc.sub.replace(/\d/, "")).join(" ");
  assert.equal(n({ orden: "tercera", dir: "ida" }), "Do Mi Re Fa Mi Sol Fa La Sol Si La Do La Si Sol La Fa Sol Mi Fa Re Mi Do"); assert.equal(n({ orden: "cuarta", dir: "sube" }), "Do Fa Re Sol Mi La Fa Si Sol Do");
  for (const orden of ["tercera", "cuarta"]) for (const tipo of TIPOS_ESTUDIO) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) for (const dir of ["sube", "baja", "ida"]) for (const todo of [true, false]) for (const fue of ["uno", "dos", "cuatro"]) {
    const o = { orden, tipo, root, mano, dir, todo, fue }, e = estudio(ctxs.abre, o), q = JSON.stringify(o); assert.ok(e, q);
    e.pasos.forEach((p, i) => { assert.equal(itemDe(ctxs[p.fue], mano, p.esc.id).midi, p.esc.midi, q); if (i && p.fue === e.pasos[i - 1].fue) assert.notEqual(p.esc.midi, e.pasos[i - 1].esc.midi, q); });
    if (dir === "ida" && fue !== "dos") assert.equal(e.pasos.at(-1).esc.midi % 12, noteIdx(root), q);
  }
  assert.equal(ORDENES.length, 6);
});
console.log(`\n${ok} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
