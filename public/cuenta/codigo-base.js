/* codigo-base-1 (27-dic-2026, Mauro: «que el que entra baje ese código desde la base de datos»): trae una parte del código desde la base (`codigo/{id}`, reglas v24)
   en lugar de tenerla publicada en el sitio. PRUEBA: hoy sólo la usa prueba.html; la aplicación no pasa por acá.

     · La base se lo da sólo a quien está en la lista. Lo que se protege, lo protegen las reglas: este archivo es público y no guarda ningún secreto.
     · Se pregunta la versión (un documento chico) y el código se baja sólo si cambió; queda guardado en el aparato, para la próxima y para usar sin conexión.
     · Si la base dice que no, se borra lo guardado. Sin conexión corre la última copia, y sólo para la misma persona.

   Lógica pura sobre lo que recibe (`leer`, `guarda`, `huella`): banco pruebas/codigo-base.mjs. */
export const VERSION = "codigo-base-1";
export const claveDe = (id) => "bandomaps_codigo_" + id;

/** La huella del texto, para no correr algo que llegó cortado. */
export async function huella(texto) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const negado = (e) => /permission-denied|unauthenticated/.test(String((e && e.code) || ""));
const falla = (code) => Object.assign(new Error(code), { code });

/** Trae el código `id` para `uid`. leer(ruta) → los datos de la base (del servidor, no de la copia). Devuelve { js, v, de: "base" | "aparato", red: boolean }.
 *  Falla con code: "no-autorizado" (la base dijo que no), "sin-red" (y no hay copia) o "incompleto" (llegó mal). */
export async function traer({ id, uid, leer, guarda, ver = huella }) {
  let copia = null;
  try { copia = JSON.parse(guarda.getItem(claveDe(id)) || "null"); } catch (e) {}
  if (copia && copia.uid !== uid) { olvidar(id, guarda); copia = null; }
  const buena = async () => !!copia && typeof copia.js === "string" && (await ver(copia.js)) === copia.sha;
  try {
    const m = await leer("codigo/" + id);
    if (!m) throw falla("no-autorizado");
    if (copia && copia.v === m.v && copia.sha === m.sha && await buena()) return { js: copia.js, v: m.v, de: "aparato", red: true };
    const p = await leer(`codigo/${id}/partes/${m.v}`);
    if (!p || typeof p.js !== "string" || (await ver(p.js)) !== m.sha) throw falla("incompleto");
    try { guarda.setItem(claveDe(id), JSON.stringify({ uid, v: m.v, sha: m.sha, js: p.js })); } catch (e) {}   // sin lugar: anda igual, se baja cada vez
    return { js: p.js, v: m.v, de: "base", red: true };
  } catch (e) {
    if (negado(e) || e.code === "no-autorizado") { olvidar(id, guarda); throw falla("no-autorizado"); }
    if (await buena()) return { js: copia.js, v: copia.v, de: "aparato", red: false };
    throw e.code === "incompleto" ? e : falla("sin-red");
  }
}
/** Saca del aparato lo guardado (al salir de la cuenta o al perder el acceso). */
export function olvidar(id, guarda) { try { guarda.removeItem(claveDe(id)); } catch (e) {} }

/** Convierte el texto en un módulo y lo abre. */
export async function abrir(js) {
  const u = URL.createObjectURL(new Blob([js], { type: "text/javascript" }));
  try { return await import(/* @vite-ignore */ u); } finally { URL.revokeObjectURL(u); }
}
