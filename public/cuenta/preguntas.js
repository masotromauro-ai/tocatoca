/* ═══════════════════════════════════════════════════════════
   cuenta/preguntas.js — las preguntas del desarrollo, para contestarlas adentro de BandoMaps (Administración → Desarrollo). Sello: preguntas-1 (25-dic-2026).
   Mauro, 25-dic-2026: «las funciones de preguntas… podría tenerlo directamente desde la página de administrador de bandomaps».
   Sin SDK, sin red y sin reglas nuevas:
     config/preguntas  { lista: [{ clave, titulo, texto, mas, opciones: [{ t, r, efecto }] }], en }   la escribe el agente desde el panel (`bandomaps.mjs preguntas`)
     soporte/{id}      la respuesta es un aviso de tipo «consulta» cuyo texto empieza con «Respuesta a <clave>» (reglas v22); el agente la lleva al panel (`bandomaps.mjs respuestas`)
   `config/` lo puede leer cualquier cuenta: en una pregunta no van datos de personas.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "preguntas-1";
const RE = /^Respuesta a ([A-Z0-9-]{1,20})(?:: ([^\n]*))?(?:\n+([\s\S]*))?$/;

export function textoDeRespuesta(clave, opcion, aclaracion) {
  return (`Respuesta a ${clave}${opcion ? ": " + String(opcion).replace(/\s+/g, " ").trim() : ""}` + (String(aclaracion || "").trim() ? "\n" + String(aclaracion).trim() : "")).slice(0, 2000);
}
/** El aviso de `soporte/` como respuesta, o null si es otra cosa. */
export function leerRespuesta(s) {
  const m = s && s.tipo === "consulta" ? RE.exec(String(s.texto || "")) : null;
  return m ? { id: s.id, clave: m[1], opcion: m[2] || "", texto: (m[3] || "").trim(), de: s.de, deNombre: s.deNombre || "", en: s.en || 0 } : null;
}
/** Cada pregunta con su última respuesta; primero las que faltan, en el orden en que vienen. */
export function unir(lista, avisos) {
  const rs = (avisos || []).map(leerRespuesta).filter(Boolean).sort((a, b) => a.en - b.en);
  const l = (lista || []).map((p) => ({ ...p, respuesta: rs.filter((r) => r.clave === p.clave).pop() || null }));
  return [...l.filter((p) => !p.respuesta), ...l.filter((p) => p.respuesta)];
}
