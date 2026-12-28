/* ═══════════════════════════════════════════════════════════
   cuenta/contenido-datos.js — el acceso a la base del contenido editable: canciones y digitaciones.
   Sello: contenido-datos-5 (27-dic-2026: canciones a dos manos, reglas v25) · contenido-datos-4 (8-dic-2026: la grabación para tocar encima, reglas v15) · contenido-datos-3 (7-dic-2026: partes/tandas) · contenido-datos-2 (canciones PRIVADAS por defecto y compartidas con personas) · etapa 5 de PROPUESTA-ALUMNO-ADMIN.md

   No importa el SDK: recibe `fb` (cuenta/firebase.js: { F, db }) y `yo` ({ id, rol, activo, nombre, soy }): `id` es la cuenta (dueña de lo que carga) y `soy`, el integrante con quien se comparte (cuenta/integrantes.js). La prueba es pruebas/contenido.mjs, con una base de mentira.
   Colecciones (firestore.rules v5):
     canciones/{id}            { titulo, autor, credito, tonalidad, tempo, compas, mano, notas, izq? (v25: la mano izquierda, a dos manos), partes?, publicada, para, dueno, duenoNombre, creada, editada }
                               PRIVADA por defecto (publicada:false, para:[]): sólo la ven su dueño y el administrador. `para` = los uid con quienes el ADMINISTRADOR la comparte
                               (una canción con `para` no puede estar publicada). Las PUBLICADAS las leen todos. Cada alumno ve y edita las suyas (siempre sin publicar).
                               Una canción con derechos o interna vive SÓLO acá, nunca en el código (el código y el repositorio son públicos).
     canciones/{id}/acompanamiento/meta y /{i}   (v15) la GRABACIÓN de la canción, recortada y alineada con la partitura: `meta` { tipo, partes, desde, marcas,
                               semitonos, nota, mime, dur } y el audio en base64 partido en `partes` trozos { i, datos }. La lee quien lee la canción.
     contenido/digitaciones    { mapa: { <id del ejercicio>: "2 1 2 3 …" }, por, en }   (sólo el administrador escribe)
   Las canciones que vienen en el código (shared/bandoneon/canciones.js) no pasan por acá: la pantalla las junta con éstas.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "contenido-datos-5";

const PUEDE = (yo) => !!yo && yo.activo === true;
const negado = (m) => Object.assign(new Error(m), { code: "permission-denied" });

export function crearApi(fb, yo, ahora = () => Date.now()) {
  const { F, db } = fb;
  const col = () => F.collection(db, "canciones");
  const lista = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const esAdmin = () => PUEDE(yo) && yo.rol === "admin";

  return {
    yo,
    /** Las canciones que `yo` puede ver: el administrador lista todas; los demás, las publicadas, las suyas y las compartidas con ellos (tres consultas: así lo piden las reglas). */
    async canciones() {
      if (!PUEDE(yo)) return [];
      if (esAdmin()) return lista(await F.getDocs(col()));
      const [pub, mias, conmigo] = await Promise.all([
        F.getDocs(F.query(col(), F.where("publicada", "==", true))),
        F.getDocs(F.query(col(), F.where("dueno", "==", yo.id))),
        F.getDocs(F.query(col(), F.where("para", "array-contains", yo.soy || yo.id))),
      ]);
      const m = new Map();
      [...lista(pub), ...lista(mias), ...lista(conmigo)].forEach((c) => m.set(c.id, c));
      return [...m.values()];
    },

    /** Guarda una canción (lo que devuelve `cancionDeFormulario`). Sin `previa` es nueva y queda a nombre de `yo`; con `previa`, se edita la misma.
     *  NADIE publica al guardar (ni el administrador): una canción nueva es privada hasta que el administrador la comparte o la publica.
     *  Un alumno que edita una ya publicada la deja sin publicar; con quién se comparte (`para`) no cambia al corregir. */
    async guardar(c, previa = null) {
      if (!PUEDE(yo)) throw negado("Tu cuenta no está activa.");
      const t = ahora();
      if (previa && !esAdmin() && previa.dueno !== yo.id) throw negado("Sólo podés editar tus canciones.");
      const publicada = esAdmin() && previa ? previa.publicada === true : false;
      const doc = {
        titulo: c.titulo, autor: c.autor || "", credito: c.credito || "", tonalidad: c.tonalidad || "", tempo: c.tempo, compas: c.compas, mano: c.mano, notas: c.notas, ...(Array.isArray(c.izq) && c.izq.length ? { izq: c.izq } : {}), ...(Array.isArray(c.partes) && c.partes.length ? { partes: c.partes } : {}),
        ...(Array.isArray(c.acordes || (previa && previa.acordes)) && (c.acordes || previa.acordes).length ? { acordes: c.acordes || previa.acordes } : {}),   // v16: la mano izquierda no se pierde al corregir
        publicada, para: previa && Array.isArray(previa.para) ? previa.para : [], dueno: previa ? previa.dueno : yo.id, duenoNombre: previa ? previa.duenoNombre || "" : String(yo.nombre || "").slice(0, 80),
        creada: previa ? previa.creada : t, editada: t,
      };
      if (previa) { await F.setDoc(F.doc(db, "canciones", previa.id), doc); return { id: previa.id, ...doc }; }
      const r = F.doc(col());
      await F.setDoc(r, doc);
      return { id: r.id, ...doc };
    },

    /** Sólo el administrador: publica o saca de publicadas. Una compartida con personas no se publica: primero se deja de compartir. */
    async publicar(c, valor) {
      if (!esAdmin()) throw negado("Sólo el administrador publica canciones.");
      if (valor === true && Array.isArray(c.para) && c.para.length) throw Object.assign(new Error("Está compartida con personas: primero dejá de compartirla para publicarla a todos."), { code: "compartida" });
      const { id, ...resto } = c;
      await F.setDoc(F.doc(db, "canciones", id), { ...resto, publicada: valor === true, editada: ahora() });
    },

    /** Sólo el administrador: con quiénes se comparte una canción (lista de uid; vacía = privada otra vez). Al compartirla deja de estar publicada. */
    async compartir(c, uids) {
      if (!esAdmin()) throw negado("Sólo el administrador comparte canciones.");
      const para = [...new Set((uids || []).filter((u) => typeof u === "string" && u))].slice(0, 30);
      const { id, ...resto } = c;
      await F.setDoc(F.doc(db, "canciones", id), { ...resto, para, publicada: para.length ? false : resto.publicada === true, editada: ahora() });
    },

    async borrar(c) {
      if (!PUEDE(yo)) throw negado("Tu cuenta no está activa.");
      if (!esAdmin() && c.dueno !== yo.id) throw negado("Sólo podés borrar tus canciones.");
      await F.deleteDoc(F.doc(db, "canciones", c.id));
    },

    /** v15: si la canción `id` tiene grabación, su `meta` (una lectura); si no la tiene, null; si no se pudo preguntar, undefined (no se da por «sin grabación»). Las canciones del sitio no tienen. */
    async acompanamiento(id) {
      if (!PUEDE(yo) || !id) return null;
      try {
        const d = await F.getDoc(F.doc(db, "canciones", String(id), "acompanamiento", "meta"));
        return d.exists() ? d.data() : null;
      } catch (e) { return undefined; }   // no se pudo preguntar (sin señal, sesión que todavía no llegó, reglas viejas): NO es «no tiene grabación»; quien llama puede volver a probar
    },
    /** v15: el audio de la grabación, como texto base64 (junta los `meta.partes` trozos, en orden). */
    async audioAcompanamiento(id, meta) {
      const n = Math.max(1, Math.min(12, (meta && meta.partes) || 1));
      const ds = await Promise.all(Array.from({ length: n }, (_, i) => F.getDoc(F.doc(db, "canciones", String(id), "acompanamiento", String(i)))));
      if (ds.some((d) => !d.exists())) throw Object.assign(new Error("La grabación está incompleta."), { code: "incompleta" });
      return ds.map((d) => d.data().datos).join("");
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
