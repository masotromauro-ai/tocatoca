// pruebas/espera.mjs — espera-1 (23-dic-2026): la entrada no se queda para siempre en «Cargando…» y una versión vieja se actualiza sola. Lo puro, y después la app
// compilada en un navegador, con la base que nunca contesta (lo del iPad de Mauro). `node pruebas/espera.mjs`
import assert from "node:assert/strict"; import fs from "node:fs"; import http from "node:http"; import os from "node:os"; import path from "node:path";
import { execFileSync } from "node:child_process"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
import { AUSENTE_MS, entradaDe, esNueva, leerRed, miraAlVolver } from "../src/shared/espera.js";
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."); let bien = 0, mal = 0;
const ok = (c, n) => { if (c) bien++; else { mal++; console.log("  ✖", n); } };

ok(entradaDe('<script type="module" crossorigin src="/assets/index-I0Gk_q-y.js"></script>') === "/assets/index-I0Gk_q-y.js" && entradaDe("<html>") === "" && entradaDe(null) === "", "lee qué versión dice la portada");
ok(esNueva("/assets/a.js", "/assets/b.js") && !esNueva("/assets/a.js", "/assets/a.js") && !esNueva("", "/assets/b.js") && !esNueva("/assets/a.js", ""), "ante la duda, no es nueva");
ok(miraAlVolver({ ausente: AUSENTE_MS, dentro: true, tab: "inicio" }) && miraAlVolver({ ausente: AUSENTE_MS, dentro: false }), "después de un rato se mira en el inicio o sin haber entrado");
ok(!miraAlVolver({ ausente: AUSENTE_MS, dentro: true, tab: "calibrar" }) && !miraAlVolver({ ausente: 60000, dentro: true, tab: "inicio" }), "no corta lo que se está haciendo, ni recarga por un minuto afuera");

ok(leerRed(null) === "si" && leerRed({ name: "AbortError" }) === "lenta" && leerRed({ name: "AbortError" }, false) === "no" && leerRed(new TypeError("x")) === "no", "una red lenta no es lo mismo que no tener internet");

const { chromium } = createRequire(import.meta.url)("playwright"), dist = fs.mkdtempSync(path.join(os.tmpdir(), "bandomaps-espera-"));
execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--emptyOutDir", "--logLevel", "error"], { cwd: raiz, stdio: "inherit" });
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png" };
let otraVersion = false;
const srv = await new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
  let b = fs.readFileSync(f); if (otraVersion && p === "/index.html" && q.method === "GET") b = Buffer.from(String(b).replace(/\/assets\/index-[^"]+\.js/, "/assets/index-NUEVA.js"));
  r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(q.method === "HEAD" ? undefined : b); }); s.listen(0, "127.0.0.1", () => res(s)); });
const org = "http://127.0.0.1:" + srv.address().port, nav = await chromium.launch();
const falso = (carga, ficha) => `export const auth={},db={};export const A={onAuthStateChanged:(_a,cb)=>{setTimeout(()=>cb({uid:"x",email:"x@ejemplo.invalid",emailVerified:true}),0);return()=>{}}};
export const F={doc:(...p)=>({ruta:p.slice(1).join("/")}),onSnapshot:(ref,f)=>{${ficha}return()=>{}},getDoc:async()=>({exists:()=>false,data:()=>({})}),setDoc:async()=>{},increment:n=>n,collection:()=>({}),getDocs:async()=>({docs:[],forEach(){}}),query:()=>({}),where:()=>({}),limit:()=>({}),orderBy:()=>({}),writeBatch:()=>({set(){},commit:async()=>{}})};
export async function cargarFirebase(){${carga}}`;
const FICHA = 'setTimeout(()=>f({exists:()=>String(ref.ruta).startsWith("usuarios/"),data:()=>({activo:true,rol:"alumno",nivel:"intermedio",nombre:"Ana"}),docs:[],forEach(){}}),0);';
async function abrir(carga, ficha = "") {
  const ctx = await nav.newContext({ viewport: { width: 768, height: 1024 }, serviceWorkers: "block" }), p = await ctx.newPage(); let cargas = 0, red = true;
  await ctx.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== org) return r.abort(); if (!red) return r.abort(); if (red === "lenta" && r.request().method() === "HEAD") return;   // no contesta nunca
    if (u.pathname === "/cuenta/firebase.js") return r.fulfill({ contentType: "text/javascript", body: falso(carga, ficha) }); return r.continue(); });
  p.on("load", () => { cargas++; }); await p.clock.install(); await p.goto(org + "/"); await p.waitForSelector("#root *");
  return { ctx, p, cargas: () => cargas, sinRed: () => { red = false; }, conRed: () => { red = true; }, lenta: () => { red = "lenta"; }, texto: () => p.evaluate(() => document.body.innerText) };
}
const NUNCA = "return new Promise(()=>{})";
await Promise.all([
  (async () => {   // la base no contesta, pero hay internet
    const a = await abrir(NUNCA); await a.p.clock.runFor(9000); ok(/Cargando…/.test(await a.texto()) && !(await a.p.$("[data-reintentar]")), "antes de los 10 s sigue diciendo «Cargando…»");
    await a.p.clock.runFor(1500); await a.p.waitForSelector('[data-espera="tarda"]'); ok(/tardando más de lo normal/.test(await a.texto()), "a los 10 s avisa que tarda");
    if (process.env.CAPTURAS) await a.p.screenshot({ path: process.env.CAPTURAS + "/espera.png" });
    await a.p.waitForTimeout(400); ok(a.cargas() === 1, "si la versión es la misma, no recarga sola");
    const n = a.p.waitForEvent("load"); await a.p.click("[data-reintentar]"); await n; ok(a.cargas() === 2, "«Reintentar» vuelve a cargar"); await a.ctx.close();
  })(),
  (async () => {   // sin internet
    const a = await abrir(NUNCA); a.sinRed(); await a.p.clock.runFor(10500); await a.p.waitForSelector('[data-espera="sin-red"]'); ok(/Parece que no hay internet/.test(await a.texto()), "sin red, dice que no hay internet");
    if (process.env.CAPTURAS) await a.p.screenshot({ path: process.env.CAPTURAS + "/sin-red.png" });
    a.conRed(); const n = a.p.waitForEvent("load"); await a.p.clock.runFor(5500); await n; ok(a.cargas() === 2, "cuando vuelve internet, sigue sola"); await a.ctx.close();
  })(),
  (async () => {   // internet lento: no se dice que no hay, y no se corta lo que está bajando
    const a = await abrir(NUNCA); a.lenta(); await a.p.clock.runFor(10500); await a.p.waitForTimeout(200); await a.p.clock.runFor(6500); await a.p.waitForSelector('[data-espera="lenta"]'); ok(/muy lento/.test(await a.texto()) && !/no hay internet/.test(await a.texto()) && a.cargas() === 1, "con internet lento lo dice, y no recarga"); await a.ctx.close();
  })(),
  (async () => {   // la ficha no llega nunca: el mismo límite
    const a = await abrir("return true"); await a.p.waitForTimeout(500); await a.p.clock.runFor(11000); ok(!!(await a.p.waitForSelector("[data-reintentar]")), "si lo que no llega es la ficha, también ofrece reintentar"); await a.ctx.close();
  })(),
  (async () => {   // Firebase no baja: se dice enseguida
    const a = await abrir("return false"); await a.p.waitForSelector("[data-reintentar]"); ok(/No se pudo comprobar tu cuenta/.test(await a.texto()), "si Firebase no baja, lo dice sin esperar"); await a.ctx.close();
  })(),
]);
{ // versión nueva: al trabarse recarga UNA vez; y dentro de la app, al volver después de media hora
  const a = await abrir(NUNCA), b = await abrir("return true", FICHA); await b.p.clock.runFor(500); await b.p.waitForSelector("[data-practicar]");
  const visible = (p, v) => p.evaluate((v) => { Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v }); document.dispatchEvent(new Event("visibilitychange")); }, v);
  otraVersion = true;
  await visible(b.p, "hidden"); await b.p.clock.fastForward(5 * 60000); await visible(b.p, "visible"); await b.p.waitForTimeout(400); ok(b.cargas() === 1, "cinco minutos afuera: no recarga");
  await visible(b.p, "hidden"); await b.p.clock.fastForward(AUSENTE_MS + 1000); const n = b.p.waitForEvent("load"); await visible(b.p, "visible"); await n; ok(b.cargas() === 2, "media hora afuera y hay versión nueva: se actualiza sola");
  const m = a.p.waitForEvent("load"); await a.p.clock.runFor(10500); await m; ok(a.cargas() === 2, "trabada en «Cargando…» con una versión vieja: se actualiza sola");
  ok(await a.p.evaluate(() => sessionStorage.getItem("bandomaps_recargada")) === "/assets/index-NUEVA.js", "y anota por cuál versión recargó, para no entrar en un círculo");
}
await nav.close(); srv.close(); console.log(`espera: ${bien} pasadas, ${mal} fallidas`); process.exit(mal ? 1 : 0);
