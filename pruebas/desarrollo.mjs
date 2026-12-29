// pruebas/desarrollo.mjs — Administración → Desarrollo (25-dic-2026): las preguntas que se contestan en la app y el .zip de una parte.  node pruebas/desarrollo.mjs
// Primero la cuenta (preguntas.js y paquete.js, sin navegador; el zip lo abre Python, que no es nuestro); después la pantalla, con un Firebase de mentira y el repositorio servido desde acá.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { textoDeRespuesta, leerRespuesta, unir, enlaceDe, leerEnlace, resolver } from "../public/cuenta/preguntas.js";
import { partesDe, bajar, leerSubida, destinos } from "../public/desarrollo/paquete.js";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const delRepo = (url) => path.join(raiz, url.split("/main/")[1]);
let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) pasadas++; else { fallidas++; console.log("✖ " + t); } };

// ── la cuenta ──
const av = (id, texto, en, tipo = "consulta") => ({ id, texto, en, tipo, de: "u", deNombre: "Ana" });
const ida = leerRespuesta(av("s1", textoDeRespuesta("C28", "La probé: anda", " Con el La.\nY el Si. "), 1));
ok(ida.clave === "C28" && ida.opcion === "La probé: anda" && ida.texto === "Con el La.\nY el Si.", "la respuesta va y vuelve entera (opción y aclaración)");
ok(leerRespuesta(av("s", textoDeRespuesta("C1", "", "sólo texto"), 1)).texto === "sólo texto" && textoDeRespuesta("C1", "x", "y".repeat(3000)).length === 2000, "sin opción también vale, y respeta el tope de las reglas");
ok(leerRespuesta(av("s", "¿Cómo invito a alguien?", 1)) === null && leerRespuesta(av("s", "Respuesta a C1: x", 1, "pedido")) === null, "una consulta común no es una respuesta");
const u = unir([{ clave: "A" }, { clave: "B" }], [av("1", "Respuesta a A: vieja", 1), av("2", "Respuesta a A: nueva", 2)]);
ok(u[0].clave === "B" && u[1].respuesta.opcion === "nueva", "primero lo que falta; de lo contestado, lo último");
// el enlace de un mensaje: la opción va por su texto, no por su número
const Q = [{ clave: "C1", opciones: [{ t: "Anda bien" }, { t: "No, falla" }] }], busca = (o, c = "C1") => leerEnlace(new URL(enlaceDe("https://ejemplo.invalid/", c, o)).search);
ok(resolver(Q, busca("No, falla")).i === 1 && resolver([{ ...Q[0], opciones: [...Q[0].opciones].reverse() }], busca("No, falla")).i === 0, "el enlace encuentra su opción aunque cambie el orden");
ok(resolver(Q, busca("Otra")) === null && resolver(Q, busca("Anda bien", "C9")) === null && ["", "?responder=", "?responder=C1", "?responder=C1.<x>"].every((x) => leerEnlace(x) === null), "si la opción o la pregunta no están más, no contesta otra cosa");
ok(resolver([{ ...Q[0], respuesta: { opcion: "Anda bien" } }], busca("Anda bien")).ya && !resolver([{ ...Q[0], respuesta: { opcion: "Anda bien" } }], busca("No, falla")).ya, "sabe si eso ya estaba contestado");
const partes = partesDe(JSON.parse(fs.readFileSync(path.join(raiz, "areas.json"), "utf8")));
ok(partes.every((p) => p.archivos.length && p.archivos.every((f) => fs.existsSync(path.join(raiz, f)))), "cada parte trae archivos que existen");
const disco = async (url) => ({ ok: true, text: async () => fs.readFileSync(delRepo(url), "utf8") });
const parte = partes.find((p) => p.id === "afinar-lenguetas"), z = await bajar(parte, "2026-12-25", disco);
const PY = "import zipfile,json,sys\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode() for n in z.namelist()}))";
const abrir = (datos) => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "zip-")), "p.zip"); fs.writeFileSync(f, datos);
  return JSON.parse(execFileSync("python3", ["-I", "-c", PY, f], { encoding: "utf8", maxBuffer: 1e8 }));
};
const dentro = abrir(z.datos);
ok(parte.archivos.every((f) => dentro[f] === fs.readFileSync(path.join(raiz, f), "utf8")) && dentro["LEEME.md"].includes(parte.titulo) && dentro["guia-general.md"], "el zip abre y trae cada archivo igual, con su ruta, el LEEME y la guía");
let tiro = false;
try { await bajar(parte, "2026-12-25", async (x) => (/afinador/i.test(x) ? { ok: false, status: 404 } : disco(x))); } catch (e) { tiro = true; }
ok(tiro, "si falta un archivo no se entrega un zip a medias");

const st = (state, context = "Vercel – tocatoca-il7f") => ({ statuses: [{ context: "Vercel – otro", state: "failure" }, { context, state }] });
ok(leerSubida(st("success")) === "publicada" && leerSubida(st("failure")) === "frenada" && leerSubida(st("pending")) === "revisando" && leerSubida(st("success", "x")) === "" && leerSubida(null) === "", "la última subida: publicada, frenada, revisando o no se sabe (sólo cuenta el sitio de verdad)");

// ── la pantalla ──
async function cargarPlaywright() {
  try { return (await import("playwright")).chromium; } catch (e) {}
  const g = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  return createRequire(path.join(g, "x.js"))("playwright").chromium;
}
const preguntas = { en: 1, lista: [
  { clave: "C1", titulo: "¿Probaste el afinador?", texto: "Lo rehicimos con lo que contaste.", mas: "Detalle largo", opciones: [{ t: "Anda bien", r: true, efecto: "Queda como está." }, { t: "Tiene problemas", efecto: "Lo corregimos." }] },
  { clave: "C2", titulo: "Otra pregunta", texto: "x", mas: "", opciones: [] }] };
const firebaseFalso = `
const usuario = { uid: "M", email: "x@ejemplo.invalid", emailVerified: true };
const datos = (window.__BASE = { "config/preguntas": ${JSON.stringify(preguntas)}, "usuarios/M": { activo: true, rol: "admin", nombre: "Ana", mail: "x@ejemplo.invalid" } });
export const VERSION = "x", firebaseConfig = {}, auth = {}, db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => {} };
let n = 0;
const foto = (r) => ({ exists: () => r.ruta in datos, id: r.ruta.split("/").pop(), data: () => datos[r.ruta], docs: [], forEach() {} });
const lista = (q) => { let docs = Object.entries(datos).filter(([k]) => k.startsWith(q.col + "/") && !k.slice(q.col.length + 1).includes("/")).map(([k, v]) => ({ id: k.split("/").pop(), data: () => v }));
  for (const c of q.cs || []) if (c.donde) docs = docs.filter((d) => d.data()[c.donde[0]] === c.donde[2]);
  return { docs, forEach: (f) => docs.forEach(f) }; };
export const F = {
  doc: (a, ...p) => (a && a.col ? { ruta: a.col + "/auto" + (++n), id: "auto" + n } : { ruta: p.join("/"), id: p[p.length - 1] }),
  collection: (_d, ...p) => ({ col: p.join("/") }), orderBy: () => ({}), limit: () => ({}), where: (c, o, v) => ({ donde: [c, o, v] }), query: (c, ...cs) => ({ col: c.col, cs }), increment: (x) => x,
  getDoc: async (r) => foto(r), getDocs: async (q) => lista(q),
  onSnapshot: (r, f) => { setTimeout(() => f(r.ruta ? foto(r) : lista(r)), 0); return () => {}; },
  setDoc: async (r, v) => { datos[r.ruta] = v; },
  writeBatch: () => { const ops = []; return { set: (r, v) => ops.push(() => { datos[r.ruta] = v; }), commit: async () => ops.forEach((f) => f()) }; },
};
export async function cargarFirebase() { return true; }`;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const salida = fs.mkdtempSync(path.join(os.tmpdir(), "desarrollo-dist-"));
execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", salida, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" });
const server = http.createServer((q, r) => {
  const p = decodeURIComponent(q.url.split("?")[0]), f = path.join(salida, p === "/" ? "index.html" : p);
  if (!f.startsWith(salida) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("no"); return; }
  r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
});
await new Promise((res) => server.listen(0, "127.0.0.1", res));
const origen = `http://127.0.0.1:${server.address().port}`, nav = await (await cargarPlaywright()).launch(), errores = [];
let sinRed = false;
const ctx = await nav.newContext({ viewport: { width: 420, height: 800 }, deviceScaleFactor: 2, serviceWorkers: "block" });
await ctx.route("**/*", (ruta) => {
  const url = new URL(ruta.request().url());
  if (url.hostname === "raw.githubusercontent.com" && !sinRed) return ruta.fulfill({ body: fs.readFileSync(delRepo(url.pathname)), headers: { "access-control-allow-origin": "*" } });
  if (url.hostname === "api.github.com" && !sinRed) return ruta.fulfill({ json: st("failure"), headers: { "access-control-allow-origin": "*" } });
  if (url.origin !== origen) return ruta.abort();
  return url.pathname === "/cuenta/firebase.js" ? ruta.fulfill({ contentType: "text/javascript", body: firebaseFalso }) : ruta.continue();
});
const pag = await ctx.newPage(); pag.setDefaultTimeout(12000);
pag.on("pageerror", (e) => errores.push(e.message));
const foto = async (k) => { if (process.env.FOTO) await pag.screenshot({ path: `${process.env.FOTO}-${k}.png`, fullPage: true }); };
await pag.goto(origen);
await pag.click('[data-sala-nav="admin"]');
await pag.click('button.puerta-admin:has(span:text-is("Desarrollo"))');
await pag.click('[data-pregunta="C1"] button');
ok(await pag.isDisabled("[data-responder]"), "sin elegir ni escribir no se manda");
await pag.click('[data-opcion="0"]');
ok(/Queda como está/.test(await pag.innerText('[data-pregunta="C1"]')), "la opción elegida dice qué pasa");
await foto(1);
await pag.fill('[data-pregunta="C1"] textarea', "Con el La"); await pag.click("[data-responder]");
await pag.waitForSelector("[data-contestadas]");
const guardado = Object.entries(await pag.evaluate(() => window.__BASE)).filter(([k]) => k.startsWith("soporte/")).map(([, v]) => v);
ok(guardado.length === 1 && guardado[0].texto === "Respuesta a C1: Anda bien\nCon el La" && guardado[0].tipo === "consulta", "la respuesta queda en `soporte` con la forma que lee el agente");
ok((await pag.$$("[data-preguntas] > [data-pregunta]")).length === 1, "y la pregunta pasa a «Contestadas»");
ok(await pag.getAttribute("[data-subida]", "data-subida") === "frenada" && /versión anterior/.test(await pag.innerText("[data-subida]")), "si el freno paró la última subida, lo dice donde se sube");
await pag.selectOption("[data-partes] select", "afinar-lenguetas");
const [baja] = await Promise.all([pag.waitForEvent("download"), pag.click("[data-bajar]")]);
ok(/^bandomaps-afinar-lenguetas-\d{4}-\d\d-\d\d\.zip$/.test(baja.suggestedFilename()) && !!abrir(fs.readFileSync(await baja.path()))["LEEME.md"], "el botón baja el zip de esa parte");
await pag.waitForSelector("[data-partes] [role=status]"); await foto(2);
ok(destinos(parte).flatMap((d) => d.archivos.map((f) => (d.carpeta ? d.carpeta + "/" : "") + f)).sort().join() === [...parte.archivos].sort().join() && (await pag.$$eval("[data-destinos] a", (a) => a.map((x) => x.getAttribute("href")))).every((h) => /^https:\/\/github\.com\/masotromauro-ai\/tocatoca\/upload\/main\/(src|public)/.test(h)), "dice en qué carpeta va cada archivo, con su enlace para subirlo");
sinRed = true; await pag.click("[data-bajar]"); await pag.waitForSelector("[data-partes] [role=alert]"); sinRed = false;
ok(/Reintentar/.test(await pag.innerText("[data-partes] [role=alert]")), "sin red lo dice y deja reintentar");
ok(await pag.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "entra en el ancho del teléfono");
await pag.click("[data-dejar-pedido]"); await pag.waitForSelector("[data-soporte-texto]"); ok(true, "«Dejar un pedido» abre Programación");
// ── un toque en el mensaje ──
const enSoporte = async () => Object.entries(await pag.evaluate(() => window.__BASE)).filter(([k]) => k.startsWith("soporte/")).map(([, v]) => v.texto);
{ await pag.goto(origen + "/?ir=desarrollo"); await pag.waitForSelector("[data-partes] select"); const y = (q) => pag.evaluate((x) => document.querySelector(x).getBoundingClientRect().top, q);
  ok((await y("[data-partes]")) < (await y("[data-preguntas]")), "el enlace directo abre Desarrollo, con bajar una parte arriba de las preguntas"); }
await pag.goto(enlaceDe(origen, "C1", "Tiene problemas")); await pag.waitForSelector('[data-toque="ok"]');
ok((await enSoporte()).join("|") === "Respuesta a C1: Tiene problemas", "abrir el enlace registra esa opción, sin tocar nada más"); await foto(3);
ok(!/responder/.test(pag.url()) && await pag.getAttribute('[data-pregunta="C1"] [data-opcion="1"]', "aria-checked") === "true", "recargar no la repite, y queda abierta con esa opción marcada");
await pag.fill('[data-pregunta="C1"] textarea', "En el La"); await pag.click("[data-responder]"); await pag.waitForFunction(() => Object.keys(window.__BASE).filter((k) => k.startsWith("soporte/")).length === 2);
ok((await enSoporte())[1] === "Respuesta a C1: Tiene problemas\nEn el La", "se le puede agregar algo sin perder la opción");
await pag.goto(enlaceDe(origen, "C1", "Una opción que ya no está")); await pag.waitForSelector('[data-toque="cambio"]'); ok(!(await enSoporte()).length, "un enlace viejo lo dice y no registra nada");
const otro = await nav.newContext({ serviceWorkers: "block" }); await otro.route("**/*", (r) => { const x = new URL(r.request().url()); return x.origin !== origen ? r.abort() : x.pathname === "/cuenta/firebase.js" ? r.fulfill({ contentType: "text/javascript", body: firebaseFalso.replace('rol: "admin"', 'rol: "alumno"') }) : r.continue(); });
const alu = await otro.newPage(); await alu.goto(enlaceDe(origen, "C1", "Anda bien")); await alu.waitForSelector("[data-ir], [data-practicar], h1"); await alu.waitForTimeout(800);
ok(!(await alu.$("[data-desarrollo]")) && !(await alu.evaluate(() => Object.keys(window.__BASE).some((k) => k.startsWith("soporte/")))), "a un alumno el enlace no le abre ni le registra nada");
ok(!errores.length, "sin errores: " + errores.join(" | "));
await nav.close(); server.close();
console.log(`\n${pasadas} pasadas, ${fallidas} fallidas`); process.exit(fallidas ? 1 : 0);
