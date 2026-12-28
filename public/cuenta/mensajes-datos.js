/* ═══════════════════════════════════════════════════════════
   cuenta/mensajes-datos.js — el acceso a la base del chat (lo que se escribe y se escucha). Sello: mensajes-datos-2 (chat-2, 22-dic-2026: adjuntos, reglas v21; antes mensajes-datos-1, reglas v20).
   No importa el SDK: recibe `fb` (cuenta/firebase.js: { F, db }) y `yo` ({id, rol, nombre}). Así lo prueba pruebas/mensajes.mjs con una base de mentira.

   CUPO (Spark, 50.000 lecturas y 20.000 escrituras por día): un mensaje son 2 escrituras (el mensaje y el resumen) y ~3 lecturas de reglas; al abrir una conversación se
   leen los últimos MAX_MENSAJES (50) y después sólo lo nuevo, una lectura por mensaje para cada lado que lo está mirando. Para 10 personas con 40 mensajes por día cada una:
   ~800 escrituras y ~3.000 lecturas por día. La lista del profesor es una sola consulta (hasta 100 conversaciones) y la de personas (para empezar una nueva) se lee una vez al abrir.
   ADJUNTOS (v21): una foto o nota de voz son 3 escrituras (el adjunto, el mensaje y el resumen, en un lote) y se BAJAN sólo al tocarlos (1 lectura cada vez; quedan en memoria
   mientras la pantalla está abierta). Pesan hasta ~225 KB (la foto, achicada en el aparato a ~100 KB): con 10 personas y unos 10 adjuntos por día son ~8 MB diarios del
   gigabyte gratuito de la base (unos 4 meses); el administrador puede borrar los viejos (las reglas se lo permiten).
   ═══════════════════════════════════════════════════════════ */
import { conCuentas } from "./integrantes.js";
import { problemaDeSoporte, cuerpoSoporte, cuerpoFotoSoporte } from "./soporte.js";
import { unir } from "./preguntas.js";
import { cuerpoMensaje, cuerpoChat, cuerpoLeido, limpiarTexto, ordenarChats, ordenarMensajes, problemaDeAdjunto, cuerpoAdjunto, refAdjunto, MAX_MENSAJES } from "./mensajes.js";
export const VERSION = "mensajes-datos-5";   // 3: soporte (chat de programación, reglas v22)

export function crearApi(fb, yo, ahora = () => Date.now()) {
  const { F, db } = fb;
  const refChat = (uid) => F.doc(db, "chats", uid);
  const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
  return {
    yo,
    /** Los últimos mensajes de la conversación de ese alumno, cada vez que cambian: ok(lista del más viejo al más nuevo). Devuelve cómo dejar de escuchar. */
    escuchar: (alumnoId, ok, mal) => F.onSnapshot(
      F.query(F.collection(db, "chats", alumnoId, "mensajes"), F.orderBy("en", "desc"), F.limit(MAX_MENSAJES)),
      (s) => ok(ordenarMensajes(lista(s))), (e) => mal && mal(e)),
    /** El resumen de esa conversación (null si todavía no hay). */
    escucharChat: (alumnoId, ok, mal) => F.onSnapshot(refChat(alumnoId), (d) => ok(d.exists() ? { id: d.id, ...d.data() } : null), (e) => mal && mal(e)),
    /** Las conversaciones que `yo` puede ver (administrador y profesor): la más reciente primero. El profesor pide sólo las de sus alumnos (así lo exigen las reglas). */
    escucharLista: (ok, mal) => {
      const c = F.collection(db, "chats");
      const q = yo.rol === "admin" ? F.query(c, F.limit(100)) : F.query(c, F.where("docente", "==", yo.id), F.limit(100));
      return F.onSnapshot(q, (s) => ok(ordenarChats(lista(s))), (e) => mal && mal(e));
    },
    /** Las personas (el administrador y el profesor listan `usuarios`): para empezar una conversación nueva. */
    async personas() { return conCuentas(lista(await F.getDocs(F.collection(db, "usuarios")))); },
    /** Manda un mensaje de texto a la conversación de `alumno` ({id, nombre, docente}); `previo` = su resumen actual. Mensaje y resumen van en un solo lote. */
    async enviar(alumno, texto, previo, adjunto) {
      const t = limpiarTexto(texto);
      if (!t && !adjunto) throw Object.assign(new Error("El mensaje está vacío."), { code: "vacio" });
      if (adjunto) { const pr = problemaDeAdjunto(adjunto); if (pr) throw Object.assign(new Error(pr), { code: "adjunto" }); }
      const n = ahora(), lote = F.writeBatch(db);
      let ref = null;
      if (adjunto) {
        const rA = F.doc(F.collection(db, "chats", alumno.id, "adjuntos"));
        lote.set(rA, cuerpoAdjunto(yo, adjunto, n));
        ref = refAdjunto(rA.id, adjunto);
      }
      lote.set(F.doc(F.collection(db, "chats", alumno.id, "mensajes")), cuerpoMensaje(yo, t, n, ref));
      lote.set(refChat(alumno.id), cuerpoChat(alumno, yo, t, n, previo, ref));
      await lote.commit();
      return n;
    },
    /** Soporte (v22): lo que el administrador y los profesores le dejan al chat de programación. Una consulta, un pedido o un reclamo, con una foto si ayuda.
     *  Solo de ida: 1 escritura por aviso (2 con foto) y ninguna lectura. */
    soporte: {
      async enviar(tipo, texto, foto) {
        const pr = problemaDeSoporte(tipo, texto, foto);
        if (pr) throw Object.assign(new Error(pr), { code: "soporte" });
        const n = ahora(), lote = F.writeBatch(db), ref = F.doc(F.collection(db, "soporte"));
        lote.set(ref, cuerpoSoporte(yo, tipo, texto, n, !!foto));
        if (foto) lote.set(F.doc(db, "soporte", ref.id, "fotos", "f"), cuerpoFotoSoporte(yo, foto, n));
        await lote.commit();
        return ref.id;
      },
    },
    /** Las preguntas del desarrollo con lo que ya se contestó (sólo un administrador lee `soporte/`): una lectura, más una por aviso. */
    async preguntas() {
      const [c, s] = await Promise.all([F.getDoc(F.doc(db, "config", "preguntas")), F.getDocs(F.query(F.collection(db, "soporte"), F.where("tipo", "==", "consulta")))]);
      return unir(c.exists() ? c.data().lista : [], lista(s));
    },
    /** El contenido de un adjunto ({mime, datos}); una lectura. */
    async adjunto(alumnoId, id) {
      const d = await F.getDoc(F.doc(db, "chats", alumnoId, "adjuntos", id));
      if (!d.exists()) throw Object.assign(new Error("Ya no está."), { code: "no-esta" });
      const x = d.data(); return { tipo: x.tipo, mime: x.mime, datos: x.datos };
    },
    /** Deja leído (de este lado) lo que hay; no escribe si no hay nada nuevo. */
    async marcarLeido(chat) {
      const b = cuerpoLeido(chat, (chat.alumno || chat.id) === yo.id, ahora());   // el dueño de la conversación: el alumno, o el profesor en la suya con la administración
      if (!b) return false;
      await F.setDoc(refChat(chat.alumno || chat.id), b);
      return true;
    },
  };
}
