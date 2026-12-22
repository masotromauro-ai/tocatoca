/* ═══════════════════════════════════════════════════════════
   cuenta/mensajes.js — el chat de un alumno con su equipo (su profesor y los administradores): la FORMA de cada documento y las cuentas. Sin SDK, sin red.
   Sello: mensajes-1 (22-dic-2026, Mauro: «un espacio de comunicación dentro de la APK que permite al usuario mandar mensaje… al administrador o profesor y tener un chat»; reglas v20).
   Colecciones: chats/{uid del alumno} (el resumen: quién escribió último y hasta cuándo leyó cada lado) y chats/{uid}/mensajes/{id} ({de, deNombre, texto, en}).
   Lo que se escribe lo exigen las reglas v20 (firestore.rules); acá sólo se arma. Hoy sólo TEXTO; imágenes y sonidos vienen después, con sus propias reglas.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "mensajes-1";
export const MAX_TEXTO = 1000;      // caracteres por mensaje (las reglas lo exigen)
export const MAX_NOMBRE = 60;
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
export function cuerpoMensaje(yo, texto, ahora) {
  return { de: yo.id, deNombre: nombreDe(yo.nombre) || "—", texto: limpiarTexto(texto), en: ahora };
}
/** El resumen de la conversación después de este mensaje. `alumno` = {id, nombre, docente}; `previo` = el resumen de antes (o null).
 *  Quien escribe deja leído hasta ahora SU lado: el alumno el suyo, el equipo el del equipo. */
export function cuerpoChat(alumno, yo, texto, ahora, previo) {
  const p = previo || {}, delAlumno = yo.id === alumno.id;
  return {
    alumno: alumno.id, nombre: nombreDe(alumno.nombre) || "—", docente: String(alumno.docente || ""),
    ultimo: resumenDe(texto), ultimoDe: yo.id, ultimoEn: ahora,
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
