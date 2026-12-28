// partitura-1 (28-dic-2026) — del archivo que elige la persona al texto MusicXML. Pura salvo DecompressionStream (la trae el navegador, y Node). La prueba es pruebas/partitura.mjs.
// Se lee en el aparato: el archivo no se manda a ningún lado.
const MAX = 8e6, MAX_ABIERTO = 40e6;
export class NoSeAbre extends Error {}

async function inflar(trozo) {
  const s = new DecompressionStream("deflate-raw"), w = s.writable.getWriter();
  w.write(trozo).catch(() => {}); w.close().catch(() => {});
  const r = s.readable.getReader(), partes = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAX_ABIERTO) { r.cancel().catch(() => {}); throw new NoSeAbre("Esta partitura es demasiado grande."); } partes.push(value); }
  const out = new Uint8Array(n); let i = 0; for (const p of partes) { out.set(p, i); i += p.length; } return out;
}
/** Un .zip → Map nombre → función que devuelve su contenido (por el índice del final, que es el que vale). */
function zip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), u16 = (i) => v.getUint16(i, true), u32 = (i) => v.getUint32(i, true), m = new Map();
  let e = b.length - 22; while (e >= 0 && u32(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error("zip");
  let p = u32(e + 16);
  for (let k = u16(e + 10); k > 0; k--) {
    if (u32(p) !== 0x02014b50) throw new Error("zip");
    const metodo = u16(p + 10), largo = u32(p + 20), ln = u16(p + 28), lugar = u32(p + 42), nombre = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln));
    m.set(nombre, async () => { const d = lugar + 30 + u16(lugar + 26) + u16(lugar + 28), t = b.subarray(d, d + largo); if (metodo === 0) return t; if (metodo === 8) return inflar(t); throw new Error("zip"); });
    p += 46 + ln + u16(p + 30) + u16(p + 32);
  }
  return m;
}
const texto = (b) => new TextDecoder(b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "utf-8").decode(b);
const EXPORTAR = "Abrilo en MuseScore, elegí «Archivo → Exportar» y el formato «MusicXML». Ese es el que se abre acá.";

/** bytes (Uint8Array) + nombre → el texto MusicXML. Si no es una partitura que se pueda abrir, tira NoSeAbre con lo que hay que hacer. */
export async function textoDePartitura(b, nombre = "") {
  if (b.length > MAX) throw new NoSeAbre("Esta partitura es demasiado grande.");
  const ini = String.fromCharCode(...b.subarray(0, 4));
  if (ini === "%PDF") throw new NoSeAbre("Un PDF es una imagen de la partitura: no trae las notas. Hace falta el original, de MuseScore u otro programa, exportado como «MusicXML».");
  if (ini === "MThd") throw new NoSeAbre("Un MIDI no trae la partitura escrita. Hace falta exportarla como «MusicXML».");
  if (/\.msc[zx]$/i.test(nombre)) throw new NoSeAbre("Es el original de MuseScore. " + EXPORTAR);
  let t;
  if (ini.startsWith("PK")) {
    try {
      const z = zip(b), cont = z.get("META-INF/container.xml"), ruta = cont && (/<rootfile\b[^>]*full-path\s*=\s*["']([^"']+)["']/.exec(texto(await cont())) || [])[1];
      if ([...z.keys()].some((k) => /\.mscx$/i.test(k))) throw new NoSeAbre("Es el original de MuseScore. " + EXPORTAR);
      const f = z.get(ruta) || z.get([...z.keys()].find((k) => /\.(musicxml|xml)$/i.test(k) && !k.startsWith("META-INF")));
      if (!f) throw new NoSeAbre("No encontré una partitura adentro. Hace falta exportarla como «MusicXML».");
      t = texto(await f());
    } catch (e) { if (e instanceof NoSeAbre) throw e; throw new NoSeAbre("La partitura está dañada o llegó incompleta. Probá exportarla de nuevo."); }
  } else t = texto(b);
  if (/<museScore\b/.test(t.slice(0, 2000))) throw new NoSeAbre("Es el original de MuseScore. " + EXPORTAR);
  if (/<score-timewise\b/.test(t)) throw new NoSeAbre("Esta partitura está guardada de una forma que todavía no se puede abrir. Probá exportarla desde MuseScore como «MusicXML».");
  if (!/<score-partwise\b/.test(t)) throw new NoSeAbre("No es una partitura que se pueda abrir. Hace falta exportarla como «MusicXML».");
  return t;
}
