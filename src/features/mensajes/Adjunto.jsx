// chat-2: un adjunto dentro de un mensaje. Se BAJA recién al tocarlo (una lectura; ahorra cupo y datos) y queda en memoria mientras la app está abierta.
import { useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";

const memoria = new Map();   // alumnoId/id → { mime, datos }

export function Adjunto({ msg, alumnoId, adj, previa }) {
  const clave = alumnoId + "/" + adj.id, [dato, setDato] = useState(() => memoria.get(clave) || null), [estado, setEstado] = useState("");
  const foto = adj.tipo === "imagen";
  const bajar = async () => {
    if (previa) return;
    setEstado("Cargando…");
    try { const d = await msg.api.adjunto(alumnoId, adj.id); memoria.set(clave, d); setDato(d); setEstado(""); }
    catch (e) { setEstado(e && e.code === "no-esta" ? "Ya no está." : "No se pudo cargar. Probá de nuevo."); }
  };
  if (dato) {
    const url = msg.M.urlDe(dato.mime, dato.datos);
    return foto
      ? <img data-adjunto="imagen" src={url} alt="Foto del mensaje" style={{ display: "block", maxWidth: "100%", maxHeight: 320, borderRadius: 10, marginBottom: 4 }} />
      : <audio data-adjunto="audio" src={url} controls preload="metadata" style={{ display: "block", maxWidth: "100%", marginBottom: 4 }} />;
  }
  return (
    <button data-adjunto-bajar={adj.tipo} onClick={bajar} disabled={!!estado && estado === "Cargando…"}
      style={{ fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, padding: "10px 14px", borderRadius: 10, border: "1px solid #2a2a2e", background: "#101012", color: "#ececec", cursor: "pointer", marginBottom: 4 }}>
      {estado || (foto ? "📷 Ver la foto" : "🎤 Escuchar la nota" + (adj.dur ? ` (${Math.round(adj.dur)} s)` : ""))}
    </button>
  );
}
