// pruebas/estudio.mjs — «Escala y acordes» y las pentatónicas (shared/bandoneon/estudio.js). Sin npm ni red:  node pruebas/estudio.mjs
// Lo que importa: que los acordes sean los de la escala (contra la tabla conocida de la armonía, no contra sí mismo), que las doce tonalidades se puedan
// tocar en las dos manos, con los dos fuelles y cambiando de mano, que cada botón suene lo que dice y que el compás cierre.
import assert from "node:assert/strict";
import { DEFS_L, DEFS_R } from "../src/shared/bandoneon/layouts.js";
import { ESC_ENT } from "../src/shared/bandoneon/camino.js";
import { noteIdx } from "../src/shared/teoria/notas.js";
import { contexto, estadoInicial, itemDe, tocar } from "../src/shared/bandoneon/guiada.js";
import { catalogo } from "../src/shared/bandoneon/guiada-series.js";
import { ordenar, saltar, tramoDe } from "../src/shared/bandoneon/recorrido.js";
import { TIPOS_ESTUDIO, acordesDeEscala, duraciones, ejercicioEstudio, encendidos, estudio, faltaParaCambiar, grados, otraMano, raicesDe, raizEn, siguienteRaiz, soloEscala, sostenido } from "../src/shared/bandoneon/estudio.js";

let ok = 0, mal = 0;
const t = (n, f) => { try { f(); ok++; console.log("  ✓ " + n); } catch (e) { mal++; console.log("  ✗ " + n + "\n      " + e.message); } };
const L = DEFS_L.map((b) => ({ ...b })), R = DEFS_R.map((b) => ({ ...b }));
const ctxs = [contexto(L, R, "abre"), contexto(L, R, "cierra")], abre = ctxs[0];
const nombres = (tipo, root, s) => acordesDeEscala(tipo, root, s).map((c) => c.nombre).join(" "), romanos = (tipo, s) => acordesDeEscala(tipo, "C", s).map((c) => c.romano).join(" ");
const IVS = { M: [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8] }, SEP = { none: [], b7: [10], M7: [11], bb7: [9] };

t("los acordes de la mayor: I ii iii IV V vi vii° y, con séptima, △7 7 7 △7 7 7 ø7", () => {
  assert.equal(romanos("mayor"), "I ii iii IV V vi vii°"); assert.equal(romanos("mayor", true), "I△7 ii7 iii7 IV△7 V7 vi7 viiø7");
  assert.equal(nombres("mayor", "C"), "Do Rem Mim Fa Sol Lam Si°"); assert.equal(nombres("mayor", "C", true), "Do△7 Rem7 Mim7 Fa△7 Sol7 Lam7 Siø7");
  assert.equal(nombres("mayor", "Eb"), "Mi♭ Fam Solm La♭ Si♭ Dom Re°");
});
t("los de las menores: natural, armónica (V7, III+, vii°7) y melódica (IV7, viø)", () => {
  assert.equal(romanos("menor"), "i ii° III iv v VI VII"); assert.equal(romanos("menorA"), "i ii° III+ iv V VI vii°"); assert.equal(romanos("menorM"), "i ii III+ IV V vi° vii°");
  assert.equal(nombres("menorA", "A", true), "Lam△7 Siø7 Do+△7 Rem7 Mi7 Fa△7 Sol♯°7"); assert.equal(romanos("menorM", true), "i△7 ii7 III+△7 IV7 V7 viø7 viiø7");
});
t("las pentatónicas: cinco notas, sólo la escala, sin acordes (Mariano, 22-dic)", () => {
  assert.deepEqual(ESC_ENT.find((e) => e.id === "pentaM").ivs, [0, 2, 4, 7, 9]); assert.deepEqual(ESC_ENT.find((e) => e.id === "pentam").ivs, [0, 3, 5, 7, 10]);
  for (const ctx of ctxs) for (const tipo of ["pentaM", "pentam"]) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) for (const dir of ["sube", "baja", "ida"]) {
    const e = estudio(ctx, { tipo, root, mano, dir, sept: true, forma: "vuelta" }); assert.ok(e, [tipo, root, mano, dir].join(" ")); assert.equal(e.pasos.length, dir === "ida" ? 11 : 6); assert.equal(e.forma, "nota");
    for (const p of e.pasos) assert.ok(!p.acorde.length && p.ataca && p.esc.mano === mano && p.romano === p.esc.rot && p.nombre);
  }
  assert.deepEqual(estudio(abre, { tipo: "pentam", root: "A" }).pasos.map((p) => p.romano), ["1", "b3", "4", "5", "b7", "8"]); assert.equal(acordesDeEscala("pentaM", "C").length, 0);
});
t("todos los acordes tienen sólo notas de la escala", () => {
  for (const tipo of TIPOS_ESTUDIO) for (const root of raicesDe(tipo)) for (const s of [false, true]) {
    const madre = ESC_ENT.find((e) => e.id === tipo).ivs.map((i) => (i + noteIdx(root)) % 12);
    for (const c of acordesDeEscala(tipo, root, s)) for (const iv of [...IVS[c.ac.base], ...SEP[c.ac.sept]]) assert.ok(madre.includes((noteIdx(c.ac.root) + iv) % 12), [tipo, root, c.nombre].join(" "));
  }
});
let cuantos = 0;
const cada = (f) => { for (const ctx of ctxs) for (const tipo of TIPOS_ESTUDIO.filter((x) => !soloEscala(x))) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) for (const dir of ["sube", "baja", "ida"]) for (const sept of [false, true]) for (const forma of ["nota", "vuelta"]) f(ctx, { tipo, root, mano, dir, sept, forma }); };
t("las 12 tonalidades de las 4 escalas salen enteras: las dos manos, los dos fuelles, los tres sentidos, tríadas y séptimas, las dos formas", () => {
  cada((ctx, o) => { const e = estudio(ctx, o); assert.ok(e, "falta: " + ctx.fuelle + " " + JSON.stringify(o)); cuantos++; });
  assert.equal(cuantos, 2 * 4 * 12 * 2 * 3 * 2 * 2);
});
t("cada botón es de la mano que le toca y suena la nota que dice; la escala y el acorde nunca comparten mano", () => {
  cada((ctx, o) => { for (const p of estudio(ctx, o).pasos) {
    assert.equal(p.esc.mano, o.mano); assert.equal(itemDe(ctx, o.mano, p.esc.id).midi, p.esc.midi);
    assert.ok(p.acorde.length >= 3 || (o.mano === "R" && p.acorde.length >= 2)); for (const a of p.acorde) { assert.equal(a.mano, otraMano(o.mano)); assert.equal(itemDe(ctx, a.mano, a.id).midi, a.midi); }
  } });
});
t("el acorde es el de la nota de la escala (forma «nota»): el bajo de la izquierda es la fundamental", () => {
  cada((ctx, o) => { if (o.forma !== "nota" || o.mano !== "R") return; for (const p of estudio(ctx, o).pasos) assert.equal(Math.min(...p.acorde.map((a) => a.midi)) % 12, p.esc.midi % 12); });
});
t("Do mayor, un acorde en cada nota: 8 pasos subiendo, 15 ida y vuelta; la melódica baja con los acordes de la natural", () => {
  const e = estudio(abre, { tipo: "mayor", root: "C", dir: "ida" }); assert.equal(e.pasos.length, 15); assert.deepEqual(e.pasos.slice(0, 8).map((p) => p.romano), ["I", "ii", "iii", "IV", "V", "vi", "vii°", "I"]);
  const m = estudio(abre, { tipo: "menorM", root: "A", dir: "ida" }).pasos.map((p) => p.romano); assert.deepEqual(m.slice(0, 8), ["i", "ii", "III+", "IV", "V", "vi°", "vii°", "i"]); assert.deepEqual(m.slice(8), ["VII", "VI", "v", "iv", "III", "ii°", "i"]);
});
t("una escala sobre cada acorde: 8 acordes de 8 notas, el acorde se ataca una vez y la escala arranca en su fundamental", () => {
  const e = estudio(abre, { tipo: "mayor", root: "D", forma: "vuelta" }); assert.equal(e.pasos.length, 64); assert.equal(e.pasos.filter((p) => p.ataca).length, 8);
  e.pasos.filter((p) => p.ataca).forEach((p) => assert.equal(p.esc.midi % 12, Math.min(...p.acorde.map((a) => a.midi)) % 12));
  const ida = estudio(abre, { tipo: "mayor", root: "D", forma: "vuelta", dir: "ida" }).pasos; assert.ok(ida[1].esc.midi > ida[0].esc.midi && ida[9].esc.midi < ida[8].esc.midi, "uno sube y el siguiente baja");
});
t("el compás cierra siempre: cada vuelta dura compases enteros y el acorde sostenido llega justo hasta el próximo", () => {
  for (const tipo of TIPOS_ESTUDIO) for (const forma of ["nota", "vuelta"]) for (const dir of ["sube", "ida"]) for (const fig of [4, 2, 1, 0.5, 0.25]) {
    const e = estudio(abre, { tipo, root: raicesDe(tipo)[0], forma, dir }), d = duraciones(e, fig), total = d.reduce((a, b) => a + b, 0), c = fig < 0.5 ? 2 : 4;
    assert.equal(total % c, 0, [tipo, forma, dir, fig, total].join(" ")); assert.ok(d.every((x) => x >= fig));
    assert.equal(e.pasos.reduce((a, p, i) => a + (p.ataca ? sostenido(e, d, i) : 0), 0), total);
  }
});
t("lo que se enciende: el recorrido de la escala con sus grados, el acorde de ahora y la nota que toca", () => {
  const e = estudio(abre, { tipo: "mayor", root: "C" }), x = encendidos(e, 4);
  assert.equal(Object.keys(x.ids).length, 8 + e.pasos[4].acorde.length); assert.deepEqual(Object.values(x.ahora), ["5"]); assert.ok(e.pasos[4].acorde.every((a) => x.ids[a.id] === a.rot));
  const v = estudio(abre, { tipo: "mayor", root: "C", forma: "vuelta" }); assert.equal(Object.keys(encendidos(v, 10).ids).length, 8 + v.pasos[10].acorde.length, "sólo el recorrido de ese acorde");
});
t("las tonalidades siguen por quintas, dan toda la vuelta y el nombre se acomoda a la escala", () => {
  for (const tipo of TIPOS_ESTUDIO) { let r = raicesDe(tipo)[0]; const v = new Set(); for (let i = 0; i < 12; i++) { v.add(noteIdx(r)); r = siguienteRaiz(tipo, r); } assert.equal(v.size, 12); assert.equal(r, raicesDe(tipo)[0]); }
  assert.equal(raizEn("menor", "Db"), "C#"); assert.equal(raizEn("mayor", "C#"), "Db");
});
t("en la Práctica guiada: 8 series, con las 12 tonalidades, y cada paso espera la nota y su acorde juntos", () => {
  const s = catalogo().filter((x) => x.grupo === "estudio"); assert.equal(s.length, 8); assert.ok(!s.some((x) => /pent/i.test(x.id)));
  for (const x of s) for (const mano of ["L", "R"]) assert.equal(x.armar(abre, { mano, dir: "sube" }).length, 12, x.id);
  const e = ejercicioEstudio(abre, { tipo: "mayor", root: "C", mano: "L", dir: "sube" }); let st = estadoInicial();
  assert.equal(e.mano, "LR"); const [a, ...resto] = e.pasos[0].notas; st = tocar(e, st, a.id).st; assert.equal(st.paso, 0); for (const n of resto) st = tocar(e, st, n.id).st; assert.equal(st.paso, 1);
});
t("las pentatónicas están entre las escalas de siempre, en una y dos octavas, con sus grados", () => {
  const cat = catalogo(), g = (id, mano) => cat.find((x) => x.id === id).armar(abre, { mano, dir: "sube" });
  assert.equal(g("esc-pentaM", "R").length, 12); assert.equal(g("esc-pentam", "L").length, 12);
  assert.deepEqual(g("esc-pentam", "R")[0].pasos.map((p) => p.notas[0].rot), ["1", "b3", "4", "5", "b7", "8"]);
  const d = g("dos-pentaM", "R"); assert.ok(d.length >= 6); assert.deepEqual(d[0].pasos.map((p) => p.notas[0].rot), ["1", "2", "3", "5", "6", "8", "2", "3", "5", "6", "15"]);
});
t("«Todo el teclado»: la pentatónica entera, sin saltear notas, en las dos manos, los dos fuelles y las doce tonalidades (Mariano, 25-dic)", () => {
  for (const ctx of ctxs) for (const tipo of ["pentaM", "pentam"]) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) {
    const e = estudio(ctx, { tipo, root, mano, todo: true }), q = [tipo, root, mano, ctx.fuelle].join(" "), ms = e.pasos.map((p) => p.esc.midi), ivs = ESC_ENT.find((x) => x.id === tipo).ivs, pc = noteIdx(root);
    const debe = []; for (let m = ms[0]; m <= ms.at(-1); m++) if (ivs.includes((m - pc + 120) % 12)) debe.push(m);
    assert.deepEqual(ms, debe, q); assert.ok(ms.length >= 11, q + ": " + ms.length);
    const tiene = new Set(ctx.items[mano].map((i) => i.midi)), pegada = (d) => { let m = d > 0 ? ms.at(-1) + 1 : ms[0] - 1; while (!ivs.includes((m - pc + 120) % 12)) m += d; return m; };
    assert.ok(!tiene.has(pegada(1)) && !tiene.has(pegada(-1)), q + ": quedó una nota tocable afuera");
    for (const p of e.pasos) { assert.equal(itemDe(ctx, mano, p.esc.id).midi, p.esc.midi); assert.ok(!p.acorde.length); }
    assert.equal(Object.keys(encendidos(e, 0).ids).length, ms.length, q + ": se ven todas a la vez");
    assert.deepEqual(estudio(ctx, { tipo, root, mano, dir: "baja", todo: true }).pasos.map((p) => p.esc.midi), [...ms].reverse()); assert.equal(estudio(ctx, { tipo, root, mano, dir: "ida", todo: true }).pasos.length, ms.length * 2 - 1);
  }
  const cat = catalogo(); for (const id of ["todo-pentaM", "todo-pentam"]) for (const mano of ["L", "R"]) assert.equal(cat.find((x) => x.id === id).armar(abre, { mano, dir: "sube" }).length, 12);
});
// ─── estudio-4 (25-dic-2026, Mariano): todo el teclado, ida y vuelta, abriendo y cerrando, y melodías a saltos ───
const TODAS = (f) => { for (const tipo of TIPOS_ESTUDIO) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) f({ tipo, root, mano }, [tipo, root, mano].join(" ")); };
const suena = (e, q) => { for (const p of e.pasos) { const c = ctxs.find((x) => x.fuelle === p.fue); assert.equal(itemDe(c, e.mano, p.esc.id).midi, p.esc.midi, q); for (const a of p.acorde) assert.equal(itemDe(c, a.mano, a.id).midi, a.midi, q); assert.ok(encendidos(e, e.pasos.indexOf(p)).ids[p.esc.id], q + ": la nota que toca está encendida"); } };
t("ida y vuelta por todo el teclado: de la tónica arriba de todo, hasta el fondo y de vuelta a la tónica, sin saltear ninguna; primero entera abriendo y después entera cerrando", () => {
  let octavas = 99;
  TODAS((o, q) => {
    const e = estudio(abre, { ...o, dir: "ida", todo: true, fue: "dos" }); assert.ok(e, q); suena(e, q);
    const k = e.pasos.findIndex((p) => p.fue === "cierra"); assert.ok(k > 0 && e.pasos.slice(k).every((p) => p.fue === "cierra"), q + ": cambia una sola vez");
    [e.pasos.slice(0, k), e.pasos.slice(k)].forEach((l, i) => {
      const ms = l.map((p) => p.esc.midi), up = tramoDe([ctxs[i]], o.mano, o.tipo, o.root).map((x) => x.m), dn = o.tipo === "menorM" ? tramoDe([ctxs[i]], o.mano, "menor", o.root).map((x) => x.m) : up;
      assert.equal(ms[0] % 12, noteIdx(o.root), q); assert.equal(ms.at(-1), ms[0], q + ": termina donde empezó"); assert.equal(Math.max(...ms), up.at(-1), q); assert.equal(Math.min(...ms), Math.min(dn[0], ms[0]), q);
      if (o.tipo !== "menorM") assert.deepEqual([...new Set(ms)].sort((a, b) => a - b), up, q + ": pasa por todas"); octavas = Math.min(octavas, (Math.max(...ms) - Math.min(...ms)) / 12);
    });
  });
  assert.ok(octavas >= 1.9, "de dos a tres octavas: la más corta es " + octavas.toFixed(2));
  assert.deepEqual(ordenar([5, 7, 8, 9].map((m) => ({ m, deg: m === 7 ? 0 : 1 })), [5, 7, 8, 9].map((m) => ({ m })), "ida").map((x) => x.m), [7, 8, 9, 8, 7, 5, 7]);
});
t("con acordes en todo el teclado: cada nota con el acorde de su grado, tríadas y séptimas; la melódica baja como la natural", () => {
  for (const tipo of ["mayor", "menor", "menorA", "menorM"]) for (const root of raicesDe(tipo)) for (const mano of ["R", "L"]) for (const sept of [false, true]) for (const fue of ["dos", "cuatro"]) {
    const e = estudio(abre, { tipo, root, mano, dir: "ida", todo: true, sept, fue }), q = [tipo, root, mano, sept, fue].join(" "); assert.ok(e, q); suena(e, q);
    for (const p of e.pasos) assert.equal(p.romano, acordesDeEscala(p.tipo, root, sept).find((c) => noteIdx(c.ac.root) === p.esc.midi % 12).romano, q);
  }
  const m = estudio(abre, { tipo: "menorM", root: "A", dir: "ida", todo: true, sin: true }).pasos; assert.ok(m.every((p) => !p.acorde.length)); assert.deepEqual([...new Set(m.map((p) => p.tipo))], ["menorM", "menor"]);
});
t("cada cuatro notas cambia el fuelle, y todas esas notas están en los dos", () => {
  TODAS((o, q) => { for (const todo of [true, false]) {
    const e = estudio(abre, { ...o, dir: "ida", todo, fue: "cuatro" }); assert.ok(e, q); suena(e, q); e.pasos.forEach((p, i) => assert.equal(p.fue, Math.floor(i / 4) % 2 ? "cierra" : "abre", q));
    for (const p of e.pasos) for (const c of ctxs) assert.ok(c.items[o.mano].some((i) => i.midi === p.esc.midi), q); if (!todo) assert.equal(new Set(e.pasos.filter((p) => p.tipo === o.tipo).map((p) => p.esc.midi)).size >= ESC_ENT.find((x) => x.id === o.tipo).ivs.length + 1, true, q);
  } });
  const e = estudio(abre, { dir: "ida", todo: true, fue: "cuatro" }); assert.deepEqual([0, 1, 2, 3, 4].map((i) => faltaParaCambiar(e, i)), [4, 3, 2, 1, 4]); assert.equal(faltaParaCambiar(e, e.pasos.length - 1), 0); assert.equal(faltaParaCambiar(estudio(abre, {}), 0), 0);
});
t("las melodías a saltos no son la escala: 32 notas, nunca la misma dos veces seguidas ni más de dos pasos para el mismo lado, saltos de hasta una octava, de tónica a tónica", () => {
  TODAS((o, q) => { for (const todo of [true, false]) for (const fue of ["dos", "cuatro"]) for (const semilla of [1, 2, 3, 77]) {
    const e = estudio(abre, { ...o, todo, saltos: true, fue, semilla }); assert.ok(e, q); suena(e, q);
    const partes = fue === "dos" ? [e.pasos.slice(0, 32), e.pasos.slice(32)] : [e.pasos]; assert.equal(e.pasos.length, 32 * partes.length);
    for (const l of partes) {
      const ms = l.map((p) => p.esc.midi), d = ms.slice(1).map((m, i) => m - ms[i]); assert.equal(ms[0] % 12, noteIdx(o.root), q); assert.equal(ms.at(-1) % 12, noteIdx(o.root), q);
      assert.ok(d.every((x) => x), q + ": repite"); assert.ok(d.slice(0, -1).every((x) => Math.abs(x) <= 12), q + ": " + d); 
      const medio = d.slice(0, -1); assert.ok(!medio.some((x, i) => i > 1 && Math.sign(x) === Math.sign(medio[i - 1]) && Math.sign(x) === Math.sign(medio[i - 2])), q + ": corre como escala " + ms);
    }
    if (todo) assert.ok(new Set(partes[0].map((p) => p.esc.midi)).size >= Object.keys(encendidos(e, 0).ids).length * 0.7, q + ": usa la mayor parte del teclado");
  } });
  const m = (semilla) => estudio(abre, { tipo: "pentam", root: "A", todo: true, saltos: true, semilla }).pasos.map((p) => p.esc.midi).join(); assert.equal(m(5), m(5)); assert.notEqual(m(5), m(6));
  assert.equal(saltar(tramoDe([abre], "R", "pentam", "A"), 9).length, 32);
});
t("en los saltos se ven encendidas todas las notas que hay para usar, y en los estudios largos hay un botón por nota de la escala", () => {
  const e = estudio(abre, { tipo: "pentam", root: "A", todo: true, saltos: true }); assert.equal(Object.keys(encendidos(e, 3).ids).length, tramoDe([abre], "R", "pentam", "A").length);
  assert.deepEqual(grados(e).map((g) => g.x.romano), ["1", "b3", "4", "5", "b7"]); assert.deepEqual(grados(estudio(abre, { dir: "ida", todo: true, fue: "dos" })).map((g) => g.x.nombre), ["Do", "Rem", "Mim", "Fa", "Sol", "Lam", "Si°"]);
});
t("una escala sobre cada acorde, abriendo y cerrando; y el compás cierra también en los estudios largos, justo antes de dar vuelta el fuelle", () => {
  for (const tipo of ["mayor", "menorA"]) for (const mano of ["R", "L"]) { const e = estudio(abre, { tipo, root: raicesDe(tipo)[0], mano, forma: "vuelta", fue: "cuatro", todo: true, saltos: true }); suena(e, tipo); assert.equal(e.pasos.length, 128); assert.equal(e.pasos.filter((p) => p.fue === "cierra").length, 64); }
  for (const tipo of TIPOS_ESTUDIO) for (const saltos of [false, true]) for (const fue of ["dos", "cuatro"]) for (const fig of [4, 2, 1, 0.5, 0.25]) {
    const e = estudio(abre, { tipo, root: raicesDe(tipo)[0], dir: "ida", todo: true, saltos, fue }), d = duraciones(e, fig), c = fig < 0.5 ? 2 : 4, suma = (l) => l.reduce((a, b) => a + b, 0); assert.equal(suma(d) % c, 0);
    if (fue === "dos") assert.equal(suma(d.slice(0, e.pasos.findIndex((p) => p.fue === "cierra"))) % c, 0);
  }
});
console.log(`\n${ok} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
