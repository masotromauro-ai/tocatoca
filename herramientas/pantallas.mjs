// herramientas/pantallas.mjs — dibuja cada pantalla de la app sin navegador, como alumno, profesor y administrador (parte del freno). Sello: pantallas-1 (26-dic-2026).
// Usa el dibujo de React para servidores: atrapa lo que se rompe al ABRIR una pantalla (un nombre que no existe, un dato que falta). No toca botones ni corre efectos: eso, los bancos con navegador.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const guardado = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear(), key: () => null, length: 0 }; };
const nada = () => {}, medios = () => ({ matches: false, addEventListener: nada, removeEventListener: nada, addListener: nada, removeListener: nada });
Object.assign(globalThis, { window: globalThis, localStorage: guardado(), sessionStorage: guardado(), location: new URL("https://ejemplo.invalid/"), matchMedia: medios, innerWidth: 1280, innerHeight: 800, addEventListener: nada, removeEventListener: nada, dispatchEvent: nada });

const v = await createServer({ root: raiz, appType: "custom", logLevel: "error", server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
let mal = 0, bien = 0;
try {
  const { default: App } = await v.ssrLoadModule("/src/App.jsx");
  const { PESTANAS } = await v.ssrLoadModule("/src/shared/catalogo.js");
  const { ENTRADA, puedeVerTab, HABILITABLES } = await v.ssrLoadModule("/src/shared/roles.js");
  const { createElement } = await import("react"), { prerender } = await import("react-dom/static.edge");
  for (const [rol, vista] of [["admin", "admin"], ["docente", "profesor"], ["alumno", "alumno"]]) {
    Object.assign(globalThis, { __ROL: rol, __ALUMNO: rol === "alumno", __USUARIO: "Ana", __EXTRAS: rol === "alumno" ? HABILITABLES : [] });
    for (const tab of Object.keys(PESTANAS)) {
      if (!puedeVerTab(vista, tab, { extras: HABILITABLES, limite: null })) continue;
      ENTRADA[vista] = tab;
      const errores = [];
      let html = "";
      try { html = await new Response((await prerender(createElement(App), { onError: (e) => { errores.push(e); } })).prelude).text(); } catch (e) { errores.push(e); }
      if (errores.length || html.length < 500) { mal++; console.log(`✖ ${rol} · ${tab}: ${errores[0] ? String(errores[0].stack || errores[0]).split("\n").slice(0, 3).join(" ") : "quedó vacía"}`); } else { bien++; if (process.argv.includes("--ver")) console.log(rol, tab, html.length); }
    }
  }
} finally { await v.close(); }
console.log(`${bien} pantallas bien, ${mal} mal`);
process.exit(mal ? 1 : 0);
