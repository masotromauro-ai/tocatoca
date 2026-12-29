// pruebas/estudio-pantalla.mjs — el panel «Estudio diario» de la pestaña Bandoneón (estudio-1), con navegador de verdad:  node pruebas/estudio-pantalla.mjs
// Cuida lo que la lógica sola no ve: que se mueva a tiempo, que el teclado muestre la escala en una mano y el acorde en la otra, que se puedan cambiar de mano,
// que pase solo a la próxima tonalidad y que no siga sonando al parar, al cambiar el fuelle o al salir. Con CAPTURAS=<carpeta> deja fotos.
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
const dist = fs.mkdtempSync(path.join(os.tmpdir(), "bandomaps-estudio-"));
execFileSync(path.join(raiz, "node_modules", ".bin", "vite"), ["build", "--outDir", dist, "--emptyOutDir", "--logLevel", "error"], { cwd: raiz, stdio: "inherit" });
const servidor = await new Promise((res) => { const s = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split("?")[0]); if (p === "/") p = "/index.html"; const f = path.join(dist, p);
  if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { "content-type": TIPOS[path.extname(f)] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }); s.listen(0, "127.0.0.1", () => res(s)); });
const origen = "http://127.0.0.1:" + servidor.address().port, foto = process.env.CAPTURAS;
const nav = await (await cargarPlaywright()).launch({ args: ["--autoplay-policy=no-user-gesture-required"] });
const errores = [];
async function abrir(vp, qs = "") {
  const c = await nav.newContext({ viewport: vp, deviceScaleFactor: 1 });
  await c.addInitScript(() => { try { localStorage.setItem("bandomaps_aviso_no", "1"); } catch (e) {}
    window.__SUENA = []; for (const P of [AudioScheduledSourceNode.prototype, AudioBufferSourceNode.prototype]) { const v = P.start; P.start = function (t, ...r) { window.__SUENA.push({ t: t || 0, osc: this instanceof OscillatorNode }); return v.call(this, t, ...r); }; } });
  await c.route("**/*", (r) => { const u = new URL(r.request().url()); if (u.origin !== origen) return r.abort(); if (u.pathname === "/cuenta/firebase.js") return r.fulfill({ contentType: "text/javascript", body: FIREBASE_FALSO }); return r.continue(); });
  const p = await c.newPage(); p.on("pageerror", (e) => errores.push(e.message)); await p.goto(origen + "/" + qs); await p.locator('[data-sala-nav="practicar"]').first().click();
  return { c, p };
}
async function irBandoneon(p, txt) { await p.waitForTimeout(500); await p.evaluate((t) => { const b = [...document.querySelectorAll(".nav-item, button")].find((x) => (x.textContent || "").trim().replace(/^[^A-Za-zÁ-ú]+/, "").startsWith(t)); if (b) b.click(); }, txt); await p.locator('[data-btn="R01"]').waitFor(); }
const elegir = (p, et, v) => p.locator("[data-estudio] label", { has: p.locator("span", { hasText: new RegExp("^" + et + "$") }) }).locator("select").selectOption(v);
const fin = (p, v) => p.locator(`[data-fin="${v}"]`).first().click();
// Las teclas con rótulo (la escala y el acorde) de cada mano
const rotulos = (p) => p.evaluate(() => { const r = { L: [], R: [] }; for (const b of document.querySelectorAll("[data-btn]")) if (Number(getComputedStyle(b).opacity) > 0.9) r[b.dataset.btn[0]].push(b.dataset.btn); return r; });
const ahora = (p) => p.locator("[data-estudio-ahora]").innerText();

try {
  // ── Los botones con su nombre (mandos-2: «fueron muy ocultos y no los encontró») ──
  for (const w of [360, 390, 680, 820, 1280]) {
    const { c, p } = await abrir({ width: w, height: 844 }); await p.locator('[data-accesos] [data-ir="afinador"]').waitFor(); if (w === 390) ok(true, "«Afinar lengüetas» está en el inicio del equipo");
    await p.locator('[data-ir="cancion"]').click(); await p.locator("[data-cartel-fuelle]").waitFor(); await p.waitForTimeout(900);
    const d = await p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), a = [q('[data-esquina="izq"]'), q('[data-esquina="der"]'), q("[data-cartel-fuelle] span"), q("[data-cartel-fuelle]"), q("[data-fuelle-auto]")];
      const pisa = (x, y) => x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom; return { t: document.querySelector('[data-esquina="izq"]').innerText + document.querySelector('[data-esquina="der"]').innerText, mal: pisa(a[0], a[1]) || [2, 3, 4].some((i) => pisa(a[0], a[i]) || pisa(a[1], a[i])) || a[1].right > innerWidth || a[0].left < 0 || a[2].right > a[3].right }; });
    ok(/Cumparsita/.test(d.t) && /Ajustes/.test(d.t) && !d.mal, `Canciones a ${w} px: el nombre de la canción y «Ajustes», sin taparse con el cartel del fuelle ni con el automático`); await c.close();
  }
  // ── Compu: los paneles a la vista ──
  const { c, p } = await abrir({ width: 1200, height: 900 }); await irBandoneon(p, "Bandoneón");
  ok(await p.locator("[data-estudio]").count() === 1, "la pestaña Bandoneón tiene el panel «Estudio diario»");
  ok((await rotulos(p)).L.length === 33, "sin usarlo, el teclado queda como siempre");
  // Lo de entrada (estudio-4): todo el teclado, ida y vuelta, completo abriendo y después completo cerrando, con un botón por acorde de la escala
  ok(await p.locator("[data-estudio-acordes] button").count() === 7, "de entrada, un botón por acorde de la escala"); await p.locator("[data-estudio-acordes] button").nth(1).click(); await p.waitForTimeout(150);
  ok((await rotulos(p)).R.length >= 20 && await p.locator('[data-estudio-fuelle="abre"]').count() === 1, "se ve la escala en todo el teclado, abriendo: " + (await rotulos(p)).R.length);
  if (foto) await p.screenshot({ path: foto + "/estudio-largo.png" });
  await p.locator('button[aria-label="Cierra"]').click(); await p.waitForTimeout(250); ok(await p.locator('[data-estudio-fuelle="cierra"]').count() === 1 && (await ahora(p)).startsWith("I ·"), "tocar «cierra» lleva a la parte de cerrar: " + await ahora(p));
  await elegir(p, "Recorrido", "una"); await elegir(p, "Sentido", "sube"); await elegir(p, "Fuelle", "uno"); await p.locator('button[aria-label="Abre"]').click(); await p.waitForTimeout(150);
  await elegir(p, "Cada nota", "1"); ok(await p.locator('[data-estudio-fin] [data-fin="para"]').getAttribute("aria-pressed") === "true", "de entrada, al terminar la escala para (estudio-3)"); await fin(p, "sigue");
  await p.locator('input[aria-label="Tempo"]').fill("200");
  await p.locator("[data-estudio-acordes] button").nth(1).click(); await p.waitForTimeout(150);
  ok((await ahora(p)) === "ii · Rem", "tocar un acorde lleva a esa posición: " + await ahora(p));
  let r = await rotulos(p); ok(r.R.length === 8 && r.L.length === 3, "la derecha muestra la escala (8) y la izquierda el acorde (3): " + r.R.length + "/" + r.L.length);
  if (foto) await p.screenshot({ path: foto + "/estudio-compu.png" });
  await p.locator("[data-estudio-cambiar]").click();
  for (let i = 0; i < 30; i++) { await p.waitForTimeout(100); r = await rotulos(p); if (r.L.length === 8 && r.R.length === 3) break; }   // hasta 3 s: con 150 ms fijos fallaba a veces
  ok(r.L.length === 8 && r.R.length === 3, "al cambiar de mano, la escala pasa a la izquierda y el acorde a la derecha");
  await elegir(p, "Acordes", "7"); await p.waitForTimeout(150); ok((await rotulos(p)).R.length === 4, "con séptima, la derecha toca cuatro notas");
  const escalas = () => p.locator('[data-estudio] select').evaluateAll((l) => l.flatMap((s) => [...s.options].map((o) => o.value)).filter((v) => /^(mayor|menor|penta)/.test(v)).join());
  ok(await escalas() === "mayor,menor,menorA,menorM", "«Escalas» no ofrece las pentatónicas"); await p.locator('[data-estudio-cual="penta"]').click(); await p.waitForTimeout(150);
  ok(await escalas() === "pentaM,pentam" && await p.locator('[data-estudio-cual="penta"]').getAttribute("aria-pressed") === "true", "«Pentatónicas» ofrece sólo las suyas");
  await elegir(p, "Escala", "pentam"); const seis = []; for (let i = 0; i < 12; i++) { await p.waitForTimeout(150); const r = await rotulos(p); seis.push(r.L.length + "/" + r.R.length); if (r.L.length === 6 && !r.R.length) break; }   // el brillo de las teclas cambia de a poco: se espera a que termine (hasta 1,8 s)
  if (process.env.MIRAR) console.log("teclas prendidas L/R cada 150 ms:", seis.join(" ")); ok(await p.locator("[data-estudio-acordes] button").count() === 6 && (await rotulos(p)).L.length === 6 && (await rotulos(p)).R.length === 0, "pentatónica menor: seis notas y ningún acorde");
  ok(await p.locator("[data-estudio]").getByText("Con séptima").count() === 0, "con la pentatónica no se ofrecen acordes"); await p.locator("[data-estudio-acordes] button").nth(1).click(); await p.waitForTimeout(150); ok(/^b?♭?3 · /.test(await ahora(p)), "dice el grado y la nota: " + await ahora(p));
  if (foto) await p.screenshot({ path: foto + "/estudio-pentatonica.png" });
  await elegir(p, "Recorrido", "todo"); await p.waitForTimeout(200); ok((await rotulos(p)).L.length >= 12 && await p.locator("[data-estudio-acordes] button").count() === 5, "«Todo el teclado» enciende la pentatónica en todas las octavas: " + (await rotulos(p)).L.length);
  if (foto) await p.screenshot({ path: foto + "/estudio-todo.png" });
  // ── Melodía a saltos y fuelle cada cuatro notas (estudio-4) ──
  await elegir(p, "Orden", "saltos"); await elegir(p, "Fuelle", "cuatro"); await p.waitForTimeout(150); ok(await p.locator('[data-estudio] label span', { hasText: /^Sentido$/ }).count() === 0, "a saltos no se ofrece el sentido");
  const melodia = async () => { await p.locator("[data-otra-melodia]").click(); const l = []; for (let i = 0; i < 8; i++) { l.push(await ahora(p)); await p.locator('[data-estudio] button[aria-label="Paso siguiente"]').click(); await p.waitForTimeout(40); } return l.join("|"); };
  const m1 = await melodia(), m2 = await melodia(); ok(m1 !== m2, "«Otra melodía» da otra: " + m1 + " / " + m2);
  await elegir(p, "Cada nota", "1"); await p.locator('input[aria-label="Tempo"]').fill("200"); await p.evaluate(() => { window.__FU = []; let u = ""; const f = () => { const e = document.querySelector("[data-estudio-fuelle]"), b = document.querySelector('button[aria-label="Cierra"]'); const v = e && e.dataset.estudioFuelle; if (v && v !== u) { u = v; window.__FU.push([v, performance.now()]); } }; window.__OJO = new MutationObserver(f); window.__OJO.observe(document.body, { subtree: true, childList: true, attributes: true }); });
  await p.locator("[data-estudio-tocar]").click(); await p.waitForTimeout(6600); const FU = (await p.evaluate(() => { window.__OJO.disconnect(); return window.__FU; })).slice(-4), df = FU.slice(1).map((x, i) => x[1] - FU[i][1]);
  ok(FU.length === 4 && df.every((x) => Math.abs(x - 1200) < 80), "el fuelle cambia solo cada cuatro notas, a tiempo: " + JSON.stringify(df.map(Math.round))); ok((await p.locator("[data-estudio-tocar]").innerText()).includes("Parar"), "y sigue sonando al cambiar el fuelle");
  if (foto) await p.screenshot({ path: foto + "/estudio-saltos.png" }); await p.locator("[data-estudio-tocar]").click();
  // ── Melodías (melodia-1): ocho compases con su ritmo; con notas de paso, las de afuera se avisan ──
  await elegir(p, "Orden", "melodia"); await p.waitForTimeout(150); ok(await p.locator('[data-estudio] label span', { hasText: /^(Sentido|Cada nota)$/ }).count() === 0 && await p.locator("[data-estudio-melodia]").count() === 1, "la melodía no ofrece sentido ni figura, y se explica");
  const n1 = await melodia(), n2 = await melodia(); ok(n1 !== n2, "«Otra melodía» da otra");
  await elegir(p, "Orden", "paso"); await p.waitForTimeout(150); let afuera = 0; for (let i = 0; i < 28; i++) { if (await p.locator('[data-estudio-paso="fuera"]').count()) { afuera++; if (foto && afuera === 1) await p.screenshot({ path: foto + "/estudio-paso.png" }); } const s = p.locator('[data-estudio] button[aria-label="Paso siguiente"]'); if (await s.isDisabled()) break; await s.click(); await p.waitForTimeout(30); }
  ok(afuera >= 1, "las notas de paso dicen «Nota de paso»: " + afuera); await p.locator("[data-estudio-tocar]").click(); await p.waitForTimeout(2600); const donde = await ahora(p); await p.waitForTimeout(1500); ok((await ahora(p)) !== donde || (await p.locator("[data-estudio-tocar]").innerText()).includes("Parar"), "la melodía corre"); await p.locator("[data-estudio-tocar]").click();
  await elegir(p, "Orden", "escala"); await elegir(p, "Fuelle", "uno"); await elegir(p, "Recorrido", "una"); if (await p.locator('button[aria-label="Abre"][aria-pressed="false"]').count()) await p.locator('button[aria-label="Abre"]').click();
  await p.locator('[data-estudio-cual="acordes"]').click(); await p.waitForTimeout(150); ok(await escalas() === "mayor,menor,menorA,menorM" && await p.locator("[data-estudio]").getByText("Con séptima").count() > 0, "al volver están las escalas con sus acordes"); await elegir(p, "Escala", "mayor"); await elegir(p, "Tonalidad", "C");
  // ── Que se mueva a tiempo y pase de tonalidad ──
  await p.evaluate(() => { window.__P = []; const e = document.querySelector("[data-estudio-ahora]"); let u = ""; new MutationObserver(() => { if (e.textContent !== u) { u = e.textContent; window.__P.push([u, performance.now()]); } }).observe(e, { childList: true, characterData: true, subtree: true }); window.__SUENA.length = 0; });
  await p.locator("[data-estudio-tocar]").click(); await p.waitForTimeout(4700);
  const P = await p.evaluate(() => window.__P), ac = P.filter((x) => x[0].includes("·"));
  ok(P.slice(0, 4).map((x) => x[0]).join("") === "4321", "cuatro tiempos de entrada: " + P.slice(0, 4).map((x) => x[0]).join(" "));
  ok(ac.slice(0, 7).map((x) => x[0].split(" ")[0]).join(" ") === "I△7 ii7 iii7 IV△7 V7 vi7 viiø7", "recorre los acordes en orden: " + ac.map((x) => x[0]).join(" | "));
  const paso = (ac[6][1] - ac[0][1]) / 6; ok(Math.abs(paso - 300) < 25, "a 200 por minuto, un paso cada 300 ms: " + paso.toFixed(1));
  ok(ac.some((x) => x[0].includes("Sol△7")) && await p.locator("[data-estudio] select").first().inputValue() === "G", "al terminar Do sigue sola en Sol");
  const S = await p.evaluate(() => window.__SUENA); ok(S.length > 40, "suena: " + S.length + " sonidos programados");
  const golpes = [...new Set(S.filter((x) => x.osc).map((x) => x.t.toFixed(3)))].map(Number).sort((a, b) => a - b), d = golpes.slice(1).map((x, i) => x - golpes[i]);
  ok(d.length > 8 && d.every((x) => Math.abs(x - 0.3) < 0.005), "el metrónomo cae exacto también al cambiar de tonalidad: " + d.map((x) => x.toFixed(3)).join(" "));
  await p.locator("[data-estudio-tocar]").click(); await p.waitForTimeout(100); const n0 = await p.evaluate(() => window.__SUENA.length); await p.waitForTimeout(700);
  ok(await p.evaluate(() => window.__SUENA.length) === n0, "al parar no se programa nada más");
  await p.locator("[data-estudio-tocar]").click(); await p.waitForTimeout(500); await p.locator('button[aria-label="Cierra"]').click(); await p.waitForTimeout(150);
  ok((await p.locator("[data-estudio-tocar]").innerText()).includes("Empezar"), "cambiar el fuelle lo para");
  await fin(p, "para"); await elegir(p, "Cada nota", "0.25"); await p.locator("[data-estudio-tocar]").click(); await p.waitForTimeout(2600);
  ok((await p.locator("[data-estudio-tocar]").innerText()).includes("Empezar"), "con «Parar» termina solo");
  await p.locator("[data-estudio] button", { hasText: "Sacar del teclado" }).click(); await p.waitForTimeout(400); ok((await rotulos(p)).L.length === 33 && !(await p.locator("[data-estudio-tira]").count()), "«Sacar del teclado» lo deja como antes");
  await elegir(p, "Cómo", "vuelta"); await p.waitForTimeout(100); ok(await p.locator("[data-estudio-acordes] button").count() === 8, "una escala sobre cada acorde: ocho acordes");
  await p.reload(); await p.locator('[data-sala-nav="practicar"]').first().click(); await irBandoneon(p, "Bandoneón");
  ok(await p.locator("[data-estudio] select[data-x], [data-estudio] select").evaluateAll((l) => l.some((s) => s.value === "vuelta")) && (await p.locator("[data-estudio-cambiar]").innerText()).replace(/\s+/g, " ").toLowerCase().startsWith("mano izquierda escala"), "recuerda lo elegido");
  await c.close();
  // ── Teléfono, en inglés ──
  const m = await abrir({ width: 390, height: 844 }, "?lang=en"); await m.p.waitForTimeout(300);
  await m.p.evaluate(() => { const b = [...document.querySelectorAll("button")].find((x) => /menu|☰/i.test((x.getAttribute("aria-label") || "") + x.textContent)); if (b && !document.querySelector(".nav-item")) b.click(); });
  await irBandoneon(m.p, "Bandoneon"); await m.p.locator('[role="tab"]', { hasText: "Daily study" }).click(); await m.p.locator("[data-estudio-acordes] button").nth(6).click(); await m.p.waitForTimeout(300); ok(await m.p.locator('[data-estudio-fuelle="abre"]').innerText().then((x) => /Opening/.test(x)), "en inglés dice Opening");
  ok((await ahora(m.p)) === "vii° · B°", "en inglés los acordes van con letras: " + await ahora(m.p));
  ok(await m.p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "en el teléfono nada se sale de la pantalla");
  await m.p.locator("[data-estudio-tocar]").click(); await m.p.waitForTimeout(1500);
  const v = await m.p.evaluate(() => { const q = (s) => document.querySelector(s).getBoundingClientRect(), n = document.querySelector('[data-sala-nav="mensajes"]').getBoundingClientRect(); const ys = [...document.querySelectorAll("[data-btn]")].map((b) => b.getBoundingClientRect()); return { tira: q("[data-estudio-tira]").top, arriba: Math.min(...ys.map((r) => r.top)), abajo: Math.max(...ys.map((r) => r.bottom)), pie: n.top }; });
  ok(v.tira >= 50 && v.arriba > v.tira && v.abajo < v.pie + 2, "al empezar en el teléfono se ven los dos teclados y los mandos: " + JSON.stringify(v));
  if (foto) await m.p.screenshot({ path: foto + "/estudio-telefono.png" });
  await m.c.close();
  ok(!errores.length, "sin errores en la página: " + errores.slice(0, 3).join(" | "));
} catch (e) { fallidas++; console.log("✖ se cortó: " + e.message.split("\n").slice(0, 4).join(" ")); }
await nav.close(); servidor.close();
console.log(`${pasadas} bien, ${fallidas} mal`); process.exit(fallidas ? 1 : 0);
