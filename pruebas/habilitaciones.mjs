// pruebas/habilitaciones.mjs — la lógica de las habilitaciones (public/cuenta/habilitaciones.js) y su acceso a la base
// (habilitaciones-datos.js) contra una base de mentira en memoria. Sin npm ni navegador: node pruebas/habilitaciones.mjs
import * as H from "../public/cuenta/habilitaciones.js";
import { crearApi } from "../public/cuenta/habilitaciones-datos.js";
let pasadas = 0, fallidas = 0;
const ok = (c, m) => { if (c) pasadas++; else { fallidas++; console.log("✖", m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── lo puro ──
ok(igual(H.IDS, ["teoria", "codigo", "bandoneon", "entrenador", "chord", "prog", "biblioteca", "modos", "acordeon"]), "el catálogo lleva los ids de las pestañas (sin 🎓 Mi clase desde el 11-dic-2026)");
ok(H.CATALOGO.every((x) => x.etiqueta && x.icono && x.texto), "cada herramienta tiene etiqueta, ícono y texto");
ok(igual(H.limpiar(["modos", "magia", "teoria", "teoria"]), ["teoria", "modos"]), "limpiar saca lo desconocido y lo repetido, en el orden del catálogo");
ok(igual(H.limpiar(null), []) && igual(H.limpiar("x"), []), "limpiar tolera cualquier cosa");
ok(H.perfilDe([]) === "basico" && H.perfilDe(["codigo", "teoria"]) === "teoria" && H.perfilDe(H.PERFILES.completo.extras) === "completo" && H.perfilDe(["modos"]) === "personalizado", "el perfil sale de la lista");
ok(H.PERFILES.completo.extras.join() === H.IDS.join() && H.perfilDe(H.IDS) === "completo" && !H.limpiar(["escuela", "teoria"]).includes("escuela"), "«Completo» es todo el catálogo, y un «escuela» viejo de la base se descarta al limpiar");
ok(igual(H.vigente(null).extras, []) && H.vigente(null).perfil === "basico", "sin documento el alumno es básico");
ok(igual(H.vigente({ extras: ["teoria", "x"], pedido: { extras: ["modos"], estado: "pendiente" } }).extras, ["teoria"]), "lo vigente no mira el pedido");
ok(!!H.pendiente({ pedido: { estado: "pendiente" } }) && !H.pendiente({ pedido: { estado: "rechazado" } }) && !H.pendiente(null), "pendiente");
ok(!!H.rechazado({ pedido: { estado: "rechazado" } }) && !H.rechazado({ pedido: { estado: "pendiente" } }), "rechazado");
const d = H.diferencia(["teoria", "codigo"], ["codigo", "entrenador"]);
ok(igual(d, { suma: ["entrenador"], quita: ["teoria"] }), "la diferencia dice qué suma y qué quita");
ok(H.resumen(d) === "Suma Entrenador · Quita Teoría" && H.resumen(H.diferencia([], [])) === "Sin cambios" && H.sinCambios(H.diferencia(["modos"], ["modos"])), "el resumen se lee en castellano");
const adm = { id: "A", rol: "admin", activo: true }, prof = { id: "P", rol: "docente", activo: true }, prof2 = { id: "Q", rol: "docente", activo: true };
const alu = { id: "S", rol: "alumno", activo: true, docente: "P" }, aluSin = { id: "T", rol: "alumno", activo: true };
ok(H.comoActua(adm, alu) === "directo" && H.comoActua(adm, aluSin) === "directo", "el administrador habilita directo a cualquiera");
ok(H.comoActua(prof, alu) === "propone", "el profesor propone para SU alumno");
ok(H.comoActua(prof2, alu) === null && H.comoActua(prof, aluSin) === null, "el profesor no actúa sobre un alumno ajeno ni sin profesor");
ok(H.comoActua(alu, alu) === null && H.comoActua(null, alu) === null && H.comoActua({ ...adm, activo: false }, alu) === null, "un alumno, nadie o un suspendido no habilitan");
ok(H.comoActua(adm, prof) === null, "sólo se habilita a alumnos");
const dv = H.docVigente(["modos", "teoria"], adm, 5);
ok(igual(Object.keys(dv).sort(), ["aprobadoEn", "aprobadoPor", "extras", "perfil"]) && igual(dv.extras, ["teoria", "modos"]) && dv.aprobadoPor === "A", "el documento vigente tiene la forma de las reglas");
const dp = H.docPedido(["teoria"], prof, 6);
ok(igual(Object.keys(dp).sort(), ["en", "estado", "extras", "perfil", "por"]) && dp.estado === "pendiente" && dp.por === "P", "el pedido tiene la forma de las reglas");
const dr = H.docRechazo(dp, "  todavía no  ", adm, 7);
ok(dr.estado === "rechazado" && dr.nota === "todavía no" && dr.resueltoPor === "A" && H.docRechazo(dp, "x".repeat(500), adm, 7).nota.length === 200, "el rechazo lleva su nota (hasta 200 letras)");
const lr = H.lineaRegistro("propuso", { yo: prof, extras: ["teoria"], antes: [], ahora: 8 });
ok(igual(Object.keys(lr).sort(), ["de", "en", "extras", "perfil", "por", "tipo"]) && !("nota" in lr), "la línea del registro, sin nota si no hay");
ok(H.lineaRegistro("rechazo", { yo: adm, extras: [], antes: [], nota: "no", ahora: 9 }).nota === "no", "con nota si hay");
const gente = [adm, prof, alu, aluSin, { id: "Z", rol: "alumno", activo: false, docente: "P" }, { id: "Y", rol: "docente", activo: false }];
ok(igual(H.alumnosDe(gente, "P").map((x) => x.id), ["S"]), "los alumnos de un profesor son sólo los activos suyos");
ok(igual(H.sinProfesor(gente).map((x) => x.id), ["T"]), "los que no tienen profesor");
ok(igual(H.posiblesProfesores(gente).map((x) => x.id), ["A", "P"]), "pueden ser profesor el docente y el administrador activos");

// ── el acceso a la base, contra una de mentira ──
function baseFalsa(inicial = {}) {
  const datos = { ...inicial }; let n = 0; const lotes = [];
  const clave = (r) => r.ruta;
  const F = {
    doc: (_db, ...p) => (p.length ? { ruta: p.join("/") } : { ruta: "?" }),
    collection: (_db, ...p) => ({ coleccion: p.join("/") }),
    getDoc: async (r) => ({ exists: () => clave(r) in datos, data: () => datos[clave(r)] }),
    getDocs: async (c) => { const pre = c.coleccion + "/"; const docs = Object.keys(datos).filter((k) => k.startsWith(pre) && !k.slice(pre.length).includes("/")).map((k) => ({ id: k.slice(pre.length), data: () => datos[k] })); return { docs }; },
    updateDoc: async (r, v) => { datos[clave(r)] = { ...(datos[clave(r)] || {}), ...v }; },
    deleteField: () => "__borrar__",
    onSnapshot: (r, f) => { f({ exists: () => clave(r) in datos, data: () => datos[clave(r)] }); return () => {}; },
    writeBatch: () => { const ops = []; const l = {
      set: (r, v) => { ops.push(() => { datos[r.ruta === "?" ? "?" + (++n) : r.ruta] = v; }); },
      delete: (r) => { ops.push(() => { delete datos[r.ruta]; }); },
      update: (r, v) => { ops.push(() => { const x = { ...(datos[r.ruta] || {}) }; for (const [k, val] of Object.entries(v)) { if (val === "__borrar__") delete x[k]; else x[k] = val; } datos[r.ruta] = x; }); },
      commit: async () => { lotes.push(ops.length); ops.forEach((f) => f()); } }; return l; },
  };
  // el documento nuevo del registro: doc(collection(...)) sin id → un id propio
  const docOrig = F.doc; F.doc = (db, ...p) => (db && db.coleccion ? { ruta: db.coleccion + "/r" + (++n) } : docOrig(db, ...p));
  const collOrig = F.collection; F.collection = (db, ...p) => collOrig(db, ...p);
  return { F, db: {}, datos, lotes };
}
const T = () => 1000;
{ // el administrador habilita directo
  const b = baseFalsa(); const api = crearApi(b, adm, T);
  const como = await api.guardar(alu, null, ["teoria", "codigo"]);
  ok(como === "directo", "el administrador habilita directo");
  ok(igual(b.datos["habilitaciones/S"], { perfil: "teoria", extras: ["teoria", "codigo"], aprobadoPor: "A", aprobadoEn: 1000 }), "queda lo vigente, sin pedido");
  const reg = Object.entries(b.datos).filter(([k]) => k.startsWith("habilitaciones/S/registro/"));
  ok(reg.length === 1 && reg[0][1].tipo === "habilito" && reg[0][1].por === "A", "y su línea del registro (en el mismo lote: sin registro no hay cambio)");
  ok(b.lotes.length === 1 && b.lotes[0] === 2, "cambio y registro viajan en UN lote");
}
{ // el profesor propone (fuera de su límite, v17); el alumno sigue viendo lo vigente; el administrador aprueba
  const b = baseFalsa({ "habilitaciones/S": H.docVigente(["teoria"], adm, 1), "habilitaciones/P": H.docVigente(["teoria"], adm, 1) });
  const p = crearApi(b, prof, T), a = crearApi(b, adm, () => 2000);
  const como = await p.guardar(alu, b.datos["habilitaciones/S"], ["teoria", "entrenador"]);
  ok(como === "propone", "el profesor propone");
  ok(igual(H.vigente(b.datos["habilitaciones/S"]).extras, ["teoria"]), "lo vigente sigue igual mientras no se apruebe");
  ok(H.pendiente(b.datos["habilitaciones/S"]).por === "P", "queda un pedido pendiente a su nombre");
  await a.resolver("S", b.datos["habilitaciones/S"], true);
  ok(igual(H.vigente(b.datos["habilitaciones/S"]).extras, ["teoria", "entrenador"]) && !("pedido" in b.datos["habilitaciones/S"]), "al aprobar pasa a vigente y el pedido desaparece");
  ok(b.datos["habilitaciones/S"].aprobadoPor === "A" && b.datos["habilitaciones/S"].aprobadoEn === 2000, "queda quién aprobó y cuándo");
  const tipos = (await a.registro("S")).map((x) => x.tipo);
  ok(igual(tipos, ["aprobo", "propuso"]), "el registro: propuso y aprobó, lo nuevo primero: " + tipos);
}
{ // rechazo con nota; el profesor lo ve; el alumno sigue igual
  const b = baseFalsa({ "habilitaciones/S": H.docVigente(["teoria"], adm, 1), "habilitaciones/P": H.docVigente(["teoria"], adm, 1) });
  const p = crearApi(b, prof, T), a = crearApi(b, adm, () => 3000);
  await p.guardar(alu, b.datos["habilitaciones/S"], ["modos"]);
  await a.resolver("S", b.datos["habilitaciones/S"], false, "Todavía no ve acordes");
  const dd = b.datos["habilitaciones/S"];
  ok(igual(H.vigente(dd).extras, ["teoria"]), "al rechazar lo vigente no cambia");
  ok(!!H.rechazado(dd) && H.rechazado(dd).nota === "Todavía no ve acordes" && !H.pendiente(dd), "queda el pedido rechazado con su nota");
  // y el profesor puede volver a proponer: el pedido nuevo REEMPLAZA al rechazado
  await p.guardar(alu, dd, ["modos", "teoria"]);
  ok(!!H.pendiente(b.datos["habilitaciones/S"]) && !("nota" in b.datos["habilitaciones/S"].pedido), "un pedido nuevo reemplaza al rechazado (sin arrastrar la nota)");
  await p.retirar(alu, b.datos["habilitaciones/S"]);
  ok(!("pedido" in b.datos["habilitaciones/S"]) && igual(H.vigente(b.datos["habilitaciones/S"]).extras, ["teoria"]), "el profesor retira su pedido: queda lo vigente");
}
{ // v17: dentro de su límite (o sin límite) el profesor habilita DIRECTO, y queda en el registro a su nombre
  const b = baseFalsa({ "habilitaciones/S": H.docVigente(["acordeon"], adm, 1), "habilitaciones/P": H.docVigente(["teoria", "entrenador"], adm, 1) });
  const p = crearApi(b, prof, T), a = crearApi(b, adm, () => 5000);
  ok(await p.comoGuarda(alu, b.datos["habilitaciones/S"], ["acordeon", "teoria", "entrenador:notas"]) === "directo", "dentro del límite (y con lo que ya tenía), directo");
  ok(await p.comoGuarda(alu, b.datos["habilitaciones/S"], ["teoria", "bandoneon"]) === "propone", "fuera del límite, propone");
  ok(await p.guardar(alu, b.datos["habilitaciones/S"], ["acordeon", "teoria"]) === "directo" && igual(H.vigente(b.datos["habilitaciones/S"]).extras, ["teoria", "acordeon"]) && b.datos["habilitaciones/S"].aprobadoPor === "P", "lo vigente queda a nombre del profesor, al instante");
  ok((await a.registro("S"))[0].tipo === "habilito", "y en el registro dice «habilitó»");
  await a.guardarLimite("P", null);
  ok(!("habilitaciones/P" in b.datos) && await p.limite() === null && await p.comoGuarda(alu, b.datos["habilitaciones/S"], ["bandoneon"]) === "directo", "sin límite, el profesor puede todo");
  await a.guardarLimite("P", ["codigo"]);
  ok(igual(await p.limite(), ["codigo"]) && (await a.registro("P")).some((x) => x.nota === "Límite del profesor"), "el administrador le pone un límite (y queda anotado)");
  let e = null; try { await p.guardarLimite("P", ["teoria"]); } catch (x) { e = x; } ok(e && e.code === "permission-denied", "el profesor no cambia su límite");
  const ana = { id: "S", rol: "alumno", activo: true, docente: "P" }; b.datos["usuarios/S"] = { ...ana };
  await p.guardarNivel(ana, "intermedio"); ok(b.datos["usuarios/S"].nivel === "intermedio", "su profesor le pone el nivel");
  let e2 = null; try { await p.guardarNivel(ana, "experto"); } catch (x) { e2 = x; } ok(!!e2, "un nivel que no existe, no");
  let e3 = null; try { await crearApi(b, prof2, T).guardarNivel(ana, "avanzado"); } catch (x) { e3 = x; } ok(e3 && e3.code === "permission-denied", "otro profesor, no");
  ok(await a.niveles() === null, "sin paquetes guardados, null (rige el de base)");
  b.F.setDoc = async (r, v) => { b.datos[r.ruta] = v; };
  await a.guardarNiveles({ inicial: { extras: ["teoria"], series: ["g:lineas"] } });
  ok(igual((await a.niveles()).inicial, { extras: ["teoria"], series: ["g:lineas"] }) && (await a.niveles()).por === "A", "el administrador guarda los paquetes");
  let e4 = null; try { await p.guardarNiveles({}); } catch (x) { e4 = x; } ok(e4 && e4.code === "permission-denied", "el profesor no arma los niveles");
}
{ // simple-1 (21-dic-2026): el ajuste por alumno: agregar y quitar ejercicios y herramientas
  const b = baseFalsa({ "habilitaciones/S": H.docVigente(["teoria"], adm, 1) });
  const p = crearApi(b, prof, T), a = crearApi(b, adm, () => 7000), ana = { id: "S", rol: "alumno", activo: true, docente: "P" };
  ok(await p.guardarAjuste(ana, b.datos["habilitaciones/S"], { series: ["acor-M"], sacar: ["esc-mayor", "teoria"] }) === true, "el profesor del alumno le agrega y le quita");
  const d = b.datos["habilitaciones/S"];
  ok(igual(d.series, ["acor-M"]) && igual(d.sacar, ["esc-mayor", "teoria"]) && igual(H.vigente(d).extras, ["teoria"]), "se guarda en su documento, sin tocar lo vigente");
  const r = (await a.registro("S"))[0];
  ok(r.tipo === "habilito" && /Agrega acor-M/.test(r.nota) && /Quita esc-mayor, teoria/.test(r.nota), "y queda en el registro con qué agregó y qué quitó: " + r.nota);
  ok(await p.guardarAjuste(ana, d, { series: ["acor-M"], sacar: ["esc-mayor", "teoria"] }) === false, "sin cambios no escribe ni anota");
  b.F.setDoc = async (rf, v) => { b.datos[rf.ruta] = v; };
  await a.guardar(ana, b.datos["habilitaciones/S"], ["teoria", "codigo"]);
  ok(igual(b.datos["habilitaciones/S"].series, ["acor-M"]) && igual(b.datos["habilitaciones/S"].sacar, ["esc-mayor", "teoria"]), "guardar las herramientas después no pierde el ajuste");
  let e1 = null; try { await crearApi(b, prof2, T).guardarAjuste(ana, d, { series: [], sacar: [] }); } catch (x) { e1 = x; } ok(e1 && e1.code === "permission-denied", "otro profesor no ajusta");
  await a.guardarAjuste(ana, b.datos["habilitaciones/S"], { series: ["<x>", "acor-M"], sacar: [] });
  ok(igual(b.datos["habilitaciones/S"].series, ["acor-M"]) && igual(b.datos["habilitaciones/S"].sacar, []), "sólo ids con forma de id; y volver a darle lo quitado lo saca de la lista");
}
{ // lo que NO se puede
  const b = baseFalsa(); const p = crearApi(b, prof2, T), q = crearApi(b, prof, T);
  let e1 = null, e2 = null, e3 = null;
  try { await p.guardar(alu, null, ["modos"]); } catch (e) { e1 = e; }
  ok(e1 && e1.code === "permission-denied" && !Object.keys(b.datos).length, "un profesor no puede tocar a un alumno ajeno (y no se escribe nada)");
  try { await q.resolver("S", { pedido: { estado: "pendiente", extras: [] } }, true); } catch (e) { e2 = e; }
  ok(e2 && e2.code === "permission-denied", "un profesor no aprueba su propio pedido");
  try { await crearApi(b, adm, T).resolver("S", H.docVigente([], adm, 1), true); } catch (e) { e3 = e; }
  ok(!!e3, "no se aprueba lo que no está pendiente");
  let e4 = null; try { await q.asignarProfesor("S", "P"); } catch (e) { e4 = e; }
  ok(e4 && e4.code === "permission-denied", "un profesor no se asigna alumnos");
}
{ // asignar profesor y listar
  const b = baseFalsa({ "usuarios/S": { rol: "alumno", activo: true, nombre: "Ana" }, "usuarios/P": { rol: "docente", activo: true } });
  const a = crearApi(b, adm, T);
  await a.asignarProfesor("S", "P");
  ok(b.datos["usuarios/S"].docente === "P" && b.datos["usuarios/S"].nombre === "Ana", "el administrador asigna profesor sin pisar el resto de la ficha");
  await a.asignarProfesor("S", "");
  ok(b.datos["usuarios/S"].docente === "", "y lo puede sacar");
  const gente2 = await a.personas();
  ok(gente2.length === 2 && gente2.some((x) => x.id === "S"), "lista las personas");
}
{ // un profesor lee los documentos uno por uno, sólo de sus alumnos
  const b = baseFalsa({ "habilitaciones/S": H.docVigente(["modos"], adm, 1), "habilitaciones/X": H.docVigente(["teoria"], adm, 1) });
  const m = await crearApi(b, prof, T).habilitaciones([alu, { id: "X", rol: "alumno", docente: "Q" }]);
  ok(Object.keys(m).join() === "S", "el profesor trae sólo los de sus alumnos");
  const m2 = await crearApi(b, adm, T).habilitaciones([]);
  ok(Object.keys(m2).sort().join() === "S,X", "el administrador trae todos");
}
// ── etapa 7: el Entrenador modo por modo ──
ok(igual(H.MODOS, ["forma", "lineas", "notas", "colores", "escalas", "acordes"]) && H.idModo("escalas") === "entrenador:escalas", "los seis modos del Entrenador y su id");
ok(igual(H.limpiar(["entrenador:acordes", "teoria", "entrenador:forma", "entrenador:magia"]), ["teoria", "entrenador:forma", "entrenador:acordes"]), "limpiar deja los modos en orden y saca los que no existen");
ok(igual(H.limpiar(["entrenador", "entrenador:forma"]), ["entrenador"]), "con el Entrenador entero, los modos sobran");
ok(igual(H.limpiar(H.MODOS.map(H.idModo)), ["entrenador"]), "los seis modos juntos son el Entrenador entero");
ok(igual(H.alternar([], "entrenador:notas"), ["entrenador:notas"]) && igual(H.alternar(["entrenador:notas"], "entrenador:notas"), []), "se marca y se desmarca un modo");
ok(igual(H.alternar(["entrenador"], "entrenador:notas"), ["entrenador:forma", "entrenador:lineas", "entrenador:colores", "entrenador:escalas", "entrenador:acordes"]), "sacar un modo con el Entrenador entero deja los otros cinco");
ok(igual(H.alternar(H.MODOS.filter((m) => m !== "lineas").map(H.idModo), "entrenador:lineas"), ["entrenador"]), "marcar el último modo vuelve al Entrenador entero");
ok(H.estaOn(["entrenador"], "entrenador:escalas") && !H.estaOn(["entrenador:forma"], "entrenador:escalas") && H.estaOn(["entrenador:forma"], "entrenador:forma"), "estaOn: el entero cuenta por todos los modos");
ok(H.modosHabilitados(["entrenador"]) === null && igual(H.modosHabilitados(["entrenador:acordes", "entrenador:forma"]), ["forma", "acordes"]) && igual(H.modosHabilitados(["teoria"]), []), "modosHabilitados: todos, algunos o ninguno");
ok(H.etiquetaDe("entrenador:escalas") === "Entrenador · Escalas" && H.etiquetaDe("entrenador") === "Entrenador", "las etiquetas dicen de qué modo se trata");
ok(H.perfilDe(["entrenador:forma"]) === "personalizado" && H.perfilDe(H.PERFILES.completo.extras) === "completo", "un modo suelto es un perfil personalizado; el completo sigue igual");
ok(igual(H.diferencia(["entrenador:forma"], ["entrenador:forma", "entrenador:notas"]), { suma: ["entrenador:notas"], quita: [] }) && /Suma Entrenador · Poner las notas/.test(H.resumen(H.diferencia([], ["entrenador:notas"]))), "la diferencia y el resumen nombran el modo");
ok(H.docVigente(["entrenador:escalas", "entrenador"], { id: "a" }, 1).extras.join() === "entrenador" && H.docPedido(["entrenador:escalas"], { id: "p" }, 1).extras.join() === "entrenador:escalas", "los documentos que se escriben llevan la lista limpia");
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
