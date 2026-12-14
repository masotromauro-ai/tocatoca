// pruebas/guiada.mjs — la lógica de la Práctica guiada (shared/bandoneon/guiada.js y guiada-series.js). Sin npm ni red:  node pruebas/guiada.mjs
// Lo que importa: que cada ejercicio del sitio se pueda tocar de verdad (todos sus botones existen y suenan lo que dicen), que un toque
// equivocado no avance, que un acorde acepte cualquier orden, y que las tareas del profesor salgan con su camino y sus dedos.
import assert from "node:assert/strict";
import fs from "node:fs";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { ESC_ENT, rutaEscala } from "../src/shared/bandoneon/camino.js";
import { noteIdx } from "../src/shared/teoria/notas.js";
import { PATRONES, contexto, ejercicioEscala, ejercicioGrados, estadoInicial, luces, tocar } from "../src/shared/bandoneon/guiada.js";
import { GRUPOS, catalogo, seriesDeTareas } from "../src/shared/bandoneon/guiada-series.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };

const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
const abre = contexto(L, R, "abre"), cierra = contexto(L, R, "cierra");
const ids = new Set([...L, ...R].map((b) => b.id));
const serie = (id) => catalogo().find((s) => s.id === id);
const notas = (ej) => ej.pasos.map((p) => p.notas[0]);

t("el contexto lee las dos manos (33 y 38 botones) y junta los que suenan igual", () => {
  assert.equal(abre.items.L.length, 33); assert.equal(abre.items.R.length, 38);
  assert.deepEqual([...abre.porMidi.R.values()].filter((l) => l.length > 1), [], "abriendo no hay botones repetidos");
  assert.deepEqual(cierra.porMidi.R.get(76), ["R34", "R37"], "cerrando, R34 y R37 suenan igual (Mi5)");
  assert.deepEqual(cierra.porMidi.L.get(40), ["L20", "L27"], "cerrando, L20 y L27 suenan igual (Mi2)");
});

t("escala de Do mayor, mano derecha, abriendo: 8 pasos de un botón, del 1 al 8, subiendo una octava", () => {
  const e = ejercicioEscala(abre, { tipo: "mayor", root: "C", mano: "R", dir: "sube" });
  assert.equal(e.pasos.length, 8);
  assert.deepEqual(notas(e).map((n) => n.rot), ["1", "2", "3", "4", "5", "6", "7", "8"]);
  assert.deepEqual(notas(e).map((n) => n.sub.replace(/\d/, "")), ["Do", "Re", "Mi", "Fa", "Sol", "La", "Si", "Do"]);
  const m = notas(e).map((n) => n.midi);
  assert.equal(m[7] - m[0], 12); assert.ok(m.every((x, i) => !i || x > m[i - 1]), "cada nota más aguda que la anterior");
  assert.ok(e.pasos.every((p) => p.notas.length === 1));
});

t("el camino es el mismo que ya usa «Practicar» del Entrenador (rutaEscala)", () => {
  const e = ejercicioEscala(abre, { tipo: "mayor", root: "G", mano: "R", dir: "sube" });
  const r = rutaEscala(R, "abre", noteIdx("G"), ESC_ENT[0].ivs, "sube", -1);
  assert.deepEqual(notas(e).map((n) => n.id), r.route.map((x) => x.item.b.id));
});

t("«sube y baja» da 15 pasos: la bajada arranca en la nota de arriba, sin repetirla, y vuelve a la primera", () => {
  const e = ejercicioEscala(abre, { tipo: "mayor", root: "C", mano: "R", dir: "ida" });
  const m = notas(e).map((n) => n.midi);
  assert.equal(e.pasos.length, 15); assert.equal(m[7], Math.max(...m)); assert.equal(m[14], m[0]);
  assert.deepEqual(notas(e).map((n) => n.rot).slice(6, 9), ["7", "8", "7"]);
});

t("«baja» empieza arriba (8) y termina en el 1", () => {
  const e = ejercicioEscala(abre, { tipo: "mayor", root: "C", mano: "R", dir: "baja" });
  assert.equal(notas(e)[0].rot, "8"); assert.equal(notas(e)[7].rot, "1");
});

t("la menor melódica sube con la 6ª y la 7ª mayores y baja como la natural", () => {
  const e = ejercicioEscala(abre, { tipo: "menorM", root: "A", mano: "R", dir: "ida" });
  assert.ok(e, "con el teclado por defecto la mano derecha la toca entera");
  assert.deepEqual(notas(e).map((n) => n.rot), ["1", "2", "b3", "4", "5", "6", "7", "8", "b7", "b6", "5", "4", "b3", "2", "1"]);
});

t("la cromática tiene 13 pasos; una escala que la mano no puede tocar entera no se arma (null)", () => {
  assert.equal(ejercicioEscala(abre, { tipo: "crom", root: "C", mano: "R", dir: "sube" }).pasos.length, 13);
  const sinLa = contexto(L, R.filter((b) => b.id !== "R12"), "abre");   // le saco un botón
  const todas = catalogo().find((s) => s.id === "esc-mayor").armar(sinLa, { mano: "R", dir: "sube" });
  assert.ok(todas.length <= 12);
});

t("grados: cada patrón toca la escala en otro orden, con el número de grado encima", () => {
  const base = ejercicioEscala(abre, { tipo: "mayor", root: "C", mano: "R", dir: "sube" });
  for (const p of PATRONES) {
    const e = ejercicioGrados(abre, { tipo: "mayor", root: "C", mano: "R", patron: p.id });
    assert.equal(e.pasos.length, p.secuencia.length, p.id);
    assert.deepEqual(notas(e).map((n) => n.id), p.secuencia.map((g) => notas(base)[g - 1].id), p.id);
    assert.deepEqual(notas(e).map((n) => n.rot), p.secuencia.map((g) => notas(base)[g - 1].rot), p.id);
  }
  assert.deepEqual(notas(ejercicioGrados(abre, { tipo: "mayor", root: "C", mano: "R", patron: "triada" })).map((n) => n.rot), ["1", "3", "5", "8", "5", "3", "1"]);
});

t("tocar: el botón justo pasa al siguiente; uno equivocado suma un error y no avanza; al final dice «fin» y se queda ahí", () => {
  const e = ejercicioEscala(abre, { tipo: "mayor", root: "C", mano: "R", dir: "sube" }), n = notas(e);
  let st = estadoInicial();
  let r = tocar(e, st, n[3].id); assert.equal(r.res, "mal"); assert.equal(r.st.paso, 0); assert.equal(r.st.errores, 1);
  st = r.st;
  for (let i = 0; i < 7; i++) { r = tocar(e, st, n[i].id); assert.equal(r.res, "bien", "paso " + i); st = r.st; assert.equal(st.paso, i + 1); }
  r = tocar(e, st, n[7].id); assert.equal(r.res, "fin"); assert.equal(r.st.fin, true); assert.equal(r.st.errores, 1); assert.equal(r.st.aciertos, 8);
  assert.equal(tocar(e, r.st, n[0].id).res, "fin");
});

t("tocar: vale cualquier botón que suene igual en esa mano (no en la otra)", () => {
  // cerrando, L20 y L27 son el mismo Mi2: la escala de Do mayor de la izquierda pasa por ahí y acepta los dos
  const e = catalogo().find((s) => s.id === "esc-mayor").armar(cierra, { mano: "L", dir: "sube" }).find((x) => x.id === "esc-mayor-C-L-sube");
  const i = notas(e).findIndex((n) => n.oks.length > 1), n = notas(e)[i], st = { ...estadoInicial(), paso: i };
  assert.equal(i, 2); assert.deepEqual([...n.oks].sort(), ["L20", "L27"]);
  for (const id of n.oks) assert.notEqual(tocar(e, st, id).res, "mal", id);
  assert.equal(tocar(e, st, "R34").res, "mal", "un botón de la otra mano no vale");
  assert.equal(tocar(e, st, "L21").res, "mal", "ni uno que suena otra nota");
});

t("luces: ilumina lo que falta del paso actual y no revela el siguiente", () => {
  const e = ejercicioEscala(abre, { tipo: "mayor", root: "C", mano: "R", dir: "sube" });
  const l = luces(e, estadoInicial());
  assert.deepEqual(l.pide.map((x) => x.id), [notas(e)[0].id]); assert.equal(l.hechas.length, 0);
  assert.deepEqual(luces(e, { ...estadoInicial(), fin: true }), { pide: [], hechas: [] });
});

t("acordes: I – IV – V7 – I en Do mayor, bajo en la izquierda y voces en la derecha, en cualquier orden", () => {
  const e = serie("acor-M").armar(abre, {}).find((x) => x.titulo.startsWith("Do mayor"));
  assert.ok(e); assert.equal(e.pasos.length, 4);
  assert.ok(e.pasos.every((p) => p.notas.length >= 3 && p.notas.some((n) => n.mano === "L") && p.notas.some((n) => n.mano === "R")));
  const p = e.pasos[0].notas;
  let r = tocar(e, estadoInicial(), p[2].id); assert.equal(r.res, "parcial"); assert.equal(luces(e, r.st).pide.length, p.length - 1); assert.equal(luces(e, r.st).hechas.length, 1);
  r = tocar(e, r.st, p[2].id); assert.equal(r.res, "mal", "el mismo botón dos veces no cuenta");
  r = tocar(e, r.st, p[0].id); assert.equal(r.res, "parcial");
  r = tocar(e, r.st, p[1].id); assert.equal(r.res, "bien"); assert.equal(r.st.paso, 1);
});

t("líneas del teclado: cada línea se toca botón por botón y vale sólo el botón exacto", () => {
  const f = serie("lin-filas").armar(abre, { mano: "R" });
  assert.equal(f.length, 6); assert.ok(f.every((e) => e.pasos.length >= 2 && e.pasos.every((p) => p.notas[0].oks.length === 1)));
  assert.deepEqual(notas(f[0]).map((n) => n.rot).slice(0, 3), ["1", "2", "3"]);
});

t("arpegios: la tríada de Do mayor son Do, Mi, Sol y Do una octava arriba", () => {
  const e = serie("arp-M-none").armar(abre, { mano: "R" })[0];
  assert.deepEqual(notas(e).map((n) => n.sub.replace(/\d/, "")), ["Do", "Mi", "Sol", "Do"]);
  assert.deepEqual(notas(e).map((n) => n.rot), ["R", "3", "5", "R"]);
});

t("TODOS los ejercicios del catálogo (2 manos × 2 fuelles × 3 sentidos) se pueden tocar: botones que existen, notas iguales a lo que dicen, sin ids repetidos", () => {
  let total = 0;
  for (const ctx of [abre, cierra]) for (const mano of ["R", "L"]) for (const dir of ["sube", "baja", "ida"]) for (const s of catalogo()) {
    const lista = s.armar(ctx, { mano, dir }), vistos = new Set();
    for (const e of lista) {
      total++;
      assert.ok(!vistos.has(e.id), "id repetido " + e.id); vistos.add(e.id);
      assert.ok(e.titulo && e.pasos.length >= 1 && ["abre", "cierra"].includes(e.fuelle), e.id);
      let st = estadoInicial(), res = "";
      for (const p of e.pasos) {
        assert.ok(p.notas.length >= 1, e.id);
        for (const n of p.notas) {
          assert.ok(ids.has(n.id) && n.oks.includes(n.id) && n.oks.every((x) => ids.has(x)), e.id + " " + n.id);
          assert.ok(n.mano === "L" ? n.id.startsWith("L") : n.id.startsWith("R"), e.id + " mano");
        }
        for (const n of p.notas) { const r = tocar(e, st, n.id); st = r.st; res = r.res; assert.notEqual(r.res, "mal", e.id + " " + n.id); }
      }
      assert.equal(res, "fin", e.id); assert.equal(st.errores, 0, e.id); assert.equal(st.aciertos, e.pasos.length, e.id);
    }
  }
  assert.ok(total > 2000, "se probaron " + total);
});

t("cada grupo del menú tiene series, y cada serie tiene título y explicación", () => {
  const cat = catalogo();
  for (const [g] of GRUPOS.filter((x) => x[0] !== "profesor")) assert.ok(cat.some((s) => s.grupo === g), g);
  assert.ok(cat.every((s) => s.id && s.titulo && s.desc && typeof s.armar === "function"));
  assert.equal(new Set(cat.map((s) => s.id)).size, cat.length, "ids de serie repetidos");
});

// restos-1 (14-dic-2026): src/clases.json salió del repo; queda acá una copia de sus clases, sin los nombres de las asignaciones.
t("tareas del profesor (clases.json): una serie por clase, con el camino exacto y los dedos que dejó", () => {
  const json = JSON.parse(fs.readFileSync(new URL("./clases-ejemplo.json", import.meta.url), "utf8"));
  const todas = seriesDeTareas(json, "", false);
  assert.equal(todas.length, json.clases.length);
  const c1 = todas.find((s) => s.id === "tarea-" + json.clases[0].id).armar(abre);
  assert.equal(c1.length, json.clases[0].ejercicios.length);
  const conRuta = json.clases.flatMap((c) => c.ejercicios).find((e) => e.ruta && e.ruta.length);
  const e = todas.flatMap((s) => s.armar(abre)).find((x) => notas(x)[0].id === conRuta.ruta[0].b && x.pasos.length === conRuta.ruta.length);
  assert.ok(e, "sale el ejercicio con la misma cantidad de pasos");
  assert.deepEqual(notas(e).map((n) => n.id), conRuta.ruta.map((r) => r.b));
  assert.deepEqual(notas(e).map((n) => n.dedo), conRuta.ruta.map((r) => r.d));
  assert.equal(e.fuelle, conRuta.fuelle);
});

t("tareas: un alumno ve sólo las clases asignadas a su nombre (sin importar mayúsculas), y quien no está asignado no ve ninguna", () => {
  const json = { clases: [{ id: "a", nombre: "A", ejercicios: [] }, { id: "b", nombre: "B", ejercicios: [] }], asignaciones: { "Ana ": ["b"] } };
  assert.deepEqual(seriesDeTareas(json, "ana", true).map((s) => s.id), ["tarea-b"]);
  assert.deepEqual(seriesDeTareas(json, "otra", true), []);
  assert.equal(seriesDeTareas(json, "", false).length, 2);
  assert.deepEqual(seriesDeTareas(null, "x", true), []); assert.deepEqual(seriesDeTareas({}, "x", false), []);
});

t("una tarea con un botón que el teclado no tiene no se inventa: se arma con la escala o se saltea", () => {
  const json = { clases: [{ id: "z", nombre: "Z", ejercicios: [{ tipo: "escala", root: "C", escala: "mayor", mano: "der", dir: "sube", fuelle: "abre", ruta: [{ g: "1", n: "Do3", b: "R99" }], dedos: ["2"] }] }] };
  const e = seriesDeTareas(json, "", false)[0].armar(abre);
  assert.equal(e.length, 1); assert.equal(e[0].pasos.length, 8, "cae a la escala armada con la lógica del sitio");
  assert.equal(e[0].pasos[0].notas[0].dedo, "2");
});

console.log(`\n  ${ok} pasan, ${mal} fallan\n`);
process.exit(mal ? 1 : 0);
