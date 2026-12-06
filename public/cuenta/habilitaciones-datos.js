/* ═══════════════════════════════════════════════════════════
   cuenta/habilitaciones-datos.js — el acceso a la base de las habilitaciones (lo que se escribe y se lee).
   Sello: habilitaciones-datos-1 (6-dic-2026)

   No importa el SDK: recibe `fb` (cuenta/firebase.js: { F, db }) y `yo` (la ficha de quien mira, con su `id`). Así lo prueba
   pruebas/habilitaciones.mjs con una base de mentira. La forma de cada documento es la de habilitaciones.js; las reglas la exigen.
   Colecciones: habilitaciones/{uid} (lo vigente + el pedido) y habilitaciones/{uid}/registro/{id} (quién, cuándo y qué).
   ═══════════════════════════════════════════════════════════ */
import { vigente, pendiente, comoActua, docVigente, docPedido, docRechazo, lineaRegistro, sinCambios, diferencia, limpiar } from "./habilitaciones.js";
export const VERSION = "habilitaciones-datos-1";

export function crearApi(fb, yo, ahora = () => Date.now()) {
  const { F, db } = fb;
  const ref = (uid) => F.doc(db, "habilitaciones", uid);
  const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const anotar = (lote, uid, linea) => lote.set(F.doc(F.collection(db, "habilitaciones", uid, "registro")), linea);

  return {
    yo,
    /** El alumno escucha lo suyo: llama a ok(doc|null) cada vez que cambia. */
    escuchar: (uid, ok, mal) => F.onSnapshot(ref(uid), (d) => ok(d.exists() ? d.data() : null), (e) => mal && mal(e)),

    /** Las personas (docente y administrador listan `usuarios`). */
    async personas() { return lista(await F.getDocs(F.collection(db, "usuarios"))); },

    /** El documento de cada alumno que `yo` puede ver: el administrador lista todos; el profesor lee uno por uno los suyos. */
    async habilitaciones(alumnos) {
      const m = {};
      if (yo.rol === "admin") { lista(await F.getDocs(F.collection(db, "habilitaciones"))).forEach((d) => { m[d.id] = d; }); return m; }
      await Promise.all(alumnos.filter((a) => a.docente === yo.id).map(async (a) => {
        const d = await F.getDoc(ref(a.id)); if (d.exists()) m[a.id] = d.data();
      }));
      return m;
    },

    /** Guarda lo que `yo` quiere para el alumno: el administrador lo deja vigente; el profesor deja un pedido. Devuelve «directo» o «propone». */
    async guardar(alumno, doc, extras) {
      const como = comoActua(yo, alumno);
      if (!como) throw Object.assign(new Error("No podés cambiar las herramientas de este alumno."), { code: "permission-denied" });
      const antes = vigente(doc).extras, t = ahora(), lote = F.writeBatch(db);
      if (como === "directo") {
        lote.set(ref(alumno.id), docVigente(extras, yo, t));   // reemplaza todo el documento: el pedido, si había, queda resuelto
        anotar(lote, alumno.id, lineaRegistro("habilito", { yo, extras, antes, ahora: t }));
      } else {
        // update (no set con merge): el pedido nuevo REEMPLAZA al anterior, no se mezcla con una nota vieja
        if (doc) lote.update(ref(alumno.id), { pedido: docPedido(extras, yo, t) }); else lote.set(ref(alumno.id), { pedido: docPedido(extras, yo, t) });
        anotar(lote, alumno.id, lineaRegistro("propuso", { yo, extras, antes, ahora: t }));
      }
      await lote.commit();
      return como;
    },

    /** El administrador resuelve el pedido de un profesor: aprueba (pasa a vigente) o rechaza (con una nota que ve el profesor). */
    async resolver(alumnoId, doc, aprobar, nota = "") {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador resuelve pedidos."), { code: "permission-denied" });
      const p = pendiente(doc); if (!p) throw new Error("Ese pedido ya no está pendiente.");
      const antes = vigente(doc).extras, t = ahora(), lote = F.writeBatch(db);
      if (aprobar) {
        lote.set(ref(alumnoId), docVigente(p.extras, yo, t));
        anotar(lote, alumnoId, lineaRegistro("aprobo", { yo, extras: p.extras, antes, ahora: t }));
      } else {
        const { pedido, ...resto } = doc;
        lote.set(ref(alumnoId), { ...resto, pedido: docRechazo(p, nota, yo, t) });
        anotar(lote, alumnoId, lineaRegistro("rechazo", { yo, extras: p.extras, antes, nota, ahora: t }));
      }
      await lote.commit();
    },

    /** El profesor retira su pedido (queda sólo lo vigente). */
    async retirar(alumno, doc) {
      if (comoActua(yo, alumno) !== "propone" || !doc || !doc.pedido) return;
      const t = ahora(), lote = F.writeBatch(db), { pedido } = doc;
      lote.update(ref(alumno.id), { pedido: F.deleteField() });
      anotar(lote, alumno.id, lineaRegistro("retiro", { yo, extras: pedido.extras, antes: vigente(doc).extras, ahora: t }));
      await lote.commit();
    },

    /** El administrador le asigna profesor a un alumno (`usuarios/{uid}.docente`; vacío = sin profesor). */
    async asignarProfesor(alumnoId, profesorId) {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador asigna profesores."), { code: "permission-denied" });
      await F.updateDoc(F.doc(db, "usuarios", alumnoId), { docente: profesorId || "" });
    },

    /** El registro de un alumno, lo más nuevo primero. */
    async registro(uid) { return lista(await F.getDocs(F.collection(db, "habilitaciones", uid, "registro"))).sort((a, b) => (b.en || 0) - (a.en || 0)); },
  };
}
export { sinCambios, diferencia, limpiar };
