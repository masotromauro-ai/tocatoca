// pruebas/capas-pantalla.mjs — con navegador (capas-1, 29-dic-2026): grabar una vuelta en Ejecución, que se repita sola a tiempo, sumar otra encima, silenciar, deshacer, y que sólo lo vea el administrador.
//   node pruebas/capas-pantalla.mjs        (con DIST=<carpeta> usa una compilación ya hecha; con FOTOS=<carpeta> deja capturas)
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let pasadas = 0, fallidas = 0;
const ok = (c, t) => { if (c) { pasadas++; console.log("✓ " + t); } else { fallidas++; console.log("✖ " + t); } };
async function cargarPlaywright() {
  try { return (await import("playwright")).chromium; } catch (e) {}
  const g = execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim();
  return createRequire(path.join(g, "x.js"))("playwright").chromium;
}
const FIREBASE_FALSO = `
const usuario = { uid: "humo", email: "humo@ejemplo.invalid", emailVerified: true };
const ficha = { activo: true, rol: "@ROL@", nombre: "Humo", mail: "humo@ejemplo.invalid" };
export const VERSION = "humo";
export const firebaseConfig = {};
export const auth = {}; export const db = {};
export const A = { onAuthStateChanged: (_a, cb) => { setTimeout(() => cb(usuario), 0); return () => {}; }, signOut: async () => {} };
export const F = {
  doc: (...p) => ({ ruta: p.slice(1).join("/") }),
  onSnapshot: (ref, ok) => { setTimeout(() => ok({ exists: () => ref.ruta.startsWith("usuarios/"), data: () => ficha, docs: [], forEach() {} }), 0); return () => {}; },
  getDoc: async () => ({ exists: () => false, data: () => ({}) }),
  setDoc: async () => {}, increment: (n) => n, collection: () => ({}), getDocs: async () => ({ docs: [], forEach() {} }),
  query: () => ({}), where: () => ({}), limit: () => ({}), orderBy: () => ({}),
  writeBatch: () => ({ set() {}, commit: async () => {} }),
};
export async function cargarFirebase() { return true; }
`;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
function servir(dir) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html";
      const f = path.join(dir, p);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end("no"); return; }
      r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f));
    }).listen(0, "127.0.0.1", () => ok(s));
  });
}



// Cada sonido que arranca queda anotado: las muestras (con su grabación) y los golpes del metrónomo (osciladores cuadrados)
const ESPIA = `(() => { window.__S = []; const P = AudioScheduledSourceNode.prototype, st = P.start, sp = P.stop;
  AudioBufferSourceNode.prototype.start = function (...a) { this.__n = window.__S.push({ k: "nota", en: performance.now() + Math.max(0, (a[0] || 0) - this.context.currentTime) * 1000, fin: 0 }) - 1; return st.apply(this, a.slice(0, 1)); };
  AudioBufferSourceNode.prototype.stop = function (...a) { if (this.__n !== undefined) window.__S[this.__n].fin = performance.now(); return sp.apply(this, a); };
  OscillatorNode.prototype.start = function (...a) { window.__S.push({ k: this.type === "square" ? "golpe" : "nota", en: performance.now(), t: a[0], f: this.frequency.value }); return st.apply(this, a); }; })();`;

let dist = process.env.DIST; const propia = !dist;
if (propia) { dist = fs.mkdtempSync(path.join(os.tmpdir(), "capas-dist-")); console.log("• compilando…"); execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--logLevel", "error"], { cwd: raiz, stdio: "inherit" }); }
const serv = await servir(dist), origen = "http://127.0.0.1:" + serv.address().port, chromium = await cargarPlaywright();
const nav = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const abrir = async (vp, prefs = {}, rol = "admin") => {
  const c = await nav.newContext({ viewport: vp, hasTouch: true, deviceScaleFactor: process.env.FOTOS ? 2 : 1 }), errores = [];
  await c.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== origen) return r.abort(); if (u.pathname === "/cuenta/firebase.js") return r.fulfill({ contentType: "text/javascript", body: FIREBASE_FALSO.replace("@ROL@", rol) }); return r.continue(); });
  await c.addInitScript(ESPIA); await c.addInitScript((p) => { for (const k of Object.keys(p)) if (!localStorage.getItem(k)) localStorage.setItem(k, JSON.stringify(p[k])); }, prefs);
  const p = await c.newPage(); p.setDefaultTimeout(9000); p.on("pageerror", (e) => errores.push(e.message)); await p.goto(origen + "/"); await p.waitForTimeout(1500);
  const cdp = await c.newCDPSession(p), dedos = new Map();
  const manda = (type) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: [...dedos].map(([id, q]) => ({ id, ...q })) });
  const centro = async (sel) => { const b = await p.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
  return { p, errores, centro, baja: async (id, q) => { dedos.set(id, q); await manda("touchStart"); await p.waitForTimeout(60); }, sube: async (id) => { const q = dedos.get(id); dedos.delete(id); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [{ id, ...q }] }); await p.waitForTimeout(60); },   // al levantar se nombra el dedo que se levanta
    ir: async (re) => { const e = p.locator("[role=dialog] button", { hasText: "Entendido" }); if (await e.count()) await e.first().click(); await p.locator('[data-sala-nav="practicar"]').first().click(); await p.waitForTimeout(300);
      await p.evaluate((x) => { const b = [...document.querySelectorAll(".nav-item")].find((y) => new RegExp(x).test((y.innerText || "").trim())); if (b) b.click(); }, re); await p.waitForTimeout(700); },
    foto: async (n) => { if (process.env.FOTOS) await p.screenshot({ path: path.join(process.env.FOTOS, n + ".png") }); }, cierra: () => c.close() };
};
const caso = async (n, f) => { try { await f(); } catch (e) { ok(false, n + ": " + e.message.split("\n")[0]); } };

const entrar = async (v) => { await v.ir("Ejecución"); await v.p.locator("[data-letrero-fuelle]").waitFor(); await v.p.waitForTimeout(250); };
const RAPIDO = { bandomaps_capas: { bpm: 120, pulsos: 2, compases: 2 }, bandomaps_ejecucion: { mano: "izq" } };   // una vuelta: 4 tiempos, 2 segundos
const obra = (v) => v.p.evaluate(() => JSON.parse(localStorage.getItem("bandomaps_capas") || "{}")), notas = (v) => v.p.evaluate(() => window.__S.filter((x) => x.k === "nota").map((x) => x.en));
const grabando = (v, e) => v.p.waitForFunction((x) => document.querySelector("[data-capas-grabar]").dataset.capasGrabar === x, e);
const toca = async (v, id, q, ms) => { await v.baja(id, q); await v.p.waitForTimeout(ms); await v.sube(id); };

await Promise.all([
  caso("grabar", async () => {
    const v = await abrir({ width: 1080, height: 810 }, RAPIDO); await entrar(v); await v.p.locator("[data-abre-capas]").click(); await v.foto("capas-vacia");
    await v.p.locator("[data-capas-panel] [aria-label=Cerrar]").click(); const q = async (b) => v.centro(`[data-btn="${b}"]`), a = await q("L17"), b = await q("L10"), rec = () => v.centro("[data-capas-grabar]");
    await toca(v, 9, await rec(), 20); await grabando(v, "va"); { const x = await q("L17"); ok(x.x === a.x && x.y === a.y, "cuenta un compás y empieza a grabar, sin que el teclado se corra de lugar"); }
    await v.p.waitForTimeout(400); await v.baja(1, a); await v.baja(2, b); await v.p.waitForTimeout(300); await v.foto("capas-grabando"); await v.sube(1); await v.sube(2); await grabando(v, "");
    let o = await obra(v); ok(o.capas.length === 1 && o.capas[0].notas.map((n) => n.b).sort().join() === "L10,L17", "al terminar la vuelta queda una capa con las dos teclas tocadas juntas");
    const n0 = o.capas[0].notas[0]; ok(n0.t > 0.6 && n0.t < 1.6 && n0.d > 0.4 && n0.d < 1.4, `con su momento y su duración (tiempo ${n0.t}, dura ${n0.d})`);
    await v.p.waitForTimeout(4300); const s = (await notas(v)).slice(2), pri = s.filter((x, i) => !i || x - s[i - 1] > 300), dif = pri.slice(1).map((x, i) => x - pri[i]);
    ok(s.length >= 4 && dif.length >= 1 && dif.every((d) => Math.abs(d - 2000) < 15), `se repite sola, cada vuelta en su lugar (${dif.map(Math.round).join()} ms entre vueltas de 2000)`);
    await toca(v, 9, await rec(), 20); await grabando(v, "va"); await v.p.waitForTimeout(300); await v.baja(1, a); await v.p.waitForTimeout(200); await toca(v, 2, await v.centro("[data-letrero-fuelle]"), 20); await v.p.waitForTimeout(200); await v.sube(1); await grabando(v, "");
    o = await obra(v); ok(o.capas.length === 2 && o.capas[1].notas.map((n) => n.f).join() === "abre,cierra" && Math.abs(o.capas[1].notas[0].t + o.capas[1].notas[0].d - o.capas[1].notas[1].t) < 0.01, "la segunda se suma sin parar, y dar vuelta el fuelle queda grabado sin hueco");
    await v.foto("capas-dos"); await v.p.locator("[data-capas-ajustes]").click(); await v.foto("capas-mezcla"); await v.p.locator("[aria-label='Que suene antes']").first().click(); await v.p.locator("[data-capas-panel] input").first().fill("0.4");
    o = await obra(v); ok(o.capas[0].corr === -10 && o.capas[0].vol === 0.4, "en Mezcla se cambia el volumen y se corre una capa"); await v.p.locator("[data-capas-ajustes]").click();
    await toca(v, 9, await v.centro('[data-capa="1"]'), 20); ok((await obra(v)).capas[0].muda === true, "tocar su número la silencia");
    await toca(v, 9, await v.centro("[data-capas-deshacer]"), 20); ok((await obra(v)).capas.length === 1, "Deshacer saca la última"); await v.p.locator("[data-capas-ajustes]").click(); await v.p.locator("[data-capas-recuperar]").click(); ok((await obra(v)).capas.length === 2, "y Recuperar la trae de vuelta");
    await v.p.locator("[aria-label='Más rápido']").click(); ok((await obra(v)).bpm === 124 && (await obra(v)).capas[0].notas[0].t === n0.t, "la velocidad cambia y lo grabado queda igual");
    await toca(v, 9, await v.centro("[data-capas-tocar]"), 20); await v.p.waitForTimeout(400); const c0 = (await notas(v)).length; await v.p.waitForTimeout(1200); ok((await notas(v)).length === c0, "Parar corta todo");
    await v.p.reload(); await v.p.waitForTimeout(1500); await entrar(v); await v.p.locator("[data-abre-capas]").click(); ok((await v.p.locator("[data-capa]").count()) === 2, "al volver, las capas siguen ahí");
    ok(!v.errores.length, "grabar: sin errores " + v.errores.join()); await v.cierra();
  }),
  caso("vacía", async () => {
    const v = await abrir({ width: 1180, height: 820 }, RAPIDO); await entrar(v); await v.p.locator("[data-abre-capas]").click();
    await v.p.locator('[role=group][aria-label="Compás"] button', { hasText: "3/4" }).click(); ok((await obra(v)).pulsos === 3, "se elige el compás"); await v.p.locator('[role=group][aria-label="Compás"] button', { hasText: "2/4" }).click();
    await toca(v, 9, await v.centro("[data-capas-grabar]"), 20); await grabando(v, "va"); await v.p.waitForTimeout(2300); ok((await v.p.locator("[data-capas-grabar]").getAttribute("data-capas-grabar")) !== "" && !(await obra(v)).capas?.length, "si no se tocó nada, sigue esperando sin sumar una capa vacía");
    await toca(v, 9, await v.centro("[data-capas-grabar]"), 20); await v.p.waitForTimeout(150); ok((await v.p.locator("[data-capas]").getAttribute("data-capas")) === "quieto", "tocarlo de nuevo la descarta y para");
    ok(!v.errores.length, "vacía: sin errores " + v.errores.join()); await v.cierra();
  }),
  caso("tamaños", async () => {
    const capas = Array.from({ length: 6 }, (_, i) => ({ id: i + 1, notas: [{ b: i % 2 ? "R10" : "L10", f: "abre", t: i / 2, d: 0.5 }], aire: [{ t: 0, v: 0.8 }] }));
    for (const [w, h] of [[1080, 810], [810, 1080], [1024, 768]]) for (const mano of ["izq", "ambas"]) {
      const v = await abrir({ width: w, height: h }, { bandomaps_capas: { bpm: 120, pulsos: 4, compases: 8, capas }, bandomaps_ejecucion: { mano } }); await entrar(v); await v.p.locator("[data-abre-capas]").click(); await v.p.waitForTimeout(250); const barra = () => v.p.evaluate(() => document.querySelector("[data-capas]").offsetHeight), alto = await barra();
      const r = await v.p.evaluate(() => { const c = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom]; }, b = document.querySelector("[data-capas]").parentElement.getBoundingClientRect(); return { b: b.bottom, m: [...document.querySelectorAll("[data-capas] button")].map(c), t: [...document.querySelectorAll("[data-btn]")].map(c) }; });
      ok(r.m.every(([a, , c]) => a >= 0 && c <= w) && r.t.every(([a, t, c, d]) => a >= 0 && c <= w && t >= r.b - 1 && d <= h), `${w}×${h}, ${mano}, con 6 capas: los mandos y las teclas entran enteros (${Math.round(r.t[0][2] - r.t[0][0])} px por tecla)`);
      if (w === 1080 && mano === "izq") { await v.p.locator("[data-capas-tocar]").click(); await v.p.waitForTimeout(2500); const n = (await notas(v)).length; ok(n >= 6, `las seis capas suenan (${n} notas)`); } for (let i = 0; i < 6; i++) await v.p.locator("[data-capas-deshacer]").click(); ok((await barra()) === alto, `${w}×${h}, ${mano}: con seis capas o con ninguna, los mandos ocupan lo mismo`); await v.foto(`capas-${w}-${mano}`); 
      await v.cierra();
    }
  }),
  caso("quién", async () => { const v = await abrir({ width: 1080, height: 810 }, {}, "docente"); await entrar(v); ok((await v.p.locator("[data-abre-capas]").count()) === 0, "un profesor ve Ejecución como siempre, sin las capas"); await v.cierra(); }),
]);
await nav.close(); serv.close(); if (propia) fs.rmSync(dist, { recursive: true, force: true });
console.log(`\n${pasadas} pasadas, ${fallidas} fallidas`); process.exit(fallidas ? 1 : 0);
