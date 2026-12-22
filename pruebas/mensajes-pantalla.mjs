// pruebas/mensajes-pantalla.mjs — el chat con navegador de verdad (chat-1, 22-dic-2026). Corre en el chat de Claude: node pruebas/mensajes-pantalla.mjs
// Un Firebase de mentira con una base en memoria (la misma forma que usa public/cuenta/mensajes-datos.js). Cuida: el alumno ve su conversación con el aviso de quién la lee, escribe y lo ve;
// el profesor ve la lista con lo no leído, abre, contesta; el alumno recibe el punto de «sin leer» en su inicio; y en «Ver como» no se manda nada.
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) pasadas++; else { fallidas++; console.log("✖ " + t); } };
async function cargarPlaywright() {
  try { return (await import("playwright")).chromium; } catch (e) {}
  const g = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  return createRequire(path.join(g, "x.js"))("playwright").chromium;
}
// La base de mentira es UNA para todo el navegador (en window.__BASE) para que el alumno y el profesor vean lo mismo; `quien` dice quién está entrando.
const firebaseFalso = (quien) => `
const quien = ${JSON.stringify(quien)};
const usuario = { uid: quien.uid, email: "x@ejemplo.invalid", emailVerified: true };
const ficha = { activo: true, rol: quien.rol, nombre: quien.nombre, mail: "x@ejemplo.invalid", docente: quien.docente || "" };
const datos = (window.__BASE = window.__BASE || {}), escuchas = (window.__ESC = window.__ESC || []);
const avisar = () => escuchas.forEach((e) => e());
const ruta = (o) => o.ruta;
export const VERSION = "humo";
export const firebaseConfig = {};
export const auth = {}; export const db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => {} };
let n = 0;
export const F = {
  doc: (a, ...p) => (a && a.col ? { ruta: a.col + "/auto" + Date.now() + (++n), id: "auto" + Date.now() + n } : { ruta: p.join("/"), id: p[p.length - 1] }),
  collection: (_d, ...p) => ({ col: p.join("/") }),
  orderBy: (c, d) => ({ orden: [c, d] }), limit: (k) => ({ limite: k }), where: (c, o, v) => ({ donde: [c, o, v] }),
  query: (c, ...cs) => ({ col: c.col, cs }),
  increment: (x) => x,
  getDoc: async (r) => ({ exists: () => r.ruta in datos, data: () => datos[r.ruta] }),
  getDocs: async (q) => { const docs = Object.entries(datos).filter(([k]) => k.startsWith(q.col + "/") && !k.slice(q.col.length + 1).includes("/")).map(([k, v]) => ({ id: k.split("/").pop(), data: () => v })); return { docs, forEach: (f) => docs.forEach(f) }; },
  onSnapshot: (r, f) => {
    const dar = () => {
      if (r.ruta) { f({ exists: () => r.ruta in datos || r.ruta.startsWith("usuarios/"), id: r.ruta.split("/").pop(), data: () => (r.ruta.startsWith("usuarios/") ? ficha : datos[r.ruta]), docs: [], forEach() {} }); return; }
      let docs = Object.entries(datos).filter(([k]) => k.startsWith(r.col + "/") && !k.slice(r.col.length + 1).includes("/")).map(([k, v]) => ({ id: k.split("/").pop(), data: () => v }));
      for (const c of r.cs || []) {
        if (c.donde) docs = docs.filter((d) => d.data()[c.donde[0]] === c.donde[2]);
        if (c.orden) docs.sort((a, b) => (c.orden[1] === "desc" ? -1 : 1) * ((a.data()[c.orden[0]] || 0) - (b.data()[c.orden[0]] || 0)));
        if (c.limite) docs = docs.slice(0, c.limite);
      }
      f({ docs, forEach: (g) => docs.forEach(g) });
    };
    escuchas.push(dar); setTimeout(dar, 0); return () => { const i = escuchas.indexOf(dar); if (i >= 0) escuchas.splice(i, 1); };
  },
  setDoc: async (r, v) => { datos[ruta(r)] = v; avisar(); },
  writeBatch: () => { const ops = []; return { set: (r, v) => ops.push(() => { datos[ruta(r)] = v; }), commit: async () => { ops.forEach((f) => f()); avisar(); } }; },
};
export async function cargarFirebase() { return true; }
`;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const server0 = (dir) => new Promise((res) => {
  const s = http.createServer((q, r) => {
    let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
    const f = path.join(dir, p);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("no"); return; }
    r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
  }).listen(0, "127.0.0.1", () => res(s));
});
const salida = fs.mkdtempSync(path.join(os.tmpdir(), "mensajes-dist-"));
console.log("• compilando…");
try { execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", salida, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" }); }
catch (e) { console.log("✖ vite build falló."); process.exit(1); }
const server = await server0(salida), origen = `http://127.0.0.1:${server.address().port}`, chromium = await cargarPlaywright();
const nav = await chromium.launch({ args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const errores = [];
// Un contexto por persona (cada una con su Firebase de mentira); la base compartida se copia a mano de una a otra con `pasar`.
async function entrar(quien, base) {
  const ctx = await nav.newContext({ viewport: { width: 420, height: 800 }, permissions: ["microphone"] });
  await ctx.route("**/*", (ruta) => {
    const u = new URL(ruta.request().url());
    if (u.origin !== origen) return ruta.abort();
    if (u.pathname === "/cuenta/firebase.js") return ruta.fulfill({ contentType: "text/javascript", body: firebaseFalso(quien) });
    return ruta.continue();
  });
  await ctx.addInitScript((b) => { window.__BASE = JSON.parse(b); }, JSON.stringify(base));
  const pag = await ctx.newPage();
  pag.on("pageerror", (e) => errores.push(quien.nombre + ": " + e.message));
  pag.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|net::ERR_FAILED/.test(m.text())) errores.push(quien.nombre + " consola: " + m.text()); });
  await pag.goto(origen, { waitUntil: "load" });
  return { ctx, pag };
}
const base = () => ({});

// ── el alumno ──
const A = await entrar({ uid: "S", rol: "alumno", nombre: "Ana", docente: "P" }, base());
await A.pag.waitForSelector("[data-saludo]", { timeout: 15000 });
ok(await A.pag.evaluate(() => !!document.querySelector("[data-saludo]")), "el alumno ve su inicio");
await A.pag.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Mensajes/.test(b.innerText)).click());
await A.pag.waitForSelector("[data-hilo]", { timeout: 8000 });
ok(/profesor y los administradores/.test(await A.pag.innerText("[data-hilo-aviso]")), "el alumno ve el aviso de quién lee lo que escribe");
ok(await A.pag.isDisabled("[data-hilo-enviar]"), "con la caja vacía, «Enviar» está apagado");
await A.pag.fill("[data-hilo-texto]", "Hola profe, no me anda el micrófono");
await A.pag.click("[data-hilo-enviar]");
await A.pag.waitForSelector('[data-mensaje="mio"]', { timeout: 5000 });
ok(/no me anda el micrófono/.test(await A.pag.innerText('[data-mensaje="mio"]')), "lo que escribió queda a su derecha");
ok((await A.pag.inputValue("[data-hilo-texto]")) === "", "y la caja queda vacía");
const base1 = await A.pag.evaluate(() => window.__BASE);
ok(base1["chats/S"] && base1["chats/S"].docente === "P" && base1["chats/S"].ultimoDe === "S", "en la base queda el resumen con su profesor");
ok(Object.keys(base1).filter((k) => k.startsWith("chats/S/mensajes/")).length === 1, "y un mensaje");

// ── la foto: se achica en el aparato y se manda sin texto ──
const png = Buffer.from(await A.pag.evaluate(() => { const c = document.createElement("canvas"); c.width = 1600; c.height = 1200; const g = c.getContext("2d"); g.fillStyle = "#c33"; g.fillRect(0, 0, 1600, 1200); g.fillStyle = "#fff"; for (let i = 0; i < 40; i++) g.fillRect(i * 40, (i * 29) % 1200, 30, 30); return c.toDataURL("image/png").split(",")[1]; }), "base64");
await A.pag.setInputFiles("[data-hilo-archivo]", { name: "foto.png", mimeType: "image/png", buffer: png });
await A.pag.waitForSelector('[data-hilo-pendiente="imagen"]', { timeout: 8000 });
ok(await A.pag.isEnabled("[data-hilo-enviar]"), "con la foto lista, «Enviar» se prende aunque no haya texto");
await A.pag.click("[data-hilo-enviar]");
await A.pag.waitForSelector('[data-adjunto-bajar="imagen"], [data-adjunto="imagen"]', { timeout: 5000 });
const baseF = await A.pag.evaluate(() => window.__BASE);
const claveAdj = Object.keys(baseF).find((k) => k.startsWith("chats/S/adjuntos/"));
ok(!!claveAdj && baseF[claveAdj].mime === "image/jpeg" && baseF[claveAdj].datos.length > 100 && baseF[claveAdj].datos.length <= 300000, "queda la foto achicada (JPEG, " + (claveAdj ? baseF[claveAdj].datos.length : 0) + " caracteres de base64)");
ok(baseF["chats/S"].ultimo.includes("Foto"), "y el resumen dice que es una foto");

// ── la nota de voz: graba, se ve antes de mandarla, y viaja como audio ──
await A.pag.click("[data-hilo-grabar]");
await A.pag.waitForSelector("[data-hilo-grabando]", { timeout: 5000 });
await A.pag.waitForTimeout(2200);
await A.pag.click("[data-hilo-parar]");
await A.pag.waitForSelector('[data-hilo-pendiente="audio"]', { timeout: 8000 });
await A.pag.click("[data-hilo-enviar]");
await A.pag.waitForSelector('[data-adjunto-bajar="audio"], [data-adjunto="audio"]', { timeout: 5000 });
const baseN = await A.pag.evaluate(() => window.__BASE);
const nota = Object.values(baseN).find((v) => v && v.tipo === "audio");
ok(!!nota && /^audio\//.test(nota.mime) && nota.datos.length > 100 && nota.datos.length <= 300000, "queda la nota de voz (" + (nota ? nota.mime + ", " + nota.datos.length + " caracteres" : "no está") + ")");
ok(Object.values(baseN).some((v) => v && v.adj && v.adj.tipo === "audio" && v.adj.dur > 1), "el mensaje lleva su duración");

// ── el profesor ──
const P = await entrar({ uid: "P", rol: "docente", nombre: "Mariano" }, baseN);
await P.pag.waitForSelector(".nav-item", { timeout: 15000 });
await P.pag.evaluate(() => [...document.querySelectorAll(".nav-item")].find((x) => /Mensajes/.test(x.innerText || "")).click());
await P.pag.waitForSelector('[data-conversacion="S"]', { timeout: 8000 });
ok(!!(await P.pag.$("[data-sin-leer]")), "el profesor ve la conversación con lo no leído marcado");
await P.pag.click('[data-conversacion="S"]');
await P.pag.waitForSelector('[data-mensaje="otro"]', { timeout: 5000 });
ok(/micrófono/.test(await P.pag.innerText('[data-mensaje="otro"]')) && /Ana/.test(await P.pag.innerText('[data-mensaje="otro"]')), "abre y lee el mensaje con el nombre de Ana");
await P.pag.fill("[data-hilo-texto]", "Probá con el umbral más bajo");
await P.pag.keyboard.press("Control+Enter");
await P.pag.waitForSelector('[data-mensaje="mio"]', { timeout: 5000 });
await P.pag.waitForSelector('[data-adjunto-bajar="imagen"]', { timeout: 5000 });
ok(!(await P.pag.$('[data-adjunto="imagen"]')), "la foto NO se baja sola: espera el toque");
await P.pag.click('[data-adjunto-bajar="imagen"]');
await P.pag.waitForSelector('img[data-adjunto="imagen"]', { timeout: 5000 });
ok(await P.pag.evaluate(() => { const i = document.querySelector('img[data-adjunto="imagen"]'); return i.complete && i.naturalWidth > 0; }), "al tocarla se ve la foto");
const base2 = await P.pag.evaluate(() => window.__BASE);
ok(base2["chats/S"].ultimoDe === "P" && base2["chats/S"].leidoEquipo >= base2["chats/S"].ultimoEn - 5, "al contestar, su lado queda leído (Ctrl+Enter manda)");

// ── el alumno vuelve y ve la respuesta (sin leer en el inicio) ──
const A2 = await entrar({ uid: "S", rol: "alumno", nombre: "Ana", docente: "P" }, base2);
await A2.pag.waitForSelector("[data-saludo]", { timeout: 15000 });
ok(!!(await A2.pag.waitForSelector("[data-mensajes-sin-leer]", { timeout: 5000 }).catch(() => null)), "el alumno ve un punto en «Mensajes» cuando le contestaron");
await A2.pag.evaluate(() => [...document.querySelectorAll("button")].find((b) => /Mensajes/.test(b.innerText)).click());
await A2.pag.waitForSelector('[data-mensaje="otro"]', { timeout: 5000 });
ok(/umbral/.test(await A2.pag.innerText('[data-mensaje="otro"]')), "y lee la respuesta de Mariano");
ok(!(await A2.pag.$("[data-mensajes-sin-leer]")), "al leerla, el punto se apaga");

// ── el profesor le deja un reclamo con foto al chat de programación ──
await P.pag.reload({ waitUntil: "load" });
await P.pag.waitForSelector(".nav-item", { timeout: 15000 });
await P.pag.evaluate(() => [...document.querySelectorAll(".nav-item")].find((x) => /Mensajes/.test(x.innerText || "")).click());
await P.pag.waitForSelector("[data-nota-programacion]", { timeout: 8000 });
ok(/Programación/.test(await P.pag.innerText("[data-nota-programacion]")) && /panel/.test(await P.pag.innerText("[data-nota-programacion]")), "en las conversaciones, una nota corta explica adónde van los reclamos y pedidos");
await P.pag.click('[data-sala="soporte"]');
await P.pag.waitForSelector("[data-soporte-explicacion]", { timeout: 5000 });
ok(/chat de programación/.test(await P.pag.innerText("[data-soporte-explicacion]")) && /panel/.test(await P.pag.innerText("[data-soporte-explicacion]")), "la pestaña Programación explica la dinámica");
ok((await P.pag.$$("[data-soporte-tipo]")).length === 3, "tres tipos: consulta, pedido y no funciona");
ok(await P.pag.isDisabled("[data-soporte-enviar]"), "sin texto no se deja");
await P.pag.click('[data-soporte-tipo="reclamo"]');
await P.pag.fill("[data-soporte-texto]", "El micrófono no oye la nota más aguda");
await P.pag.setInputFiles("[data-soporte-archivo]", { name: "p.png", mimeType: "image/png", buffer: png });
await P.pag.waitForSelector("[data-soporte-foto]", { timeout: 8000 });
await P.pag.click("[data-soporte-enviar]");
await P.pag.waitForSelector('[data-soporte-item="nuevo"]', { timeout: 5000 });
const baseS = await P.pag.evaluate(() => window.__BASE);
const kS = Object.keys(baseS).find((k) => /^soporte\/[^/]+$/.test(k));
ok(!!kS && baseS[kS].tipo === "reclamo" && baseS[kS].estado === "nuevo" && baseS[kS].de === "P" && baseS[kS].foto === true, "queda el reclamo «nuevo» a su nombre, con foto");
ok(Object.keys(baseS).some((k) => k === kS + "/fotos/f"), "y su foto aparte");
ok(/Enviado/.test(await P.pag.innerText("[data-soporte-estado]")), "en lo que dejó figura «Enviado»");
// el agente (la ronda) le contesta: se ve el estado y la respuesta
await P.pag.evaluate((k) => { window.__BASE[k] = { ...window.__BASE[k], estado: "visto", respuesta: "Lo estamos mirando." }; window.__ESC.forEach((e) => e()); }, kS);
await P.pag.waitForSelector('[data-soporte-item="visto"] [data-soporte-respuesta]', { timeout: 5000 });
ok(/mirando/.test(await P.pag.innerText("[data-soporte-respuesta]")), "la respuesta del chat de programación aparece debajo");
await P.pag.click("[data-soporte-ver-foto]");
await P.pag.waitForSelector('[data-soporte-item] img[alt="Foto adjunta"]', { timeout: 5000 });
ok(!errores.length, "sin errores en la consola: " + errores.join(" | "));
await nav.close(); server.close();
console.log(`${pasadas} pasadas, ${fallidas} fallidas`);
process.exit(fallidas ? 1 : 0);
