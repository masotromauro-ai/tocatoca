/* ═══════════════════════════════════════════════════════════
   desarrollo/paquete.js — el .zip de UNA parte de BandoMaps, para trabajarla con un chat gratuito de Claude. Sello: paquete-3 (29-dic-2026: en qué carpeta va cada archivo de una parte); paquete-2 (26-dic-2026: qué pasó con la última subida).
   Mauro, 25-dic-2026: «la parte del desarrollo bajando las partes del repositorio desde el panel de invitados podría tenerlo directamente desde la página de administrador».
   Sale de chat.js del panel (chat-7), sin lo que acá no hace falta: todas las partes de areas.json viajan como archivos enteros con su ruta real.
   Lógica pura salvo `bajar`, que lee el repositorio. La usa features/administracion/DesarrolloTab.jsx; la prueba es pruebas/desarrollo.mjs.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "paquete-3";
export const REPO = "masotromauro-ai/tocatoca";
export const SUBIR = `https://github.com/${REPO}/upload/main`;
export const GUIA = `https://github.com/${REPO}/blob/main/GUIA-PARA-TU-CHAT.md`;
const crudo = (ruta) => `https://raw.githubusercontent.com/${REPO}/main/${ruta}`;
const linea = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

/** Las partes que se pueden bajar: [{ id, titulo, que, archivos, … }]. */
export const partesDe = (mapa) => (mapa.areas || []).map((a) => ({ ...a, archivos: a.archivos && a.archivos.length ? a.archivos : [mapa.archivo || "src/App.jsx"] })).sort((a, b) => a.titulo.localeCompare(b.titulo, "es"));
async function leer(ruta, pedir) { const r = await pedir(crudo(ruta), { cache: "no-store" }); if (!r.ok) throw new Error(ruta + ": " + r.status); return r.text(); }
export const leerPartes = async (pedir = fetch) => partesDe(JSON.parse(await leer("areas.json", pedir)));
/** En qué carpeta va cada archivo de una parte, con el enlace para subirlo ahí: [{ carpeta, archivos: ["X.jsx"], url }]. Sirve en una tablet, donde no se puede arrastrar una carpeta. */
export function destinos(area) {
  const m = new Map();
  for (const f of area.archivos) { const i = f.lastIndexOf("/"), c = i < 0 ? "" : f.slice(0, i); m.set(c, [...(m.get(c) || []), f.slice(i + 1)]); }
  return [...m].map(([carpeta, archivos]) => ({ carpeta, archivos, url: carpeta ? `${SUBIR}/${carpeta}` : SUBIR }));
}
/** Lee la versión de HOY de esa parte y arma el zip. Si falta un archivo no se entrega a medias: tira. */
export async function bajar(area, fecha, pedir = fetch) {
  const [guia, ...textos] = await Promise.all(["GUIA-PARA-TU-CHAT.md", ...area.archivos].map((f) => leer(f, pedir)));
  const reales = area.archivos.map((ruta, i) => ({ ruta, texto: textos[i] }));
  return { nombre: `bandomaps-${area.id}-${fecha}.zip`, datos: armarZip(archivosDelPaquete({ proyecto: "BandoMaps", repo: REPO, area, reales, guia, fecha }), fecha) };
}

/** Qué pasó con lo último que se subió a main: "publicada", "revisando" o "frenada" (herramientas/freno.mjs no la dejó salir). "" si no se sabe. Lo dice Vercel en el commit. */
export function leerSubida(d) {
  const s = ((d && d.statuses) || []).find((x) => /tocatoca-il7f/.test(x.context));
  return s ? { success: "publicada", pending: "revisando", failure: "frenada", error: "frenada" }[s.state] || "" : "";
}
export const ultimaSubida = async (pedir = fetch) => { const r = await pedir(`https://api.github.com/repos/${REPO}/commits/main/status`, { cache: "no-store" }); return r.ok ? leerSubida(await r.json()) : ""; };
/** Los archivos que van adentro del zip: el LEEME (las reglas para el chat), el código con su ruta real y la guía general. */
export function archivosDelPaquete({ proyecto = "", repo = "", area, reales, guia = "", fecha = "" }) {
  const texto = reales.map((r) => r.texto).join("\n"), lineas = texto.split("\n").length, unidades = Math.round(texto.length / 3.3), L = [];
  L.push(`# ${linea(proyecto)} · ${linea(area.titulo)} — paquete para trabajar con tu chat`);
  L.push("");
  L.push(`Armado en BandoMaps (Administración → Desarrollo)${fecha ? " el " + fecha : ""}. El código vive en el repositorio${repo ? ` \`${repo}\`` : ""}.`);
  L.push("");
  L.push("## Tu pedido");
  L.push("");
  L.push("_(escribí acá qué querés cambiar en esta área, con tus palabras, y dale este zip a tu Claude: una sesión gratuita alcanza)_");
  L.push("");
  L.push("## Qué hay en este zip");
  L.push("");
  L.push("- `LEEME.md` — esto: las reglas para que tu chat trabaje sin romper nada.");
  for (const r of reales) L.push(`- \`${r.ruta}\` — el código del área: **esto es lo que se puede cambiar**.`);
  if (guia) L.push("- `guia-general.md` — las reglas del proyecto entero: mandan sobre todo.");
  L.push("");
  L.push("## Para tu chat: las reglas, precisas");
  L.push("");
  L.push("1. **Devolvé cada archivo que cambies COMPLETO**, con el MISMO nombre y la misma ruta que tiene en este zip, listo para sustituir tal cual en el repositorio. Nada de fragmentos, diffs ni «…el resto queda igual».");
  L.push("2. Cada archivo de código conserva su ruta real del repositorio: lo que devuelvas con esa ruta se sustituye directo.");
  L.push("3. **No cambies** el nombre, los parámetros ni el comportamiento de una pieza que usan otras áreas (las que la guía marque como intocables): otras partes del sitio dependen de eso.");
  L.push("4. **Si te falta algo** —un archivo, una pieza que no está acá—, **no lo inventes ni lo supongas**: decí exactamente qué archivo o pieza necesitás, y la persona te baja el paquete del área que lo tiene.");
  L.push("5. No agregues dependencias (npm) ni archivos nuevos sin decirlo y explicar por qué. En todo lo demás manda `guia-general.md`.");
  L.push("6. Terminá tu respuesta con la lista de los archivos que devolvés y, en una línea cada uno, qué cambiaste y por qué.");
  L.push("");
  L.push("## Cómo vuelve el trabajo");
  L.push("");
  L.push("1. La persona baja los archivos que le devolviste.");
  L.push("2. **Si es colaboradora del repositorio**, los sube en GitHub: entra a la carpeta de cada archivo → «Add file» → «Upload files» → arrastra el archivo (con el mismo nombre, reemplaza al viejo) → escribe en una línea qué cambió → «Commit changes». Un cambio por subida.");
  L.push("3. **Si no usa GitHub**, avisa en BandoMaps (Mensajes → Programación) y los sube Claude.");
  L.push("");
  L.push("En los dos caminos se verifica contra el resto del proyecto antes de llegar a los alumnos. Para el próximo cambio, la persona vuelve a bajar el zip: siempre se trabaja sobre la versión de hoy.");
  L.push("");
  L.push("## Esta área");
  L.push("");
  L.push(`- **Qué hace:** ${linea(area.que)}`);
  L.push(`- **Tamaño:** ${lineas} líneas, unas ${Math.max(1, Math.round(unidades / 1000))} mil unidades de lectura.`);
  if (area.destino) L.push(`- **Adónde va cuando se parta:** ${linea(area.destino)}`);
  if (area.probar) L.push(`- **Cómo probarla:** ${linea(area.probar)}`);
  if (area.riesgo) L.push(`- **Riesgo de tocarla:** ${linea(area.riesgo)}`);
  if (unidades > 20000) L.push("- ⚠ **Es un área grande**: conviene pedir un cambio muy puntual, o partirla primero (está en el plan de arquitectura).");
  L.push("");
  const archivos = [{ nombre: "LEEME.md", texto: L.join("\n") }];
  for (const r of reales) archivos.push({ nombre: r.ruta, texto: String(r.texto) });
  if (guia) archivos.push({ nombre: "guia-general.md", texto: String(guia).trim() });
  return archivos;
}

/* El CRC32 que el formato ZIP exige para cada archivo, tabla clásica (polinomio 0xEDB88320). */
let TABLA_CRC = null;
export function crc32(bytes) {
  if (!TABLA_CRC) {
    TABLA_CRC = new Int32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; TABLA_CRC[n] = c; }
  }
  let c = -1;
  for (let i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

/** Un ZIP sin compresión (STORE) con esos archivos de texto. Devuelve los bytes (Uint8Array). */
export function armarZip(archivos, fecha = "") {
  const enc = new TextEncoder();
  const [a, m, d] = /^\d{4}-\d{2}-\d{2}/.test(fecha) ? fecha.slice(0, 10).split("-").map(Number) : [1980, 1, 1];
  const dosFecha = ((Math.min(127, Math.max(0, a - 1980)) << 9) | ((m & 15) << 5) | (d & 31));
  const dosHora = 12 << 11;                                        // mediodía: un zip no precisa la hora real
  const u16 = (v) => [v & 255, (v >>> 8) & 255];
  const u32 = (v) => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255];
  const partes = [], centrales = [];
  let offset = 0;
  for (const f of archivos) {
    const nombre = enc.encode(String(f.nombre)), datos = enc.encode(String(f.texto));
    const crc = crc32(datos);
    // Cabecera local: firma PK\3\4, versión 2.0, nombres en UTF-8 (bit 11), sin compresión.
    const cab = new Uint8Array([0x50, 0x4B, 3, 4, ...u16(20), ...u16(0x0800), ...u16(0),
      ...u16(dosHora), ...u16(dosFecha), ...u32(crc), ...u32(datos.length), ...u32(datos.length),
      ...u16(nombre.length), ...u16(0)]);
    partes.push(cab, nombre, datos);
    centrales.push({ nombre, largo: datos.length, crc, offset });
    offset += cab.length + nombre.length + datos.length;
  }
  const dirInicio = offset;
  for (const c of centrales) {
    const e = new Uint8Array([0x50, 0x4B, 1, 2, ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0),
      ...u16(dosHora), ...u16(dosFecha), ...u32(c.crc), ...u32(c.largo), ...u32(c.largo),
      ...u16(c.nombre.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(c.offset)]);
    partes.push(e, c.nombre);
    offset += e.length + c.nombre.length;
  }
  partes.push(new Uint8Array([0x50, 0x4B, 5, 6, ...u16(0), ...u16(0),
    ...u16(centrales.length), ...u16(centrales.length), ...u32(offset - dirInicio), ...u32(dirInicio), ...u16(0)]));
  const out = new Uint8Array(partes.reduce((t, p) => t + p.length, 0));
  let o = 0;
  for (const p of partes) { out.set(p, o); o += p.length; }
  return out;
}
