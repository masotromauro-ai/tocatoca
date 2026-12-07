// pruebas/estadisticas.mjs — la lógica de las estadísticas (public/cuenta/estadisticas.js) con días inventados y una base de mentira.
// Sin npm ni navegador: node pruebas/estadisticas.mjs
import * as E from "../public/cuenta/estadisticas.js";
let pasadas = 0, fallidas = 0;
const ok = (c, m) => { if (c) pasadas++; else { fallidas++; console.log("✖", m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const cerca = (a, b) => Math.abs(a - b) < 0.051;

const HOY = "2026-12-07";
// fechas
ok(E.diasAtras(HOY, 0) === HOY && E.diasAtras(HOY, 1) === "2026-12-06" && E.diasAtras(HOY, 7) === "2026-11-30" && E.diasAtras("2026-03-01", 1) === "2026-02-28", "diasAtras cruza meses");
ok(E.diasEntre("2026-11-30", HOY) === 7 && E.diasEntre(HOY, HOY) === 0 && E.diasEntre("2025-12-31", "2026-01-02") === 2, "diasEntre");
ok(E.desdeLectura(HOY) === E.diasAtras(HOY, 55), "se leen los últimos 56 días");
ok(E.hoyLocal(new Date(2026, 11, 7, 23, 59).getTime()) === "2026-12-07", "hoyLocal usa el calendario del aparato");

// sin datos
const vacio = E.resumir([], HOY);
ok(vacio.min7 === 0 && vacio.dias30 === 0 && vacio.ult === null && vacio.sinEntrar === null && vacio.prec === null && vacio.racha === 0, "sin días no hay nada (ni precisión inventada)");
ok(E.inactivo(vacio) && E.hace(null) === "todavía no practicó", "quien nunca practicó figura como inactivo");
ok(vacio.semanas.length === 8 && vacio.semanas.every((s) => s.min === 0), "ocho semanas, todas en cero");

// un alumno con práctica
const dia = (n, extra) => ({ id: E.diasAtras(HOY, n), ...extra });
const docs = [
  dia(0, { min: { guiada: 10, cancion: 5 }, ingresos: 1, ej: { "escalas-mayor": { a: 8, f: 2 } }, notas: { 0: { a: 4, f: 0 }, 6: { a: 1, f: 4 } } }),
  dia(1, { min: { guiada: 20 }, ingresos: 1, ej: { "escalas-mayor": { a: 5, f: 5 } }, notas: { 6: { a: 1, f: 4 } } }),
  dia(2, { min: { cancion: 15 }, ingresos: 1 }),
  dia(4, { min: { guiada: 30 }, ingresos: 1 }),
  dia(10, { min: { colors: 7.5 }, ingresos: 2 }),
  dia(40, { min: { teoria: 12 }, ingresos: 1 }),
  dia(70, { min: { teoria: 99 }, ingresos: 1 }),            // fuera de la ventana: no cuenta
  { id: "hoy", min: { guiada: 99 } },                          // un id que no es fecha: se ignora
];
const r = E.resumir(docs, HOY);
ok(cerca(r.min7, 80), "minutos de los últimos 7 días: " + r.min7);
ok(cerca(r.min30, 87.5), "minutos de los últimos 30 días: " + r.min30);
ok(r.dias7 === 4 && r.dias30 === 5, `días con práctica: ${r.dias7} / ${r.dias30}`);
ok(r.racha === 3, "la racha cuenta hoy, ayer y anteayer: " + r.racha);
ok(r.ult === HOY && r.sinEntrar === 0 && E.hace(0) === "hoy" && E.hace(1) === "ayer" && E.hace(5) === "hace 5 días", "última vez y cómo se dice");
ok(r.aciertos === 13 && r.fallos === 7 && cerca(r.prec * 100, 65) , "precisión: 13 de 20 → " + E.pct(r.prec));
ok(E.pct(r.prec) === "65 %" && E.pct(null) === "—", "el porcentaje se redondea; sin datos es «—»");
ok(igual(r.porHerr.map((h) => h.id), ["guiada", "cancion", "colors"]) && r.porHerr[0].min === 60, "minutos por herramienta, de más a menos (la de hace 40 días y la ajena no entran)");
ok(r.notas[0].a === 4 && r.notas[0].prec === 1 && r.notas[6].a === 2 && r.notas[6].f === 8 && r.notas[3].prec === null, "precisión por nota");
ok(igual(r.flojas.map((n) => n.nota), [6]), "las notas flojas son las de menos del 80 % con al menos 5 respuestas: " + JSON.stringify(r.flojas.map((n) => n.nota)));
ok(r.ejercicios.length === 1 && r.ejercicios[0].id === "escalas-mayor" && r.ejercicios[0].f === 7, "ejercicios con más fallos");
ok(r.semanas[7].min === 80 && r.semanas[6].min === 7.5 && r.semanas.slice(0, 5).some((s) => s.min === 12) && !r.semanas.some((s) => s.min === 99), "minutos por semana (la última es la de los últimos 7 días)");
ok(r.ingresos30 === 6, "ingresos de 30 días: " + r.ingresos30);

// racha: si hoy todavía no practicó, la racha de ayer sigue viva; si faltó ayer, se corta
const r2 = E.resumir([dia(1, { min: { guiada: 5 } }), dia(2, { min: { guiada: 5 } })], HOY);
ok(r2.racha === 2 && r2.sinEntrar === 1, "la racha de ayer sigue viva aunque hoy no haya practicado");
ok(E.resumir([dia(2, { min: { guiada: 5 } })], HOY).racha === 0, "si faltó ayer la racha se corta");
// un ingreso sin práctica: entró, pero no practicó
const r3 = E.resumir([dia(0, { ingresos: 1 })], HOY);
ok(r3.dias7 === 0 && r3.ult === HOY && r3.racha === 0, "entrar sin practicar no suma un día de práctica");
ok(E.estado(0.9) === "bien" && E.estado(0.7) === "regular" && E.estado(0.3) === "mal" && E.estado(null) === "sin", "estado por color");
ok(E.nombreHerramienta("guiada") === "Práctica guiada" && E.nombreHerramienta("xyz") === "xyz" && E.NOTAS.length === 12, "nombres");

// el grupo
const A = { id: "a", nombre: "Ana" }, B = { id: "b", nombre: "Beto" }, C = { id: "c", nombre: "Carla" };
const filas = [{ alumno: A, r }, { alumno: B, r: E.resumir([dia(9, { min: { guiada: 4 } })], HOY) }, { alumno: C, r: vacio }];
const g = E.resumirGrupo(filas);
ok(g.total === 3 && g.activos === 1 && cerca(g.min7, 80), "el grupo: 3 alumnos, 1 practicó esta semana");
ok(igual(g.inactivos.map((f) => f.alumno.id), ["b", "c"]), "inactivos: Beto (hace 9 días) y Carla (nunca)");
ok(g.herramientas[0].id === "guiada" && cerca(g.prec, 0.65), "herramienta más usada y precisión del grupo");
ok(E.resumirGrupo([]).total === 0 && E.resumirGrupo([]).prec === null, "un grupo vacío no rompe");
ok(igual(E.ordenar(filas, "practica").map((f) => f.alumno.id), ["a", "b", "c"]), "orden: más práctica primero");
ok(igual(E.ordenar(filas, "reciente").map((f) => f.alumno.id), ["c", "b", "a"]), "orden: el que entró hace más, primero (el que nunca, al tope)");
ok(igual(E.ordenar(filas, "nombre").map((f) => f.alumno.id), ["a", "b", "c"]) && E.ordenar(filas, "raro").length === 3, "orden por nombre y uno desconocido no rompe");

// la lectura de la base (de mentira)
const BD = {
  "progreso/a/dias/2026-12-07": { min: { guiada: 3 } }, "progreso/a/dias/2026-10-01": { min: { guiada: 9 } }, "progreso/a/dias/2026-12-01": { min: { cancion: 2 } },
  "progreso/b/dias/2026-12-06": { min: { colors: 1 } },
};
let consultas = [];
const F = {
  collection: (_d, ...p) => ({ coleccion: p.join("/") }), documentId: () => "__id__",
  where: (c, op, v) => ({ c, op, v }), query: (col, w) => ({ ...col, w }),
  getDocs: async (q) => {
    consultas.push(q.coleccion);
    if (q.coleccion === "progreso/z/dias") throw Object.assign(new Error("no"), { code: "permission-denied" });
    const pre = q.coleccion + "/";
    return { docs: Object.keys(BD).filter((k) => k.startsWith(pre) && (!q.w || k.slice(pre.length) >= q.w.v)).map((k) => ({ id: k.slice(pre.length), data: () => BD[k] })) };
  },
};
const lector = E.crearLector({ F, db: {} });
const dd = await lector.dias("a", "2026-11-01");
ok(dd.length === 2 && dd.every((x) => x.id >= "2026-11-01") && dd.some((x) => x.id === "2026-12-07"), "se leen sólo los días desde la fecha pedida");
const todos = await lector.diasDe([{ id: "a" }, { id: "b" }, { id: "z" }], "2026-11-01");
ok(todos.filas.length === 3 && todos.fallaron.join() === "z" && todos.filas[2].docs.length === 0 && todos.filas[1].docs.length === 1, "uno que la base no deja leer no rompe a los demás y se avisa");
const sinFiltro = E.crearLector({ F: { ...F, documentId: undefined }, db: {} });
ok((await sinFiltro.dias("a", "2026-11-01")).length === 3, "sin filtros disponibles lee todo (y se recorta al resumir)");
ok(E.resumir(await sinFiltro.dias("a", "x"), "2026-12-07").min30 === 5 && true, "…y resumir deja afuera lo viejo");

console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
