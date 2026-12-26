/* ═══════════════════════════════════════════════════════════
   cuenta/registro.js — la lógica del registro, sin pantalla ni Firebase.
   Sello: registro-7 (26-dic-2026: la invitación de un profesor deja al alumno con él; `acepto`, el aviso de privacidad; sin link de rol se pide ser alumno; reglas v23) · registro-6 (10-dic-2026, niveles-1: el alumno elige su NIVEL al registrarse; reglas v17) · registro-1 (7-nov-2026)

   registro.html es cableado: lo que se decide (si los datos sirven, qué paso
   sigue, qué dice un error, qué ficha se crea) vive acá y lo prueba
   pruebas/registro.mjs con node a secas.
   ═══════════════════════════════════════════════════════════ */
import { nivelValido } from "./niveles.js";
export const VERSION = "registro-7";

/** El mail de Firebase suele caer en SPAM (pasó con el de Mauro, 7-nov-2026):
    se dice a la vista cada vez que se manda uno. */
export const REMITENTE = "noreply@tocatoca-621a5.firebaseapp.com";
export const AVISO_SPAM = "Muchas veces llega a la carpeta de Spam o Correo no deseado: buscalo ahí, "
  + "de " + REMITENTE + ". Si está en Spam, marcalo como «No es spam» y tocá el enlace desde ahí.";

export const limpiarMail = (m) => String(m || "").trim().toLowerCase();

/** Los links de registro abierto: /registro.html?rol=alumno y ?rol=docente.
    Devuelve "alumno", "docente" o "" (sin link de rol: se necesita invitación). */
export function rolPedido(busqueda) {
  const r = new URLSearchParams(String(busqueda || "")).get("rol");
  return r === "alumno" || r === "docente" ? r : "";
}
export const NOMBRE_PEDIDO = { alumno: "alumno", docente: "profesor" };

/** Lo que falta o está mal antes de crear la cuenta; "" si está todo bien. */
export function validar({ mail, clave, clave2, nombre }, nueva = true) {
  const m = limpiarMail(mail);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m)) return "Revisá el mail: no parece una dirección válida.";
  if (!clave) return "Falta la contraseña.";
  if (!nueva) return "";
  if (!String(nombre || "").trim()) return "Escribí tu nombre: es como te van a ver los demás.";
  if (String(clave).length < 8) return "La contraseña tiene que tener al menos 8 caracteres.";
  if (clave !== clave2) return "Las dos contraseñas no coinciden.";
  return "";
}

/** En qué paso está la persona. */
export function paso({ usuario, verificado, tieneFicha, invitacion, pedido }) {
  if (!usuario) return "entrar";
  if (tieneFicha) return "listo";
  if (!verificado) return "verificar";
  if (invitacion) return "crear-ficha";            // la invitación ya es la aprobación
  if (pedido) return "crear-pendiente";            // vino por el link de alumnos o de profesores
  return "sin-invitacion";
}

/** La ficha que crea la propia persona: exactamente lo que dejan las reglas. */
export function fichaNueva(mail, nombre, invitacion, nivel) {
  const f = { nombre: String(nombre || "").trim().slice(0, 60) || limpiarMail(mail).split("@")[0],
    mail: limpiarMail(mail), rol: invitacion.rol, activo: true, creado: Date.now() };
  if (invitacion.rol === "alumno" && invitacion.docente) f.docente = String(invitacion.docente);   // registro-7: con el profesor que lo invitó
  if (invitacion.usuario) f.usuario = String(invitacion.usuario);
  if (invitacion.rol === "alumno" && nivelValido(nivel)) f.nivel = nivel;   // registro-6: sólo un alumno trae nivel
  return f;
}

/** La solicitud que crea quien entra por un link sin invitación: inactiva, rol alumno,
    y lo que pidió. Un admin la aprueba (activo=true y el rol que corresponda). */
export function fichaPendiente(mail, nombre, pedido, nivel) {
  // registro-5: el nombre de respaldo (lo de antes de la @) también hasta 60, como pide la regla v3.
  const f = { nombre: String(nombre || "").trim().slice(0, 60) || limpiarMail(mail).split("@")[0].slice(0, 60),
    mail: limpiarMail(mail), rol: "alumno", activo: false, pidio: pedido === "docente" ? "docente" : "alumno", creado: Date.now() };
  if (f.pidio === "alumno" && nivelValido(nivel)) f.nivel = nivel;   // registro-6
  return f;
}

/** registro-7: la ficha con lo que piden las reglas v23 (cuándo aceptó el aviso) y la misma sin eso, por si la base todavía tiene las reglas anteriores. */
export function intentos(ficha, acepto) {
  const { docente, ...vieja } = ficha;
  return [{ ...ficha, ...(acepto > 0 ? { acepto } : {}) }, vieja];
}

const CAUSAS = {
  "auth/email-already-in-use": "Ese mail ya tiene cuenta: tocá «Ya tengo cuenta» y entrá con tu contraseña.",
  "auth/invalid-email": "Revisá el mail: no parece una dirección válida.",
  "auth/weak-password": "La contraseña es muy débil: usá al menos 8 caracteres.",
  "auth/invalid-credential": "Mail o contraseña incorrectos.",
  "auth/wrong-password": "Mail o contraseña incorrectos.",
  "auth/user-not-found": "No hay una cuenta con ese mail: creala primero.",
  "auth/too-many-requests": "Demasiados intentos. Esperá unos minutos y volvé a probar.",
  "auth/network-request-failed": "No hay conexión. Revisá internet y volvé a probar.",
  "permission-denied": "La base no dejó crear tu ficha: puede que tu mail no esté verificado o que no tengas invitación.",
};
export const causa = (e) => CAUSAS[(e && e.code) || ""] || ("Algo falló: " + ((e && (e.code || e.message)) || "sin detalle") + ".");
