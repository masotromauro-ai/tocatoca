/* ═══════════════════════════════════════════════════════════
   cuenta/habilitaciones-datos.js — el acceso a la base de las habilitaciones (lo que se escribe y se lee).
   Sello: habilitaciones-datos-2 (10-dic-2026: niveles y límite del profesor, reglas v17) · habilitaciones-datos-1 (6-dic-2026)

   No importa el SDK: recibe `fb` (cuenta/firebase.js: { F, db }) y `yo` (la ficha de quien mira, con su `id`). Así lo prueba
   pruebas/habilitaciones.mjs con una base de mentira. La forma de cada documento es la de habilitaciones.js; las reglas la exigen.
   Colecciones: habilitaciones/{uid} (lo vigente + el pedido) y habilitaciones/{uid}/registro/{id} (quién, cuándo y qué).
   ═══════════════════════════════════════════════════════════ */
import { conCuentas } from "./integrantes.js";
import { vigente, pendiente, comoActua, docVigente, docPedido, docRechazo, lineaRegistro, sinCambios, diferencia, limpiar } from "./habilitaciones.js";
import { aprobacion, rechazo } from "./usuarios.js";
import { dentroDelLimite, limiteDe, docNiveles, nivelValido, ajusteDe, limpiarAjuste } from "./niveles.js";
export const VERSION = "habilitaciones-datos-5";   // -5 (26-dic-2026): `guardarAcceso`, todo lo tildado de un alumno de una vez · -4 (26-dic-2026): aprobar o rechazar un pedido, con su profesor, desde Personas ·   // -3 (21-dic-2026, reglas v19): el ajuste por alumno (agregar o quitar ejercicios y herramientas)

export function crearApi(fb, yo, ahora = () => Date.now()) {
  const { F, db } = fb;
  const ref = (uid) => F.doc(db, "habilitaciones", uid);
  // simple-1: el ajuste del alumno (`series` = ejercicios que se le agregan, `sacar` = lo que se le quita de su nivel) viaja con lo vigente y no se pierde al guardar las herramientas
  const ajusteDoc = (doc) => { const a = ajusteDe(doc), o = {}; if (a.series.length) o.series = a.series; if (a.sacar.length) o.sacar = a.sacar; return o; };
  const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const anotar = (lote, uid, linea) => lote.set(F.doc(F.collection(db, "habilitaciones", uid, "registro")), linea);
  const limite = async (uid = yo.id) => { const d = await F.getDoc(ref(uid)); return d.exists() ? limiteDe(d.data()) : null; };
  const comoGuarda = async (alumno, doc, extras) => {
    const como = comoActua(yo, alumno);
    if (como !== "propone") return como;
    return dentroDelLimite(await limite(), vigente(doc).extras, extras) ? "directo" : "propone";
  };

  return {
    yo,
    /** El alumno escucha lo suyo: llama a ok(doc|null) cada vez que cambia. */
    escuchar: (uid, ok, mal) => F.onSnapshot(ref(uid), (d) => ok(d.exists() ? d.data() : null), (e) => mal && mal(e)),

    /** Las personas (docente y administrador listan `usuarios`). */
    async personas() { return conCuentas(lista(await F.getDocs(F.collection(db, "usuarios")))); },
    /** Las fichas sin activar: quien pidió entrar y quien está suspendido. */
    async inactivos() { return lista(await F.getDocs(F.query(F.collection(db, "usuarios"), F.where("activo", "==", false)))); },

    /** El documento de cada alumno que `yo` puede ver: el administrador lista todos; el profesor lee uno por uno los suyos. */
    async habilitaciones(alumnos) {
      const m = {};
      if (yo.rol === "admin") { lista(await F.getDocs(F.collection(db, "habilitaciones"))).forEach((d) => { m[d.id] = d; }); return m; }
      await Promise.all(alumnos.filter((a) => a.docente === yo.id).map(async (a) => {
        const d = await F.getDoc(ref(a.id)); if (d.exists()) m[a.id] = d.data();
      }));
      return m;
    },

    /** El límite de un profesor (null = sin límite). Un profesor lee el suyo; el administrador, el de cualquiera. */
    limite,

    /** Cómo va a quedar lo que `yo` quiere para el alumno: «directo» (administrador, o su profesor dentro de su límite) o «propone». */
    comoGuarda,

    /** Guarda lo que `yo` quiere para el alumno: el administrador lo deja vigente; el profesor también, si está dentro de su límite (v17); si no, deja un
     *  pedido. Devuelve «directo» o «propone». */
    async guardar(alumno, doc, extras) {
      const como = await comoGuarda(alumno, doc, extras);
      if (!como) throw Object.assign(new Error("No podés cambiar las herramientas de este alumno."), { code: "permission-denied" });
      const antes = vigente(doc).extras, t = ahora(), lote = F.writeBatch(db);
      if (como === "directo") {
        lote.set(ref(alumno.id), { ...docVigente(extras, yo, t), ...ajusteDoc(doc) });   // reemplaza todo el documento: el pedido, si había, queda resuelto
        anotar(lote, alumno.id, lineaRegistro("habilito", { yo, extras, antes, ahora: t }));
      } else {
        // update (no set con merge): el pedido nuevo REEMPLAZA al anterior, no se mezcla con una nota vieja
        if (doc) lote.update(ref(alumno.id), { pedido: docPedido(extras, yo, t) }); else lote.set(ref(alumno.id), { pedido: docPedido(extras, yo, t) });
        anotar(lote, alumno.id, lineaRegistro("propuso", { yo, extras, antes, ahora: t }));
      }
      await lote.commit();
      return como;
    },

    /** simple-1 (21-dic-2026, Mauro: «dando al profesor o administrador la capacidad de agregar o quitar funcionalidades al alumno: herramientas, ejercicios…»): el AJUSTE de un alumno.
     *  `series`: ejercicios que se le agregan; `sacar`: ejercicios o herramientas que se le quitan de lo que trae su nivel. Vale al instante (el administrador, o el profesor del alumno)
     *  y deja su línea en el registro. Reglas v19. */
    async guardarAjuste(alumno, doc, ajuste) {
      if (!comoActua(yo, alumno)) throw Object.assign(new Error("No podés cambiar lo que ve este alumno."), { code: "permission-denied" });
      const antes = ajusteDe(doc), nuevo = { series: limpiarAjuste(ajuste && ajuste.series), sacar: limpiarAjuste(ajuste && ajuste.sacar) };
      const suma = (a, b) => b.filter((x) => !a.includes(x)), dif = [];
      for (const [k, t] of [["series", "Agrega"], ["sacar", "Quita"]]) {
        const m = suma(antes[k], nuevo[k]), q = suma(nuevo[k], antes[k]);
        if (m.length) dif.push((k === "series" ? "Agrega " : "Quita ") + m.join(", "));
        if (q.length) dif.push((k === "series" ? "Ya no agrega " : "Vuelve a darle ") + q.join(", "));
      }
      if (!dif.length) return false;
      const t = ahora(), lote = F.writeBatch(db), vig = vigente(doc).extras;
      if (doc) lote.update(ref(alumno.id), { series: nuevo.series, sacar: nuevo.sacar }); else lote.set(ref(alumno.id), { series: nuevo.series, sacar: nuevo.sacar });
      anotar(lote, alumno.id, lineaRegistro("habilito", { yo, extras: vig, antes: vig, nota: dif.join(" · "), ahora: t }));
      await lote.commit();
      return true;
    },

    /** niveles-6: guarda todo lo tildado de un alumno: `series` y `sacar` valen al instante; las herramientas de más (`extras`), como en `guardar`: directo o, fuera del límite del profesor, como pedido.
     *  Devuelve «directo», «propone» o "" (nada cambió). */
    async guardarAcceso(alumno, doc, acceso) {
      const cambio = await this.guardarAjuste(alumno, doc, acceso), ahoraDoc = cambio ? { ...(doc || {}), ...ajusteDe(acceso) } : doc;
      const base = pendiente(doc) ? limpiar(pendiente(doc).extras) : vigente(doc).extras, quiere = limpiar(acceso.extras);
      if (base.join() === quiere.join() && !(pendiente(doc) && yo.rol === "admin")) return cambio ? "directo" : "";
      return this.guardar(alumno, ahoraDoc, quiere);
    },

    /** El administrador resuelve el pedido de un profesor: aprueba (pasa a vigente) o rechaza (con una nota que ve el profesor). */
    async resolver(alumnoId, doc, aprobar, nota = "") {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador resuelve pedidos."), { code: "permission-denied" });
      const p = pendiente(doc); if (!p) throw new Error("Ese pedido ya no está pendiente.");
      const antes = vigente(doc).extras, t = ahora(), lote = F.writeBatch(db);
      if (aprobar) {
        lote.set(ref(alumnoId), { ...docVigente(p.extras, yo, t), ...ajusteDoc(doc) });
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
      await this.pasarCharla(alumnoId, profesorId || "");
    },
    /** La conversación que ya había pasa a verla su profesor (el resumen lleva quién es; las reglas lo comparan con la ficha). Si no hay conversación, nada. */
    async pasarCharla(alumnoId, profesorId) {
      try {
        const r = F.doc(db, "chats", alumnoId), d = await F.getDoc(r);
        if (d.exists() && d.data().docente !== profesorId) await F.updateDoc(r, { docente: profesorId });
      } catch (e) { /* no impide asignar: el próximo mensaje lo corrige */ }
    },

    /** Quien pidió entrar: el administrador lo aprueba (con su rol y su profesor) o lo rechaza. */
    async aprobar(persona, { rol = "alumno", docente = "" } = {}) {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador aprueba pedidos."), { code: "permission-denied" });
      const c = aprobacion(rol, docente);
      await F.updateDoc(F.doc(db, "usuarios", persona.id), { ...c, actualizado: ahora() });
      if (c.docente) await this.pasarCharla(persona.id, c.docente);
    },
    async rechazar(persona) {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador rechaza pedidos."), { code: "permission-denied" });
      await F.updateDoc(F.doc(db, "usuarios", persona.id), { ...rechazo(), actualizado: ahora() });
    },

    /** v17: el administrador pone (lista) o saca (null) el límite de un profesor: lo que ese profesor usa y puede dar. Queda en el registro. */
    async guardarLimite(profesorId, extras) {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador cambia lo que puede un profesor."), { code: "permission-denied" });
      const d = await F.getDoc(ref(profesorId)), antes = d.exists() ? vigente(d.data()).extras : [], t = ahora(), lote = F.writeBatch(db);
      if (extras === null) lote.delete(ref(profesorId)); else lote.set(ref(profesorId), docVigente(extras, yo, t));
      anotar(lote, profesorId, { ...lineaRegistro("habilito", { yo, extras: extras || [], antes, ahora: t }), nota: extras === null ? "Sin límite" : "Límite del profesor" });
      await lote.commit();
    },

    /** v17: el nivel de un alumno (`usuarios/{uid}.nivel`). Lo cambian el administrador y su profesor. */
    async guardarNivel(alumno, nivel) {
      if (!nivelValido(nivel)) throw new Error("Ese nivel no existe.");
      if (!comoActua(yo, alumno)) throw Object.assign(new Error("No podés cambiar el nivel de este alumno."), { code: "permission-denied" });
      await F.updateDoc(F.doc(db, "usuarios", alumno.id), { nivel });
    },

    /** v17: los paquetes de los niveles (`config/niveles`; null si el administrador todavía no los armó). */
    async niveles() { const d = await F.getDoc(F.doc(db, "config", "niveles")); return d.exists() ? d.data() : null; },
    async guardarNiveles(paq) {
      if (yo.rol !== "admin" || yo.activo !== true) throw Object.assign(new Error("Sólo el administrador arma los niveles."), { code: "permission-denied" });
      await F.setDoc(F.doc(db, "config", "niveles"), docNiveles(paq, yo, ahora()));
    },

    /** El registro de un alumno, lo más nuevo primero. */
    async registro(uid) { return lista(await F.getDocs(F.collection(db, "habilitaciones", uid, "registro"))).sort((a, b) => (b.en || 0) - (a.en || 0)); },
  };
}
export { sinCambios, diferencia, limpiar };
