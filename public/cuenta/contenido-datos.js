/* ═══════════════════════════════════════════════════════════
   cuenta/contenido-datos.js — el acceso a la base del contenido editable: canciones y digitaciones.
   Sello: contenido-datos-1 (7-dic-2026) · etapa 5 de PROPUESTA-ALUMNO-ADMIN.md

   No importa el SDK: recibe `fb` (cuenta/firebase.js: { F, db }) y `yo` ({ id, rol, activo, nombre }). La prueba es pruebas/contenido.mjs, con una base de mentira.
   Colecciones (firestore.rules v5):
     canciones/{id}            { titulo, autor, credito, tonalidad, tempo, compas, mano, notas, publicada, dueno, duenoNombre, creada, editada }
                               las PUBLICADAS las leen todos; cada alumno ve y edita las suyas (siempre sin publicar); el administrador publica y edita todo.
     contenido/digitaciones    { mapa: { <id del ejercicio>: "2 1 2 3 …" }, por, en }   (sólo el administrador escribe)
   Las canciones que vienen en el código (shared/bandoneon/canciones.js) no pasan por acá: la pantalla las junta con éstas.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "contenido-datos-1";

const PUEDE = (yo) => !!yo && yo.activo === true;
const negado = (m) => Object.assign(new Error(m), { code: "permission-denied" });

export function crearApi(fb, yo, ahora = () => Date.now()) {
  const { F, db } = fb;
  const col = () => F.collection(db, "canciones");
  const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const esAdmin = () => PUEDE(yo) && yo.rol === "admin";

  return {
    yo,
    /** Las canciones que `yo` puede ver: el administrador lista todas; los demás, las publicadas y las suyas (dos consultas: así lo piden las reglas). */
    async canciones() {
      if (!PUEDE(yo)) return [];
      if (esAdmin()) return lista(await F.getDocs(col()));
      const [pub, mias] = await Promise.all([
        F.getDocs(F.query(col(), F.where("publicada", "==", true))),
        F.getDocs(F.query(col(), F.where("dueno", "==", yo.id))),
      ]);
      const m = new Map();
      [...lista(pub), ...lista(mias)].forEach((c) => m.set(c.id, c));
      return [...m.values()];
    },

    /** Guarda una canción (lo que devuelve `cancionDeFormulario`). Sin `previa` es nueva y queda a nombre de `yo`; con `previa`, se edita la misma.
     *  Un alumno nunca publica: lo que guarda queda sin publicar (si editó una ya publicada, vuelve a esperar al administrador). */
    async guardar(c, previa = null) {
      if (!PUEDE(yo)) throw negado("Tu cuenta no está activa.");
      const t = ahora();
      if (previa && !esAdmin() && previa.dueno !== yo.id) throw negado("Sólo podés editar tus canciones.");
      const publicada = esAdmin() ? (previa ? previa.publicada === true : true) : false;
      const doc = {
        titulo: c.titulo, autor: c.autor || "", credito: c.credito || "", tonalidad: c.tonalidad || "", tempo: c.tempo, compas: c.compas, mano: c.mano, notas: c.notas,
        publicada, dueno: previa ? previa.dueno : yo.id, duenoNombre: previa ? previa.duenoNombre || "" : String(yo.nombre || "").slice(0, 80),
        creada: previa ? previa.creada : t, editada: t,
      };
      if (previa) { await F.setDoc(F.doc(db, "canciones", previa.id), doc); return { id: previa.id, ...doc }; }
      const r = F.doc(col());
      await F.setDoc(r, doc);
      return { id: r.id, ...doc };
    },

    /** Sólo el administrador: publica o saca de publicadas. */
    async publicar(c, valor) {
      if (!esAdmin()) throw negado("Sólo el administrador publica canciones.");
      const { id, ...resto } = c;
      await F.setDoc(F.doc(db, "canciones", id), { ...resto, publicada: valor === true, editada: ahora() });
    },

    async borrar(c) {
      if (!PUEDE(yo)) throw negado("Tu cuenta no está activa.");
      if (!esAdmin() && c.dueno !== yo.id) throw negado("Sólo podés borrar tus canciones.");
      await F.deleteDoc(F.doc(db, "canciones", c.id));
    },

    /** Las digitaciones de la Práctica guiada: { <id del ejercicio>: "2 1 2 …" } (vacío si todavía no hay). */
    async digitaciones() {
      if (!PUEDE(yo)) return {};
      const d = await F.getDoc(F.doc(db, "contenido", "digitaciones"));
      return d.exists() && d.data().mapa && typeof d.data().mapa === "object" ? d.data().mapa : {};
    },
    /** Sólo el administrador: deja (o, con texto vacío, saca) los dedos de un ejercicio. */
    async guardarDigitacion(ejId, texto) {
      if (!esAdmin()) throw negado("Sólo el administrador carga digitaciones.");
      const t = String(texto || "").trim();
      await F.setDoc(F.doc(db, "contenido", "digitaciones"), { mapa: { [ejId]: t ? t.slice(0, 200) : F.deleteField() }, por: yo.id, en: ahora() }, { merge: true });
    },
  };
}
