/* ═══════════════════════════════════════════════════════════
   cuenta/puerta.js — la puerta de la app: quién entra y qué ve.
   Sello: puerta-1 (8-nov-2026)

   Sin pantalla ni Firebase: src/Puerta.jsx es cableado. Lo que se decide
   (en qué paso está la persona, qué pestañas le tocan, con qué nombre la
   reconoce el Organizador viejo) vive acá y lo prueba pruebas/puerta.mjs.

   Mauro, 8-nov-2026: la app no puede abrirse sin cuenta. Se entra con el mail
   y la contraseña de /registro.html; el ROL de la ficha decide qué se ve
   (BASE.md, «La migración», paso 5).
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "puerta-4";   // puerta-4 (28-dic-2026): el saludo usa el nombre de la ficha. puerta-3 (26-dic-2026): el visitante (prueba sin cuenta) y quien espera la aprobación recorren el sitio mientras tanto

/** Una solicitud que espera al admin: ficha inactiva con «pidio» y sin rechazar.
    (Al aprobarla, el admin deja activo=true y pidio vacío.) */
export const esperando = (ficha) => !!ficha && ficha.activo !== true && !!ficha.pidio && !ficha.rechazado;

/** En qué paso está la persona.
    · cargando      todavía no se sabe
    · sin-firebase  el SDK no bajó (sin conexión): no se puede comprobar nada
    · entrar        sin sesión
    · visita        sin sesión, probando el sitio (cuenta provisoria: vive en el aparato, no toca la base)
    · verificar     con sesión pero el mail sin confirmar
    · sin-ficha     mail confirmado y sin ficha: falta pasar por el registro
    · pendiente     pidió acceso con el link de alumnos o de profesores y espera al admin
    · suspendido    ficha con activo != true (o solicitud rechazada)
    · app           adentro */
export function fase({ listo, firebase, usuario, verificado, ficha, visita }) {
  if (!listo) return "cargando";
  if (visita && !usuario) return "visita";   // también sin conexión: no usa la base
  if (!firebase) return "sin-firebase";
  if (!usuario) return "entrar";
  if (ficha && ficha.activo === true) return "app";
  if (ficha) return esperando(ficha) ? "pendiente" : "suspendido";
  if (!verificado) return "verificar";
  return "sin-ficha";
}

/** Con qué se entra a recorrer el sitio sin ser todavía alumno: «visita», «pendiente» o "". */
export const recorre = (f) => (f === "visita" || f === "pendiente" ? f : "");

/** Lo que ve cada rol. Rol desconocido = alumno: ve lo menos. */
export function permisos(ficha) {
  const rol = ficha && ["admin", "docente", "alumno"].includes(ficha.rol) ? ficha.rol : "alumno";
  return {
    rol,
    alumno: rol === "alumno",          // Mis tareas, y no el Organizador
    organizador: rol !== "alumno",     // docente y admin arman clases
    usuarios: rol !== "alumno",        // la pantalla de Usuarios (el docente invita alumnos)
  };
}

/** El nombre con que la app vieja guardaba en el aparato lo del alumno:
    el usuario de la planilla si lo trae la ficha; si no, su nombre. */
export const usuarioDe = (ficha) => String((ficha && (ficha.usuario || ficha.nombre || (ficha.mail || "").split("@")[0])) || "").trim();

/** Cómo se la saluda (28-dic-2026): su nombre. El usuario de la planilla vieja podía ser el de otra persona: la cuenta de un hijo saludaba con el nombre del padre. */
export const nombreDe = (ficha) => usuarioDe(ficha && { nombre: ficha.nombre, mail: ficha.mail });

const CAUSAS = {
  "auth/invalid-credential": "Mail o contraseña incorrectos.",
  "auth/wrong-password": "Mail o contraseña incorrectos.",
  "auth/user-not-found": "No hay una cuenta con ese mail: probá el sitio sin cuenta o pedí ser alumno.",
  "auth/invalid-email": "Revisá el mail: no parece una dirección válida.",
  "auth/missing-email": "Escribí tu mail.",
  "auth/too-many-requests": "Demasiados intentos. Esperá unos minutos y volvé a probar.",
  "auth/network-request-failed": "No hay conexión. Revisá internet y volvé a probar.",
  "permission-denied": "La base no dejó leer tu ficha. Avisale a tu profesor.",
};
export const causa = (e) => CAUSAS[(e && e.code) || ""] || ("Algo falló: " + ((e && (e.code || e.message)) || "sin detalle") + ".");
