/* ═══════════════════════════════════════════════════════════
   cuenta/soporte.js — lo que el administrador y los profesores le dejan al CHAT DE PROGRAMACIÓN: un comentario, un pedido o un reclamo de algo que no funciona,
   con una foto si ayuda. Sin SDK, sin red. Sello: soporte-1 (22-dic-2026, Mauro: «una pestaña clara de dejar comentarios, fotos y pedidos para el chat de programación
   que se va a ir listando en el panel como consultas o pedidos o reclamos de mal funcionamiento»; reglas v22).
   Colección: soporte/{id} ({de, deNombre, tipo, texto, en, estado, foto?}) y soporte/{id}/fotos/f ({de, mime, datos, en}). Lo escribe quien lo deja; el agente (la ronda) lo
   lista en el panel y cambia su `estado` y su `respuesta`. Es de BandoMaps: usa sólo su base.
   ═══════════════════════════════════════════════════════════ */
export const VERSION = "soporte-1";
export const MAX_TEXTO_SOPORTE = 2000;
export const MAX_FOTO = 300000;       // caracteres de base64 (las reglas lo exigen)
export const MAX_RECIENTES = 30;      // las que se listan: las últimas del que mira
export const TIPOS = [
  { id: "consulta", rotulo: "Consulta", icono: "❓", ayuda: "Una duda o un comentario." },
  { id: "pedido", rotulo: "Pedido", icono: "✨", ayuda: "Algo que querés que se agregue o cambie." },
  { id: "reclamo", rotulo: "No funciona", icono: "⚠️", ayuda: "Algo que anda mal: contá qué hacías y qué pasó." },
];
export const ESTADOS = { nuevo: "Enviado", visto: "Visto", "en-curso": "En marcha", hecho: "Hecho", descartado: "No se hace" };

export function limpiarTextoSoporte(t) {
  const s = String(t == null ? "" : t).replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s.length > MAX_TEXTO_SOPORTE ? s.slice(0, MAX_TEXTO_SOPORTE) : s;
}
/** ¿Se puede mandar? Devuelve el problema o "". */
export function problemaDeSoporte(tipo, texto, foto) {
  if (!TIPOS.some((t) => t.id === tipo)) return "Elegí si es una consulta, un pedido o algo que no funciona.";
  if (!limpiarTextoSoporte(texto)) return "Contá qué querés dejar.";
  if (foto) {
    if (typeof foto.mime !== "string" || !/^image\//.test(foto.mime) || foto.mime.length > 40) return "Esa no es una imagen.";
    if (typeof foto.datos !== "string" || !foto.datos) return "La foto está vacía.";
    if (foto.datos.length > MAX_FOTO) return "La foto es muy pesada.";
  }
  return "";
}
/** El documento nuevo. `yo` = {id, nombre}; `conFoto` = hay foto en soporte/{id}/fotos/f. */
export function cuerpoSoporte(yo, tipo, texto, ahora, conFoto) {
  const d = { de: yo.id, deNombre: String(yo.nombre || "—").trim().slice(0, 60) || "—", tipo, texto: limpiarTextoSoporte(texto), en: ahora, estado: "nuevo" };
  if (conFoto) d.foto = true;
  return d;
}
export const cuerpoFotoSoporte = (yo, foto, ahora) => ({ de: yo.id, mime: foto.mime, datos: foto.datos, en: ahora });
/** Lo más nuevo primero. */
export const ordenarSoporte = (l) => [...l].sort((a, b) => (b.en || 0) - (a.en || 0));
export const rotuloDeTipo = (id) => (TIPOS.find((t) => t.id === id) || { icono: "•", rotulo: id });
