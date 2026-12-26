/* ═══════════════════════════════════════════════════════════
   cuenta/preguntas.js — las preguntas del desarrollo, para contestarlas adentro de BandoMaps (Administración → Desarrollo). Sello: preguntas-2 (26-dic-2026: contestar con un toque desde un mensaje).
   Mauro, 25-dic-2026: «las funciones de preguntas… podría tenerlo directamente desde la página de administrador de bandomaps».
   Sin SDK, sin red y sin reglas nuevas:
     config/preguntas  { lista: [{ clave, titulo, texto, mas, opciones: [{ t, r, efecto }] }], en }   la escribe el agente desde el panel (`bandomaps.mjs preguntas`)
     soporte/{id}      la respuesta es un aviso de tipo «consulta» cuyo texto empieza con «Respuesta a <clave>» (reglas v22); el agente la lleva al panel (`bandomaps.mjs respuestas`)
   `config/` lo puede leer cualquier cuenta: en una pregunta no van datos de personas.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "preguntas-2";
const RE = /^Respuesta a ([A-Z0-9-]{1,20})(?:: ([^\n]*))?(?:\n+([\s\S]*))?$/;

export function textoDeRespuesta(clave, opcion, aclaracion) {
  return (`Respuesta a ${clave}${opcion ? ": " + String(opcion).replace(/\s+/g, " ").trim() : ""}` + (String(aclaracion || "").trim() ? "\n" + String(aclaracion).trim() : "")).slice(0, 2000);
}
/** El aviso de `soporte/` como respuesta, o null si es otra cosa. */
export function leerRespuesta(s) {
  const m = s && s.tipo === "consulta" ? RE.exec(String(s.texto || "")) : null;
  return m ? { id: s.id, clave: m[1], opcion: m[2] || "", texto: (m[3] || "").trim(), de: s.de, deNombre: s.deNombre || "", en: s.en || 0 } : null;
}
// ── Contestar con un toque desde un mensaje (26-dic-2026, Mauro: «una respuesta directa que se registre en el sitio en un clic desde el propio mensaje») ──
// El enlace lleva la clave y la huella del TEXTO de la opción, no su número: si la pregunta cambió, no se registra otra cosa. No abre ninguna puerta: contesta la cuenta que ya está adentro.
export function huella(t) { let h = 5381; for (const c of String(t).replace(/\s+/g, " ").trim()) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); }
export const enlaceDe = (sitio, clave, opcion) => `${String(sitio).replace(/\/+$/, "")}/?responder=${clave}.${huella(opcion)}`;
/** Lo que pide la dirección: {clave, huella}, o null. */
export function leerEnlace(busqueda) { const m = /^([A-Z0-9-]{1,20})\.([a-z0-9]{1,8})$/.exec(new URLSearchParams(String(busqueda || "")).get("responder") || ""); return m ? { clave: m[1], huella: m[2] } : null; }
/** Qué hacer con ese enlace: {p, i} (la pregunta y su opción; `ya`: es lo último que se contestó), o null si esa pregunta u opción no están más. */
export function resolver(lista, e) {
  const p = e && (lista || []).find((x) => x.clave === e.clave), i = p ? (p.opciones || []).findIndex((o) => huella(o.t) === e.huella) : -1;
  return i < 0 ? null : { p, i, ya: !!p.respuesta && huella(p.respuesta.opcion) === e.huella };
}
/** Cada pregunta con su última respuesta; primero las que faltan, en el orden en que vienen. */
export function unir(lista, avisos) {
  const rs = (avisos || []).map(leerRespuesta).filter(Boolean).sort((a, b) => a.en - b.en);
  const l = (lista || []).map((p) => ({ ...p, respuesta: rs.filter((r) => r.clave === p.clave).pop() || null }));
  return [...l.filter((p) => !p.respuesta), ...l.filter((p) => p.respuesta)];
}
