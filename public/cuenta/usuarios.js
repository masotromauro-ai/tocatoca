/* ═══════════════════════════════════════════════════════════
   cuenta/usuarios.js — la lógica de la pantalla de Usuarios, sin pantalla ni
   Firebase. Sello: usuarios-1 (7-nov-2026)

   usuarios.html es cableado: quién puede tocar a quién, qué invitación sirve,
   qué queda pendiente y el mensaje para mandarle a alguien viven acá, y los
   prueba pruebas/usuarios.mjs con node a secas. La GARANTÍA son las reglas
   (firestore.rules); esto es para que la pantalla no ofrezca lo que la base
   va a rechazar, y para que nadie se quede afuera por un toque.
   ═══════════════════════════════════════════════════════════ */
import { limpiarMail } from "./registro.js";
export const VERSION = "usuarios-5";   // usuarios-5 (26-dic-2026): el alumno queda con el profesor que lo invita o que elige el administrador ·   // usuarios-4 (10-dic-2026, niveles-1): el link de alumnos pide elegir el nivel

export const ROLES = ["admin", "docente", "alumno"];
export const NOMBRE_ROL = { admin: "Administrador", docente: "Docente", alumno: "Alumno" };
export const LINK_REGISTRO = "https://tocatoca-il7f.vercel.app/registro.html";
export const LINK_ALUMNOS = LINK_REGISTRO + "?rol=alumno";
export const LINK_DOCENTES = LINK_REGISTRO + "?rol=docente";
export const ROLES_APROBACION = ["alumno", "docente"];

/** ¿Puede entrar a esta pantalla? Admin y docente sí; alumno o suspendido, no. */
export const puedeVer = (yo) => !!yo && yo.activo === true && (yo.rol === "admin" || yo.rol === "docente");

/** ¿Puede cambiarle rol, estado o «probador» a otro? Sólo un admin, y nunca a sí mismo
    (así nadie se saca el acceso de un toque; a otro admin, sí). */
export const puedeEditar = (yo, otro) => !!yo && yo.rol === "admin" && yo.activo === true && !!otro && otro.id !== yo.id;

/** Una solicitud que espera aprobación (vino por el link de alumnos o de profesores). */
export const esPendiente = (u) => !!u && u.activo !== true && !!u.pidio && !u.rechazado;

/** ¿Puede aprobar o rechazar solicitudes? Sólo un admin activo (lo exigen las reglas). */
export const puedeAprobar = (yo) => !!yo && yo.rol === "admin" && yo.activo === true;

/** Los cambios de la ficha al aprobar (con el rol elegido) o rechazar. */
export function aprobacion(rol, docente = "") {
  const r = ROLES_APROBACION.includes(rol) ? rol : "alumno";
  return { activo: true, rol: r, pidio: "", ...(r === "alumno" && docente ? { docente } : {}) };
}
export const rechazo = () => ({ rechazado: true });

/** Los roles que yo puedo dar en una invitación. */
export const rolesQueInvita = (yo) => (!yo ? [] : yo.rol === "admin" ? ROLES : yo.rol === "docente" ? ["alumno"] : []);

/** Un cambio que dejaría la base sin ningún administrador activo, no se hace. */
export function dejaSinAdmin(lista, id, cambio) {
  const despues = lista.map((u) => (u.id === id ? { ...u, ...cambio } : u));
  return !despues.some((u) => u.rol === "admin" && u.activo === true);
}

/** Lo que está mal en una invitación nueva; "" si sirve. */
export function validarInvitacion({ mail, rol, usuario }, yo, usuarios = [], invitaciones = []) {
  const m = limpiarMail(mail);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return "Revisá el mail: no parece una dirección válida.";
  if (!rolesQueInvita(yo).includes(rol)) return yo && yo.rol === "docente" ? "Un docente invita sólo alumnos." : "No podés invitar con ese rol.";
  const ya = usuarios.find((u) => limpiarMail(u.mail) === m);
  if (ya) return esPendiente(ya) ? (yo && yo.rol === "docente" ? "Esa persona ya pidió ser alumno: pedile al administrador que te la asigne." : "Esa persona ya pidió acceso: aprobala en «Esperando aprobación».") : "Esa persona ya tiene cuenta: cambiale el rol en la lista de abajo.";
  if (invitaciones.some((i) => i.id === m)) return "Ya hay una invitación para ese mail.";
  if (usuario && !/^[A-Za-z0-9._-]{2,30}$/.test(String(usuario).trim())) return "El usuario viejo va sin espacios (letras, números, punto, guion).";
  return "";
}

/** El documento de la invitación, con lo que leen las reglas y el registro. */
export function invitacionNueva({ rol, usuario, docente }, yo) {
  const i = { rol, por: (yo && (yo.nombre || yo.mail)) || "", creado: Date.now() };
  const profe = rol !== "alumno" ? "" : yo && yo.rol === "docente" ? yo.id : docente;   // el profesor invita para sí; el administrador elige
  if (profe) i.docente = profe;
  if (usuario && String(usuario).trim()) i.usuario = String(usuario).trim();
  return i;
}

/** A quiénes se les puede asignar un alumno: los profesores y los administradores activos. */
export const profesores = (usuarios) => usuarios.filter((u) => u.activo === true && (u.rol === "docente" || u.rol === "admin"));

/** Las invitaciones que todavía nadie usó (no hay ficha con ese mail). */
export const pendientes = (invitaciones, usuarios) => {
  const con = new Set(usuarios.map((u) => limpiarMail(u.mail)));
  return invitaciones.filter((i) => !con.has(limpiarMail(i.id))).sort((a, b) => (b.creado || 0) - (a.creado || 0));
};

/** La lista de personas: activos primero, por rol y por nombre. */
export const ordenar = (usuarios) => [...usuarios].sort((a, b) =>
  (b.activo === true) - (a.activo === true)
  || ROLES.indexOf(a.rol) - ROLES.indexOf(b.rol)
  || String(a.nombre || a.mail || "").localeCompare(String(b.nombre || b.mail || ""), "es"));

/** El mensaje para mandarle a quien se invitó (por WhatsApp o mail, lo manda una persona). */
export function mensajeInvitacion(mail, rol) {
  const r = (NOMBRE_ROL[rol] || rol).toLowerCase();
  return `Hola! Te invitamos a BandoMaps como ${r}. Registrate en ${LINK_REGISTRO} con este mail: ${limpiarMail(mail)}. `
    + `Elegí una contraseña y confirmá el mail con el enlace que te llega (si no lo ves, buscalo en Spam).`;
}

/** El mensaje con el link abierto (sin invitación por mail): la persona se registra sola
    y queda esperando que un admin la apruebe. */
export function mensajeLink(rol) {
  const quien = rol === "docente" ? "profesor" : "alumno";
  const link = rol === "docente" ? LINK_DOCENTES : LINK_ALUMNOS;
  return `Hola! Te invitamos a BandoMaps como ${quien}. Registrate desde este link:\n${link}\n\n`
    + `Poné tu nombre, tu mail y una contraseña${rol === "docente" ? "" : ", elegí cómo tocás hoy (Principiante, Intermedio o Avanzado)"}, y confirmá el mail con el enlace que te llega (si no lo ves, buscalo en Spam). `
    + `Después tengo que aprobar tu cuenta, y ahí ya vas a poder entrar.`;
}

/** «Invitar varios» (usuarios-2, 8-nov-2026): una persona por renglón,
    «mail» o «mail, usuario viejo» (también separado por ; o tabulador, como
    sale de una planilla). Devuelve las que sirven y, aparte, cada renglón que
    no sirve con su motivo: nada se invita a medias sin decirlo. */
export function leerLista(texto, rol, yo, usuarios = [], invitaciones = []) {
  const ok = [], mal = [], vistos = new Set();
  for (const crudo of String(texto || "").split(/\r?\n/)) {
    const linea = crudo.trim();
    if (!linea) continue;
    const [mail, usuario = ""] = linea.split(/[,;\t]/).map((x) => x.trim());
    const m = limpiarMail(mail);
    if (vistos.has(m)) { mal.push({ linea, motivo: "Repetido en la lista." }); continue; }
    const falta = validarInvitacion({ mail: m, rol, usuario }, yo, usuarios, invitaciones);
    if (falta) { mal.push({ linea, motivo: falta }); continue; }
    vistos.add(m); ok.push({ mail: m, rol, usuario });
  }
  return { ok, mal };
}
