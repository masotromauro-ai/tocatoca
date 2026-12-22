// pruebas/afinador-pantalla.mjs — «Afinar lengüetas» (afinacion-3) con navegador y un micrófono falso:  node pruebas/afinador-pantalla.mjs
// Cuida lo que contó Mariano: que el resultado quede al soltar la nota, que se entienda sin números, que se pueda anotar lengüeta por lengüeta y que esté el manual. Con CAPTURAS=<carpeta> deja fotos.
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
const FIREBASE_FALSO = `
export const VERSION = "humo"; export const firebaseConfig = {}; export const auth = {}; export const db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb({ uid: "x", email: "x@ejemplo.invalid", emailVerified: true }), 0); return () => {}; }, signOut: async () => {} };
export const F = { doc: (...p) => ({ ruta: p.slice(1).join("/") }), onSnapshot: (ref, f) => { setTimeout(() => f({ exists: () => String(ref.ruta).startsWith("usuarios/"), data: () => ({ activo: true, rol: "admin", nombre: "Prueba" }), docs: [], forEach() {} }), 0); return () => {}; },
  getDoc: async () => ({ exists: () => false, data: () => ({}) }), setDoc: async () => {}, increment: (n) => n, collection: () => ({}), getDocs: async () => ({ docs: [], forEach() {} }), query: () => ({}), where: () => ({}), limit: () => ({}), orderBy: () => ({}), writeBatch: () => ({ set() {}, commit: async () => {} }) };
export async function cargarFirebase() { return true; }`;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
const dist = fs.mkdtempSync(path.join(os.tmpdir(), "bandomaps-afinador-"));
execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--emptyOutDir", "--logLevel", "error"], { cwd: raiz, stdio: "inherit" });
const servidor = await new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }); s.listen(0, "127.0.0.1", () => res(s)); });
const origen = "http://127.0.0.1:" + servidor.address().port, foto = process.env.CAPTURAS;

// El micrófono falso: un La4 con la lengüeta grave 12 ¢ baja y la aguda (una octava arriba) 9 ¢ alta; suena 3,8 s y calla 2,4 s, en bucle
const SR = 48000, ON = 3.8, OFF = 2.4, wav = path.join(dist, "nota.wav");
{ const n = Math.round(SR * (ON + OFF)), b = Buffer.alloc(44 + 2 * n), f1 = 440 * Math.pow(2, -12 / 1200), f2 = 880 * Math.pow(2, 9 / 1200);
  b.write("RIFF", 0); b.writeUInt32LE(36 + 2 * n, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(2 * n, 40);
  for (let i = 0; i < n; i++) { const x = i / SR; let v = (Math.random() - 0.5) * 0.001; if (x > OFF / 2 && x < OFF / 2 + ON) { for (let h = 1; h <= 6; h++) v += 0.1 / h * Math.sin(2 * Math.PI * f1 * h * x); for (let h = 1; h <= 3; h++) v += 0.09 / h * Math.sin(2 * Math.PI * f2 * h * x); } b.writeInt16LE(Math.round(v * 32000), 44 + 2 * i); } fs.writeFileSync(wav, b); }
const nav = await (await cargarPlaywright()).launch({ args: ["--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--use-file-for-fake-audio-capture=" + wav] });
const errores = [];
async function abrir(vp, qs = "") {
  const c = await nav.newContext({ viewport: vp, deviceScaleFactor: foto ? 2 : 1, permissions: ["microphone"] });
  await c.addInitScript(() => { try { localStorage.setItem("bandomaps_aviso_no", "1"); } catch (e) {} });
  await c.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== origen) return r.abort(); if (u.pathname === "/cuenta/firebase.js") return r.fulfill({ contentType: "text/javascript", body: FIREBASE_FALSO }); return r.continue(); });
  const p = await c.newPage(); p.on("pageerror", (e) => errores.push(e.message)); await entrar(p, qs); return { c, p };
}
async function entrar(p, qs = "") { await p.goto(origen + "/" + qs); await p.locator('[data-sala-nav="practicar"]').first().click(); await p.waitForSelector(".nav-item", { state: "attached" }); await p.evaluate(() => [...document.querySelectorAll(".nav-item")].find((x) => /Afinar lengüetas|Tune reeds/.test(x.textContent)).click()); await p.waitForSelector("[data-afinador]"); }
const fila = (p, cual) => p.locator(`[data-lengueta="${cual}"]`);
try {
  const { c, p } = await abrir({ width: 390, height: 844 });
  ok(await p.locator("[data-manual] li").count() >= 6, "la primera vez, el manual está abierto");
  if (foto) await p.screenshot({ path: foto + "/afinador-manual.png", fullPage: true });
  await p.locator("[data-manual-listo]").click(); ok(await p.locator("[data-manual] li").count() === 0, "«Entendido» lo cierra");
  await p.locator("[data-afinador-escuchar]").click();
  await p.waitForSelector('[data-afinador-fase="lista"]', { timeout: 16000 });
  if (foto) await p.screenshot({ path: foto + "/afinador-lista.png" });
  ok(await p.locator("[data-afinador-resultado]").getAttribute("data-midi") === "69", "reconoce el La4");
  ok(await fila(p, "grave").getAttribute("data-accion") === "subir" && await fila(p, "aguda").getAttribute("data-accion") === "bajar", "la grave está baja (subirla) y la aguda, la de la octava, alta (bajarla)");
  const tx = await fila(p, "grave").innerText(); ok(/un poco/.test(tx) && /1[123] ¢/.test(tx) && !/Hz/.test(tx), "lo dice en palabras y con una sola cifra: " + tx.replace(/\n/g, " "));
  await p.waitForSelector('[data-afinador-fase="espera"]', { timeout: 6000 });
  ok(await p.locator("[data-lengueta]").count() === 2 && /un poco/.test(await fila(p, "grave").innerText()), "al soltar la nota el resultado queda");
  if (foto) await p.screenshot({ path: foto + "/afinador-soltada.png" });
  await p.locator("[data-afinador-escuchar]").click(); await p.waitForTimeout(300);
  ok(await p.locator("[data-lengueta]").count() === 2, "y queda también al dejar de escuchar");
  await p.locator('[data-opciones="fuelle"] [data-valor="cierra"]').click(); await p.locator("[data-afinador-anotar]").click();
  ok(await p.locator("[data-hoja-fila]").count() === 1 && /La4 · Mano derecha · cerrando/.test((await p.locator("[data-hoja-fila]").innerText()).replace(/\s+/g, " ")), "«Anotar» la suma a la hoja, con la mano y el fuelle");
  await p.locator("[data-hoja-fila] input").fill("la del medio"); await c.grantPermissions(["clipboard-read", "clipboard-write"]); await p.locator("[data-hoja-copiar]").click(); await p.waitForTimeout(200);
  const cop = await p.evaluate(() => navigator.clipboard.readText()); ok(/^La4 · Mano derecha · cerrando → Lengüeta grave: ▲ Subirla 1[123] ¢; Lengüeta aguda: ▼ Bajarla \d+ ¢ \(la del medio\)$/.test(cop), "«Copiar» deja un texto para mandar: " + cop);
  await p.locator("details summary", { hasText: "Más opciones" }).click(); await p.locator("[data-afinador-numeros]").check(); ok(/Hz/.test(await fila(p, "aguda").innerText()), "los números se ven si se piden: " + (await fila(p, "aguda").innerText()).replace(/\n/g, " "));
  if (foto) await p.screenshot({ path: foto + "/afinador-hoja.png", fullPage: true });
  await entrar(p); ok(await p.locator("[data-hoja-fila]").count() === 1 && await p.locator("[data-manual] li").count() === 0, "al volver, la hoja sigue y el manual ya no se abre solo");
  await p.locator("[data-hoja-borrar]").click(); ok(await p.locator("[data-hoja-fila]").count() === 1, "borrar todo pide confirmar"); await p.locator("[data-hoja-borrar]").click(); ok(await p.locator("[data-hoja-fila]").count() === 0, "y borra");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "nada se sale de la pantalla");
  await entrar(p, "?lang=en"); await p.locator("[data-manual-abrir]").click(); await p.waitForTimeout(300); const ing = await p.locator("[data-afinador]").innerText(); ok(/How to use it/.test(ing) && !/[áéíóúñ¿¡]/.test(ing.replace(/bandoneón|Español/gi, "")), "en inglés, entero: " + (ing.match(/.*[áéíóúñ¿¡].*/) || [""])[0]);
  await c.close(); ok(!errores.length, "sin errores en la página: " + errores.slice(0, 3).join(" | "));
} catch (e) { fallidas++; console.log("✖ se cortó: " + e.message.split("\n").slice(0, 4).join(" ")); }
await nav.close(); servidor.close();
console.log(`${pasadas} bien, ${fallidas} mal`); process.exit(fallidas ? 1 : 0);
