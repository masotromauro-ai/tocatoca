// chat-1 / chat-2 (22-dic-2026): una conversación: los mensajes de un lado y de otro, y abajo dónde escribir, con 📷 (foto) y 🎤 (nota de voz).
// El adjunto se prepara en el aparato (adjuntos.js) y queda a la vista antes de mandarlo; nada sale hasta tocar «Enviar».
import { useEffect, useRef, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { Adjunto } from "./Adjunto.jsx";
import { achicarFoto, grabarNota, puedeGrabar } from "./adjuntos.js";
import { useHilo } from "./useMensajes.js";

const boton = { fontFamily: UI_FONT, fontSize: 15, fontWeight: 700, minHeight: 46, padding: "0 18px", borderRadius: 12, cursor: "pointer", border: "1px solid #2a2a2e", background: "#ececec", color: "#101012" };
const chico = { fontFamily: UI_FONT, fontSize: 20, minHeight: 46, minWidth: 46, borderRadius: 12, cursor: "pointer", border: "1px solid #2a2a2e", background: "#121214", color: "#ececec" };

export function Hilo({ msg, alumno, previa = false, aviso = "", soloTexto = false }) {
  const { M, api } = msg, yoId = api.yo.id;
  const { mensajes, error, enviar } = useHilo(msg, alumno, previa);
  const [texto, setTexto] = useState(""), [pend, setPend] = useState(null), [aviso2, setAviso2] = useState(""), [grabando, setGrabando] = useState(null), [mandando, setMandando] = useState(false);
  const fin = useRef(null), archivo = useRef(null), grab = useRef(null);
  useEffect(() => { if (fin.current && fin.current.scrollIntoView) fin.current.scrollIntoView({ block: "end" }); }, [mensajes]);
  useEffect(() => () => { if (grab.current) grab.current.cancelar().catch(() => {}); }, []);
  const hayAlgo = !!M.limpiarTexto(texto) || !!pend;
  const mandar = async () => {
    if (!hayAlgo || previa || mandando || grabando !== null) return;
    const t = texto, a = pend; setMandando(true); setTexto(""); setPend(null); setAviso2("");
    const bien = await enviar(t, a);
    setMandando(false);
    if (!bien) { setTexto((x) => x || t); setPend((x) => x || a); }   // si falló, vuelve todo a la caja
  };
  const elegirFoto = async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = "";
    if (!f) return;
    setAviso2("Preparando la foto…");
    try { const a = await achicarFoto(f, M.MAX_ADJUNTO); setPend({ ...a, url: M.urlDe(a.mime, a.datos) }); setAviso2(""); }
    catch (x) { setAviso2(x.message || "No se pudo preparar la foto."); }
  };
  const grabar = async () => {
    setAviso2("");
    try {
      grab.current = await grabarNota(M.MAX_NOTA_SEG, (s) => setGrabando(s), () => parar());
      setGrabando(0);
    } catch (x) { grab.current = null; setAviso2("No se pudo usar el micrófono. Revisá el permiso del teléfono."); }
  };
  const parar = async () => {
    const g = grab.current; if (!g) return;
    grab.current = null; setGrabando(null);
    try { const a = await g.parar(); const p = M.problemaDeAdjunto(a); if (p) setAviso2(p); else setPend({ ...a, url: M.urlDe(a.mime, a.datos) }); }
    catch (x) { if (x.message !== "cancelada") setAviso2(x.message || "No se pudo grabar."); }
  };
  const descartarGrabacion = async () => { const g = grab.current; grab.current = null; setGrabando(null); if (g) await g.cancelar().catch(() => {}); };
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
              {!mio && <div data-nombre style={{ fontSize: 11.5, fontWeight: 700, color: "#9fe0b0", marginBottom: 2 }}>{m.deNombre}</div>}
              {m.adj && <Adjunto msg={msg} alumnoId={alumno.id} adj={m.adj} previa={previa} />}
              {m.texto && <div data-no-traducir style={{ fontSize: 15, lineHeight: 1.45, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{m.texto}</div>}
              <div style={{ fontSize: 10.5, color: "#7c7c82", marginTop: 3, textAlign: "right" }}>{M.horaDe(m.en, hoy)}</div>
            </div>
          );
        })}
        <div ref={fin} />
      </div>
      {(error || aviso2) && <p role="alert" data-hilo-error style={{ margin: 0, padding: "4px 14px", color: error ? "#ff8a80" : "#c4c4ca", fontSize: 13 }}>{error || aviso2}</p>}
      {pend && (
        <div data-hilo-pendiente={pend.tipo} style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 12px", borderTop: "1px solid #1f1f22" }}>
          {pend.tipo === "imagen" ? <img src={pend.url} alt="Foto por mandar" style={{ height: 56, borderRadius: 8 }} /> : <audio src={pend.url} controls style={{ height: 40, flex: 1, minWidth: 0 }} />}
          <span style={{ flex: pend.tipo === "imagen" ? 1 : 0, fontSize: 12.5, color: "#9a9aa0" }}>{pend.tipo === "imagen" ? "Foto lista" : ""}</span>
          <button data-hilo-quitar onClick={() => setPend(null)} aria-label="Quitar el adjunto" style={{ ...chico, minHeight: 38, minWidth: 38, fontSize: 16 }}>✕</button>
        </div>
      )}
      {grabando !== null && (
        <div data-hilo-grabando style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderTop: "1px solid #1f1f22", color: "#ff8a80", fontSize: 14 }}>
          <span aria-hidden>●</span><span style={{ flex: 1 }}>Grabando… {Math.floor(grabando)} s de {M.MAX_NOTA_SEG}</span>
          <button data-hilo-descartar onClick={descartarGrabacion} style={{ ...chico, fontSize: 14, padding: "0 12px" }}>Descartar</button>
          <button data-hilo-parar onClick={parar} style={{ ...boton, minHeight: 42 }}>Listo</button>
        </div>
      )}
      <div style={{ display: "flex", gap: 8, alignItems: "flex-end", padding: "8px 12px calc(10px + env(safe-area-inset-bottom))", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.95)" }}>
        <input ref={archivo} type="file" accept="image/*" onChange={elegirFoto} style={{ display: "none" }} data-hilo-archivo />
        {!soloTexto && <button data-hilo-foto onClick={() => archivo.current && archivo.current.click()} disabled={previa || !!pend || grabando !== null} aria-label="Mandar una foto" style={{ ...chico, opacity: previa || pend || grabando !== null ? 0.4 : 1 }}>📷</button>}
        {!soloTexto && puedeGrabar() && <button data-hilo-grabar onClick={grabar} disabled={previa || !!pend || grabando !== null} aria-label="Grabar una nota de voz" style={{ ...chico, opacity: previa || pend || grabando !== null ? 0.4 : 1 }}>🎤</button>}
        <textarea data-hilo-texto value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} maxLength={M.MAX_TEXTO} disabled={previa}
          placeholder={previa ? "Vista previa: no se manda nada" : "Escribí tu mensaje…"} aria-label="Mensaje"
          onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); mandar(); } }}
          style={{ flex: 1, minWidth: 0, resize: "none", boxSizing: "border-box", padding: "10px 12px", borderRadius: 12, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontFamily: UI_FONT, fontSize: 16, lineHeight: 1.4 }} />
        <button data-hilo-enviar onClick={mandar} disabled={previa || !hayAlgo || mandando || grabando !== null} style={{ ...boton, opacity: previa || !hayAlgo || mandando || grabando !== null ? 0.4 : 1 }}>Enviar</button>
      </div>
    </div>
  );
}
