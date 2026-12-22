// pruebas/mensajes.mjs — el chat (public/cuenta/mensajes.js y mensajes-datos.js, reglas v20) contra una base de mentira en memoria. Sin npm ni navegador: node pruebas/mensajes.mjs
import * as M from "../public/cuenta/mensajes.js";
import * as S from "../public/cuenta/soporte.js";
import { crearApi } from "../public/cuenta/mensajes-datos.js";
import fs from "fs";
let pasadas = 0, fallidas = 0;
const ok = (c, m) => { if (c) pasadas++; else { fallidas++; console.log("✖", m); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── lo puro ──
ok(M.limpiarTexto("  hola \r\n\r\n\r\n\r\nchau  ") === "hola\n\nchau", "el texto se limpia: puntas, saltos de línea parejos, máximo una línea vacía");
ok(M.limpiarTexto("   ") === "" && M.limpiarTexto(null) === "" && M.limpiarTexto(undefined) === "", "vacío no se manda");
ok(M.limpiarTexto("x".repeat(5000)).length === M.MAX_TEXTO && M.MAX_TEXTO === 1000, "como mucho 1000 caracteres");
ok(M.resumenDe("a\n b   c") === "a b c" && M.resumenDe("x".repeat(300)).length === 120, "el resumen es una línea de hasta 120");
const yoA = { id: "S", nombre: "Ana" }, yoP = { id: "P", nombre: "Mariano" }, alumno = { id: "S", nombre: "Ana", docente: "P" };
const m1 = M.cuerpoMensaje(yoA, " hola ", 100);
ok(igual(m1, { de: "S", deNombre: "Ana", texto: "hola", en: 100 }) && igual(Object.keys(M.cuerpoMensaje({ id: "S" }, "x", 1)).sort(), ["de", "deNombre", "en", "texto"]), "el mensaje lleva sólo de, deNombre, texto y en (lo que exigen las reglas)");
const c1 = M.cuerpoChat(alumno, yoA, "hola", 100, null);
ok(igual(c1, { alumno: "S", nombre: "Ana", docente: "P", ultimo: "hola", ultimoDe: "S", ultimoEn: 100, leidoAlumno: 100, leidoEquipo: 0 }), "el resumen del primer mensaje del alumno: lo leyó su lado");
const c2 = M.cuerpoChat(alumno, yoP, "buenas", 200, c1);
ok(c2.leidoAlumno === 100 && c2.leidoEquipo === 200 && c2.ultimoDe === "P" && c2.docente === "P", "cuando contesta el equipo, su lado queda leído y el del alumno no cambia");
ok(M.cuerpoChat({ id: "S", nombre: "Ana" }, yoA, "x", 1, null).docente === "", "sin profesor, docente vacío (las reglas piden un texto)");
ok(M.sinLeer(c2, "S", true) && !M.sinLeer(c2, "P", false) && !M.sinLeer(c1, "S", true) && M.sinLeer(c1, "P", false) && !M.sinLeer(null, "S", true), "sin leer: lo último lo escribió otro y llegó después de lo que leyó mi lado");
ok(M.cuerpoLeido(c2, true, 300).leidoAlumno === 300 && M.cuerpoLeido(c2, true, 300).leidoEquipo === 200 && M.cuerpoLeido(c2, false, 300) === null && M.cuerpoLeido(null, true, 1) === null, "marcar leído cambia sólo mi lado y sólo si hacía falta");
ok(igual(M.ordenarChats([{ id: "a", ultimoEn: 1 }, { id: "b", ultimoEn: 3 }]).map((x) => x.id), ["b", "a"]) && igual(M.ordenarMensajes([{ en: 3 }, { en: 1 }]).map((x) => x.en), [1, 3]), "las conversaciones, la más reciente primero; los mensajes, el más viejo arriba");
const ahora = new Date(2026, 11, 22, 15, 0).getTime();
ok(M.horaDe(new Date(2026, 11, 22, 9, 5).getTime(), ahora) === "hoy 09:05" && M.horaDe(new Date(2026, 11, 21, 23, 59).getTime(), ahora) === "ayer 23:59" && M.horaDe(new Date(2026, 11, 12, 14, 5).getTime(), ahora) === "12/12 14:05", "la hora: hoy, ayer o la fecha");
const gente = [{ id: "A", rol: "admin", activo: true }, { id: "P", rol: "docente", activo: true }, { id: "S", rol: "alumno", activo: true, docente: "P", nombre: "Ana" }, { id: "T", rol: "alumno", activo: true, nombre: "Beto" }, { id: "Z", rol: "alumno", activo: false, docente: "P" }];
ok(igual(M.alumnosDe({ id: "P", rol: "docente" }, gente).map((x) => x.id), ["S"]) && igual(M.alumnosDe({ id: "A", rol: "admin" }, gente).map((x) => x.id), ["S", "T"]) && M.alumnosDe({ id: "S", rol: "alumno" }, gente).length === 0, "a quién se le puede escribir: el profesor, a sus alumnos activos; el administrador, a todos; el alumno, a nadie de la lista");

// ── la base de mentira ──
function baseFalsa(inicial = {}) {
  const datos = { ...inicial }, escuchas = []; let n = 0;
  const avisar = () => escuchas.forEach((e) => e());
  const F = {
    collection: (db, ...p) => ({ col: p.join("/") }),
    doc: (a, ...p) => (a && a.col ? { ruta: a.col + "/auto" + (++n), id: "auto" + n } : { ruta: p.join("/"), id: p[p.length - 1] }),
    getDoc: async (r) => ({ exists: () => r.ruta in datos, data: () => datos[r.ruta] }),
    orderBy: (c, d) => ({ orden: [c, d] }), limit: (k) => ({ limite: k }), where: (c, o, v) => ({ donde: [c, o, v] }),
    query: (c, ...cs) => ({ col: c.col, cs }),
    getDocs: async (q) => ({ docs: Object.entries(datos).filter(([k]) => k.startsWith(q.col + "/") && !k.slice(q.col.length + 1).includes("/")).map(([k, v]) => ({ id: k.split("/").pop(), data: () => v })) }),
    onSnapshot: (r, f) => {
      const dar = () => {
        if (r.ruta) { f({ exists: () => r.ruta in datos, id: r.ruta.split("/").pop(), data: () => datos[r.ruta] }); return; }
        let docs = Object.entries(datos).filter(([k]) => k.startsWith(r.col + "/") && !k.slice(r.col.length + 1).includes("/")).map(([k, v]) => ({ id: k.split("/").pop(), data: () => v }));
        for (const c of r.cs || []) {
          if (c.donde) docs = docs.filter((d) => d.data()[c.donde[0]] === c.donde[2]);
          if (c.orden) docs.sort((a, b) => (c.orden[1] === "desc" ? -1 : 1) * ((a.data()[c.orden[0]] || 0) - (b.data()[c.orden[0]] || 0)));
          if (c.limite) docs = docs.slice(0, c.limite);
        }
        f({ docs });
      };
      escuchas.push(dar); dar(); return () => { const i = escuchas.indexOf(dar); if (i >= 0) escuchas.splice(i, 1); };
    },
    setDoc: async (r, v) => { datos[r.ruta] = v; avisar(); },
    writeBatch: () => { const ops = []; return { set: (r, v) => ops.push(() => { datos[r.ruta] = v; }), commit: async () => { lotes.push(ops.length); ops.forEach((f) => f()); avisar(); } }; },
  };
  const lotes = [];
  return { F, db: {}, datos, lotes };
}
const alu = { id: "S", rol: "alumno", nombre: "Ana" }, prof = { id: "P", rol: "docente", nombre: "Mariano" }, adm = { id: "A", rol: "admin", nombre: "Mauro" };
{ // el alumno escribe, el profesor contesta, los dos ven lo mismo
  const b = baseFalsa(); let t = 1000; const sa = crearApi(b, alu, () => (t += 10)), sp = crearApi(b, prof, () => (t += 10));
  let vistos = [], chat = null; const des = sp.escuchar("S", (l) => { vistos = l; }); sp.escucharChat("S", (c) => { chat = c; });
  await sa.enviar(alumno, "  Hola profe  ", null);
  ok(b.lotes.length === 1 && b.lotes[0] === 2, "mensaje y resumen viajan en UN lote");
  ok(vistos.length === 1 && vistos[0].texto === "Hola profe" && vistos[0].de === "S", "el profesor ve el mensaje del alumno");
  ok(chat && chat.ultimoDe === "S" && M.sinLeer(chat, "P", false), "y le queda sin leer");
  ok(await sp.marcarLeido(chat) === true && b.datos["chats/S"].leidoEquipo > 1000 && b.datos["chats/S"].leidoAlumno === chat.leidoAlumno, "al abrirla la deja leída de su lado");
  ok(await sp.marcarLeido(b.datos["chats/S"]) === false, "y no vuelve a escribir si no hay nada nuevo");
  await sp.enviar(alumno, "Buenas, ¿cómo vas?", b.datos["chats/S"]);
  ok(vistos.length === 2 && igual(vistos.map((x) => x.de), ["S", "P"]) && b.datos["chats/S"].leidoAlumno > 0, "la respuesta queda debajo, en orden");
  ok(M.sinLeer(b.datos["chats/S"], "S", true), "y al alumno le queda sin leer");
  let fallo = null; try { await sa.enviar(alumno, "   ", null); } catch (e) { fallo = e; }
  ok(fallo && fallo.code === "vacio" && b.lotes.length === 2, "un mensaje vacío no se manda ni escribe nada");
  des();
}
{ // la lista: el administrador ve todas; el profesor sólo las de sus alumnos; la más reciente primero
  const b = baseFalsa({ "chats/S": { alumno: "S", nombre: "Ana", docente: "P", ultimo: "a", ultimoDe: "S", ultimoEn: 5, leidoAlumno: 5, leidoEquipo: 0 }, "chats/T": { alumno: "T", nombre: "Beto", docente: "Q", ultimo: "b", ultimoDe: "T", ultimoEn: 9, leidoAlumno: 9, leidoEquipo: 0 }, "chats/U": { alumno: "U", nombre: "Caro", docente: "", ultimo: "c", ultimoDe: "U", ultimoEn: 7, leidoAlumno: 7, leidoEquipo: 0 } });
  let deAdmin = [], deProf = []; crearApi(b, adm).escucharLista((l) => { deAdmin = l; }); crearApi(b, prof).escucharLista((l) => { deProf = l; });
  ok(igual(deAdmin.map((x) => x.id), ["T", "U", "S"]), "el administrador ve todas, la más reciente primero");
  ok(igual(deProf.map((x) => x.id), ["S"]), "el profesor, sólo las de su alumno (la consulta lleva el where de las reglas)");
}

// ── adjuntos (v21) ──
const foto = { tipo: "imagen", mime: "image/jpeg", datos: "QUJD" }, nota = { tipo: "audio", mime: "audio/webm", datos: "QUJD", dur: 12.34 };
ok(M.problemaDeAdjunto(foto) === "" && M.problemaDeAdjunto(nota) === "", "una foto y una nota de voz sirven");
ok(M.problemaDeAdjunto({ ...foto, datos: "" }) && M.problemaDeAdjunto({ ...foto, datos: "x".repeat(M.MAX_ADJUNTO + 1) }) && M.problemaDeAdjunto({ ...foto, mime: "audio/webm" }) && M.problemaDeAdjunto({ tipo: "video", mime: "video/mp4", datos: "x" }) && M.problemaDeAdjunto(null), "vacío, muy pesado, de otro tipo o inventado: no sirve");
ok(M.MAX_ADJUNTO === 300000 && /size\(\) <= 300000/.test(fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8")), "el tope del adjunto de las reglas es el de mensajes.js");
ok(igual(M.refAdjunto("k", nota), { tipo: "audio", id: "k", mime: "audio/webm", dur: 12.3 }) && igual(M.refAdjunto("k", foto), { tipo: "imagen", id: "k", mime: "image/jpeg" }), "el mensaje apunta a su adjunto (la duración, sólo en la nota)");
ok(M.cuerpoChat(alumno, yoA, "", 5, null, M.refAdjunto("k", foto)).ultimo === "📷 Foto" && M.cuerpoChat(alumno, yoA, "mirá", 5, null, M.refAdjunto("k", nota)).ultimo === "🎤 Nota de voz · mirá", "la lista dice «📷 Foto» o «🎤 Nota de voz», con el texto si hay");
ok(M.urlDe("image/jpeg", "QUJD") === "data:image/jpeg;base64,QUJD", "la dirección para mostrarlo");
{
  const b = baseFalsa(); let t = 2000; const sa = crearApi(b, alu, () => (t += 10)), sp = crearApi(b, prof, () => (t += 10));
  let vistos = []; sp.escuchar("S", (l) => { vistos = l; });
  await sa.enviar(alumno, "", null, foto);
  ok(b.lotes.at(-1) === 3, "foto, mensaje y resumen viajan en UN lote (3 escrituras)");
  const adjs = Object.keys(b.datos).filter((k) => k.startsWith("chats/S/adjuntos/"));
  ok(adjs.length === 1 && b.datos[adjs[0]].de === "S" && b.datos[adjs[0]].datos === "QUJD" && igual(Object.keys(b.datos[adjs[0]]).sort(), ["datos", "de", "en", "mime", "tipo"]), "queda el adjunto con la forma de las reglas");
  ok(vistos.length === 1 && vistos[0].adj && vistos[0].adj.id === adjs[0].split("/").pop() && vistos[0].texto === "", "el mensaje (sin texto) apunta a él");
  ok(b.datos["chats/S"].ultimo === "📷 Foto", "y el resumen dice «📷 Foto»");
  const bajado = await sp.adjunto("S", vistos[0].adj.id);
  ok(bajado.mime === "image/jpeg" && bajado.datos === "QUJD", "el profesor lo baja al tocarlo");
  let fallo = null; try { await sp.adjunto("S", "no-existe"); } catch (e) { fallo = e; }
  ok(fallo && fallo.code === "no-esta", "uno que ya no está, lo dice");
  fallo = null; try { await sa.enviar(alumno, "hola", null, { ...foto, datos: "x".repeat(M.MAX_ADJUNTO + 1) }); } catch (e) { fallo = e; }
  ok(fallo && fallo.code === "adjunto" && b.lotes.length === 1, "un adjunto muy pesado no se manda ni escribe nada");
}

// ── soporte (v22): lo que se le deja al chat de programación ──
ok(S.problemaDeSoporte("reclamo", "no abre", null) === "" && S.problemaDeSoporte("otro", "x", null) && S.problemaDeSoporte("pedido", "   ", null), "se sirve un tipo conocido con texto; un tipo inventado o el texto vacío, no");
ok(S.problemaDeSoporte("consulta", "x", { mime: "image/jpeg", datos: "QUJD" }) === "" && S.problemaDeSoporte("consulta", "x", { mime: "audio/webm", datos: "QUJD" }) && S.problemaDeSoporte("consulta", "x", { mime: "image/jpeg", datos: "x".repeat(S.MAX_FOTO + 1) }), "la foto: imagen y liviana");
ok(igual(S.cuerpoSoporte({ id: "A", nombre: "Mauro" }, "pedido", " hola ", 5, true), { de: "A", deNombre: "Mauro", tipo: "pedido", texto: "hola", en: 5, estado: "nuevo", foto: true }) && !("foto" in S.cuerpoSoporte({ id: "A" }, "pedido", "x", 1, false)), "el aviso nace «nuevo», con foto sólo si hay");
ok(igual(S.ordenarSoporte([{ en: 1 }, { en: 3 }]).map((x) => x.en), [3, 1]) && S.rotuloDeTipo("reclamo").icono === "⚠️" && S.ESTADOS.hecho === "Hecho", "lo más nuevo primero; los rótulos");
{
  const b = baseFalsa(); let t = 3000; const api = crearApi(b, adm, () => (t += 10));
  let vistos = []; api.soporte.escuchar((l) => { vistos = l; });
  const id = await api.soporte.enviar("reclamo", "El micrófono no oye", { mime: "image/jpeg", datos: "QUJD" });
  ok(b.lotes.at(-1) === 2 && b.datos["soporte/" + id] && b.datos["soporte/" + id].foto === true && b.datos["soporte/" + id + "/fotos/f"].datos === "QUJD", "aviso y foto viajan en UN lote (2 escrituras)");
  ok(vistos.length === 1 && vistos[0].estado === "nuevo" && vistos[0].de === "A", "y aparece en lo que dejó");
  ok((await api.soporte.foto(id)).mime === "image/jpeg", "la foto se baja al tocarla");
  const sinFoto = await api.soporte.enviar("consulta", "¿Cómo invito a alguien?", null);
  ok(b.lotes.at(-1) === 1 && !("foto" in b.datos["soporte/" + sinFoto]), "sin foto, una sola escritura");
  let fallo = null; try { await api.soporte.enviar("consulta", "   ", null); } catch (e) { fallo = e; }
  ok(fallo && fallo.code === "soporte", "vacío no se manda");
}
ok(/match \/soporte\/\{id\} \{/.test(reglas0()) && /size\(\) <= 2000/.test(reglas0()) && S.MAX_TEXTO_SOPORTE === 2000 && /size\(\) <= 300000/.test(reglas0()), "las reglas v22 traen soporte con los mismos topes");
function reglas0() { return fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"); }

// ── las reglas v20 ──
const reglas = fs.readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
ok(/match \/chats\/\{uid\} \{/.test(reglas) && /match \/chats\/\{uid\}\/mensajes\/\{id\} \{/.test(reglas), "las reglas traen chats y chats/mensajes");
ok(/hasOnly\(\["de", "deNombre", "texto", "en", "adj"\]\)/.test(reglas), "las reglas aceptan un mensaje con de, deNombre, texto y en (y adj, si trae un adjunto)");
const clavesChat = reglas.match(/d\.keys\(\)\.hasOnly\(\[([^\]]*)\]\)\s*\n\s*&& d\.alumno/);
ok(clavesChat && igual(clavesChat[1].replace(/[" ]/g, "").split(",").sort(), Object.keys(c1).sort()), "las claves del resumen que arma mensajes.js son las que exigen las reglas");
ok(/texto\.size\(\) <= 1000/.test(reglas) && M.MAX_TEXTO === 1000, "el tope de texto de las reglas es el de mensajes.js");
const ini = reglas.indexOf("function chatDe"), bloque = reglas.slice(ini, reglas.indexOf("// v22 — Soporte", ini));
ok(!/esAgente/.test(bloque), "el agente NO participa del chat (son conversaciones privadas)");
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
