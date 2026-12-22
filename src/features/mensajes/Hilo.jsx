// chat-1 (22-dic-2026): una conversación: los mensajes de un lado y de otro, y abajo dónde escribir. Sólo texto (imágenes y sonidos vienen después).
import { useEffect, useRef, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { useHilo } from "./useMensajes.js";

const boton = { fontFamily: UI_FONT, fontSize: 15, fontWeight: 700, minHeight: 46, padding: "0 18px", borderRadius: 12, cursor: "pointer", border: "1px solid #2a2a2e", background: "#ececec", color: "#101012" };

export function Hilo({ msg, alumno, previa = false, aviso = "" }) {
  const { M, api } = msg, yoId = api.yo.id;
  const { mensajes, error, enviar } = useHilo(msg, alumno, previa);
  const [texto, setTexto] = useState(""), fin = useRef(null);
  useEffect(() => { if (fin.current && fin.current.scrollIntoView) fin.current.scrollIntoView({ block: "end" }); }, [mensajes]);
  const mandar = async () => {
    const t = texto; if (!M.limpiarTexto(t) || previa) return;
    setTexto("");
    if (!(await enviar(t))) setTexto((a) => a || t);   // si falló, el texto vuelve a la caja
  };
  const hoy = Date.now();
  return (
    <div data-hilo style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, fontFamily: UI_FONT }}>
      {aviso && <p data-hilo-aviso style={{ margin: 0, padding: "6px 14px", fontSize: 12, color: "#8a8a90", lineHeight: 1.45 }}>{aviso}</p>}
      <div data-hilo-lista style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
        {mensajes === null && <p style={{ margin: "auto", color: "#8a8a90", fontSize: 14 }}>Cargando…</p>}
        {mensajes && mensajes.length === 0 && <p data-hilo-vacio style={{ margin: "auto", color: "#8a8a90", fontSize: 14, textAlign: "center", lineHeight: 1.5 }}>{previa ? "Así ve el alumno su conversación." : "Todavía no hay mensajes. Escribí el primero."}</p>}
        {(mensajes || []).map((m) => {
          const mio = m.de === yoId;
          return (
            <div key={m.id} data-mensaje={mio ? "mio" : "otro"} style={{ alignSelf: mio ? "flex-end" : "flex-start", maxWidth: "82%", padding: "8px 12px", borderRadius: 14, background: mio ? "#1d3a36" : "#18181b", border: "1px solid " + (mio ? "#27564f" : "#26262b"), color: "#ececec" }}>
              {!mio && <div style={{ fontSize: 11.5, fontWeight: 700, color: "#9fe0b0", marginBottom: 2 }}>{m.deNombre}</div>}
              <div style={{ fontSize: 15, lineHeight: 1.45, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.texto}</div>
              <div style={{ fontSize: 10.5, color: "#7c7c82", marginTop: 3, textAlign: "right" }}>{M.horaDe(m.en, hoy)}</div>
            </div>
          );
        })}
        <div ref={fin} />
      </div>
      {error && <p role="alert" data-hilo-error style={{ margin: 0, padding: "4px 14px", color: "#ff8a80", fontSize: 13 }}>{error}</p>}
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end", padding: "8px 12px calc(10px + env(safe-area-inset-bottom))", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.95)" }}>
        <textarea data-hilo-texto value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={M.MAX_TEXTO} disabled={previa}
          placeholder={previa ? "Vista previa: no se manda nada" : "Escribí tu mensaje…"} aria-label="Mensaje"
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); mandar(); } }}
          style={{ flex: 1, resize: "none", boxSizing: "border-box", padding: "10px 12px", borderRadius: 12, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontFamily: UI_FONT, fontSize: 16, lineHeight: 1.4 }} />
        <button data-hilo-enviar onClick={mandar} disabled={previa || !M.limpiarTexto(texto)} style={{ ...boton, opacity: previa || !M.limpiarTexto(texto) ? 0.4 : 1 }}>Enviar</button>
      </div>
    </div>
  );
}
