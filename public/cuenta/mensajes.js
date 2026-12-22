/* ═══════════════════════════════════════════════════════════
   cuenta/mensajes.js — el chat de un alumno con su equipo (su profesor y los administradores): la FORMA de cada documento y las cuentas. Sin SDK, sin red.
   Sello: mensajes-2 (chat-2, 22-dic-2026: fotos y notas de voz; mensajes-1 era sólo texto; reglas v21). Antes: mensajes-1 (22-dic-2026, Mauro: «un espacio de comunicación dentro de la APK que permite al usuario mandar mensaje… al administrador o profesor y tener un chat»; reglas v20).
   Colecciones: chats/{uid del alumno} (el resumen: quién escribió último y hasta cuándo leyó cada lado) y chats/{uid}/mensajes/{id} ({de, deNombre, texto, en}).
   Lo que se escribe lo exigen las reglas v20 (firestore.rules); acá sólo se arma. Un mensaje puede traer un ADJUNTO (foto o nota de voz): el mensaje lleva `adj` {tipo, id, mime, dur} y el contenido vive en chats/{uid}/adjuntos/{id} ({de, tipo, mime, datos en base64, en}), que se baja sólo al tocarlo.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "mensajes-2";
export const MAX_TEXTO = 1000;      // caracteres por mensaje (las reglas lo exigen)
export const MAX_NOMBRE = 60;
export const MAX_ADJUNTO = 300000;  // caracteres de base64 por adjunto (las reglas lo exigen; ~225 KB)
export const MAX_NOTA_SEG = 45;      // lo que dura como mucho una nota de voz
export const TIPOS_ADJUNTO = ["imagen", "audio"];
export const MAX_MENSAJES = 50;     // los últimos que se escuchan al abrir una conversación (cupo: ver mensajes-datos.js)

/** El texto como se manda: sin espacios de más en las puntas, saltos de línea parejos y a lo sumo MAX_TEXTO. Vacío = no se manda. */
export function limpiarTexto(t) {
  const s = String(t == null ? "" : t).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s.length > MAX_TEXTO ? s.slice(0, MAX_TEXTO) : s;
}
const nombreDe = (n) => String(n || "").trim().slice(0, MAX_NOMBRE);
/** Una línea corta para la lista de conversaciones. */
export function resumenDe(texto) { const s = String(texto || "").replace(/\s+/g, " ").trim(); return s.length > 120 ? s.slice(0, 119) + "…" : s; }

/** El documento de un mensaje nuevo. `yo` = quien escribe ({id, nombre}). */
export function cuerpoMensaje(yo, texto, ahora, adj) {
  const m = { de: yo.id, deNombre: nombreDe(yo.nombre) || "—", texto: limpiarTexto(texto), en: ahora };
  if (adj) m.adj = adj;
  return m;
}
/** ¿Sirve este adjunto ({tipo, mime, datos, dur})? Devuelve un texto con el problema o "" si está bien. */
export function problemaDeAdjunto(a) {
  if (!a || !TIPOS_ADJUNTO.includes(a.tipo)) return "No es una foto ni una nota de voz.";
  if (typeof a.mime !== "string" || !a.mime || a.mime.length > 40) return "No se reconoce el tipo de archivo.";
  if (a.tipo === "imagen" && !/^image\//.test(a.mime)) return "Esa no es una imagen.";
  if (a.tipo === "audio" && !/^audio\//.test(a.mime)) return "Ese no es un audio.";
  if (typeof a.datos !== "string" || !a.datos) return "El archivo está vacío.";
  if (a.datos.length > MAX_ADJUNTO) return a.tipo === "audio" ? "La nota es muy larga: grabá una más corta." : "La foto es muy pesada.";
  return "";
}
/** El documento del adjunto (chats/{uid}/adjuntos/{id}). */
export function cuerpoAdjunto(yo, a, ahora) { return { de: yo.id, tipo: a.tipo, mime: a.mime, datos: a.datos, en: ahora }; }
/** Lo que lleva el mensaje para apuntar a su adjunto. */
export function refAdjunto(id, a) {
  const r = { tipo: a.tipo, id, mime: a.mime };
  if (a.tipo === "audio" && Number.isFinite(a.dur)) r.dur = Math.max(0, Math.min(120, Math.round(a.dur * 10) / 10));
  return r;
}
/** Cómo se llama un adjunto en la lista de conversaciones. */
export const rotuloDeAdjunto = (tipo) => (tipo === "audio" ? "🎤 Nota de voz" : "📷 Foto");
/** Para <img src> o <audio src>. */
export const urlDe = (mime, datos) => `data:${mime};base64,${datos}`;
/** El resumen de la conversación después de este mensaje. `alumno` = {id, nombre, docente}; `previo` = el resumen de antes (o null).
 *  Quien escribe deja leído hasta ahora SU lado: el alumno el suyo, el equipo el del equipo. */
export function cuerpoChat(alumno, yo, texto, ahora, previo, adj) {
  const p = previo || {}, delAlumno = yo.id === alumno.id;
  const resumen = adj ? (resumenDe(texto) ? `${rotuloDeAdjunto(adj.tipo)} · ${resumenDe(texto)}`.slice(0, 120) : rotuloDeAdjunto(adj.tipo)) : resumenDe(texto);
  return {
    alumno: alumno.id, nombre: nombreDe(alumno.nombre) || "—", docente: String(alumno.docente || ""),
    ultimo: resumen, ultimoDe: yo.id, ultimoEn: ahora,
    leidoAlumno: delAlumno ? ahora : (p.leidoAlumno || 0),
    leidoEquipo: delAlumno ? (p.leidoEquipo || 0) : ahora,
  };
}
/** El resumen al marcar leído: sólo cambia el lado de quien lee. null si no hay nada que cambiar. */
export function cuerpoLeido(chat, esAlumno, ahora) {
  if (!chat) return null;
  const campo = esAlumno ? "leidoAlumno" : "leidoEquipo";
  if ((chat[campo] || 0) >= (chat.ultimoEn || 0)) return null;
  return { ...cuerpoChatCompleto(chat), [campo]: ahora };
}
function cuerpoChatCompleto(c) {
  return { alumno: c.alumno, nombre: c.nombre, docente: c.docente || "", ultimo: c.ultimo, ultimoDe: c.ultimoDe, ultimoEn: c.ultimoEn || 0, leidoAlumno: c.leidoAlumno || 0, leidoEquipo: c.leidoEquipo || 0 };
}

/** ¿Hay algo sin leer para quien mira? Lo último lo escribió otra persona y llegó después de lo que ya leyó su lado. */
export function sinLeer(chat, yoId, esAlumno) {
  if (!chat || !chat.ultimoEn || chat.ultimoDe === yoId) return false;
  return chat.ultimoEn > ((esAlumno ? chat.leidoAlumno : chat.leidoEquipo) || 0);
}
/** Las conversaciones, la más reciente primero. */
export function ordenarChats(lista) { return [...lista].sort((a, b) => (b.ultimoEn || 0) - (a.ultimoEn || 0)); }
/** Los mensajes, el más viejo arriba. */
export function ordenarMensajes(lista) { return [...lista].sort((a, b) => (a.en || 0) - (b.en || 0)); }
/** La hora de un mensaje para mostrar («hoy 14:05», «ayer 09:10», «12/12 14:05»). */
export function horaDe(en, ahora = Date.now()) {
  const d = new Date(en), h = new Date(ahora), p = (n) => String(n).padStart(2, "0"), hm = `${p(d.getHours())}:${p(d.getMinutes())}`;
  const dia = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), dif = Math.round((dia(h) - dia(d)) / 86400000);
  return dif === 0 ? `hoy ${hm}` : dif === 1 ? `ayer ${hm}` : `${p(d.getDate())}/${p(d.getMonth() + 1)} ${hm}`;
}
/** A qué alumnos puede escribirles `yo` (quien ve la lista de `usuarios`): el administrador, a todos los activos; el profesor, a los suyos. */
export function alumnosDe(yo, personas) {
  return (personas || []).filter((p) => p.rol === "alumno" && p.activo === true && (yo.rol === "admin" || (yo.rol === "docente" && p.docente === yo.id)))
    .map((p) => ({ id: p.id, nombre: p.nombre || "", docente: p.docente || "" }));
}
/** Los profesores a los que el administrador le puede escribir (interfaz-1): la conversación vive en chats/{uid del profesor}, con las mismas reglas que la de un alumno. */
export function profesoresDe(yo, personas) {
  if (yo.rol !== "admin") return [];
  return (personas || []).filter((p) => p.rol === "docente" && p.activo === true).map((p) => ({ id: p.id, nombre: p.nombre || "", docente: p.docente || "", equipo: true }));
}
