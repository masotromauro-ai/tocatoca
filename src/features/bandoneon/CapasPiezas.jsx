// capas-1 (29-dic-2026): los mandos de las capas de Ejecución. Un renglón debajo de la barra, SIEMPRE del mismo alto y con los seis lugares a la vista:
// si cambiara al grabar, el teclado se correría debajo de los dedos. Lo demás va en «Ritmo y mezcla», que se cierra al grabar. Lo que se usa tocando contesta al APOYAR el dedo.
import { useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { BPM_MAX, BPM_MIN, COMPASES, CORR_MAX, MAX_CAPAS, PULSOS, largo, manoDe } from "../../shared/bandoneon/capas.js";
import { useAlApoyar } from "./CambioFuelle.jsx";
import { Opciones } from "./EjecucionPiezas.jsx";

const COLORES = ["#4aa3ff", "#ff8a3d", "#3ddc84", "#ffd400", "#d58bff", "#ff6b81"], MANO = { izq: "Izquierda", der: "Derecha", ambas: "Ambas" };
const base = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, minWidth: 44, padding: "0 12px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#d6d6da", touchAction: "manipulation", userSelect: "none", WebkitUserSelect: "none" };
const B = ({ estilo, apagado, children, ...p }) => <button type="button" disabled={apagado} {...p} style={{ ...base, ...(apagado ? { opacity: 0.4, cursor: "default" } : {}), ...estilo }}>{children}</button>;

/** Los tiempos de la ronda, uno por barrita; la primera de cada compás es más alta. En la cuenta previa se ve el número. */
function Ronda({ obra, tiempo, grabando }) {
  const L = largo(obra), previa = tiempo !== null && tiempo < 0, en = tiempo === null || previa ? null : tiempo % L;
  return (
    <div data-capas-ronda={en === null ? "" : en} aria-hidden="true" style={{ position: "relative", display: "flex", alignItems: "center", gap: L > 16 ? 1 : 3, height: 44, flex: "1 1 96px", minWidth: 96, maxWidth: 260 }}>
      {previa && <span style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, fontWeight: 900 }}>{tiempo + obra.pulsos + 1}</span>}
      {Array.from({ length: L }, (_, i) => <span key={i} style={{ flex: 1, height: i % obra.pulsos ? 10 : 22, borderRadius: 2, opacity: previa ? 0.2 : 1, background: en === null || i > en ? "#34343a" : grabando === "va" ? "#ff4d4d" : "#ececec" }} />)}
    </div>);
}

export function BarraCapas({ c }) {
  const { obra, fase, grabando } = c, n = obra.capas.length, hay = n > 0, llena = n >= MAX_CAPAS, apoyar = useAlApoyar(), [panel, setPanel] = useState(!hay);
  const fila = { display: "flex", alignItems: "center", flexWrap: "wrap", gap: 8, fontSize: 13 }, rotulo = { width: 92, flexShrink: 0, color: "#9a9aa0" };
  return (
    <div data-capas={fase} style={{ flexBasis: "100%", position: "relative", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, paddingTop: 8, borderTop: "1px solid #1f1f22" }}>
      <B data-capas-grabar={grabando} apagado={llena && !grabando} {...apoyar(() => { setPanel(false); c.grabar(); })} estilo={{ width: 160, padding: 0, background: grabando ? "#d92f2f" : "#3a1416", border: "1px solid #d92f2f", color: "#fff" }}>
        {grabando === "va" ? "● Grabando" : grabando === "espera" ? "Ya empieza…" : llena ? "6 capas: completo" : "● Grabar capa"}</B>
      <B data-capas-tocar="" apagado={!hay && fase === "quieto"} {...apoyar(c.tocar)} estilo={{ width: 112, padding: 0 }}>{fase === "va" ? "■ Parar" : "▶ Escuchar"}</B>
      <Ronda obra={obra} tiempo={c.tiempo} grabando={grabando} />
      <div style={{ display: "flex", gap: 6 }}>
        {Array.from({ length: MAX_CAPAS }, (_, i) => { const k = obra.capas[i]; return k
          ? <B key={i} data-capa={k.id} aria-pressed={!k.muda} aria-label={k.muda ? `Capa ${i + 1}: silenciada, tocar para oírla` : `Capa ${i + 1}: suena, tocar para silenciarla`} {...apoyar(() => c.editar(k.id, { muda: !k.muda }))}
              estilo={{ width: 44, padding: 0, background: k.muda ? "#121214" : COLORES[i], color: k.muda ? "#8a8a90" : "#0c0c0d", border: `2px solid ${COLORES[i]}`, fontWeight: 800, textDecoration: k.muda ? "line-through" : "none" }}>{i + 1}</B>
          : <span key={i} aria-hidden="true" style={{ width: 44, height: 44, boxSizing: "border-box", borderRadius: 10, border: "1px dashed #2f2f34" }} />; })}
      </div>
      <B data-capas-deshacer="" apagado={!hay} aria-label="Sacar la última capa" {...apoyar(() => c.quitar(obra.capas[n - 1].id))}>↶ Deshacer</B>
      <B data-capas-ajustes="" aria-expanded={panel} onClick={() => setPanel((v) => !v)} estilo={panel ? { background: "#ececec", color: "#101012" } : {}}>Ritmo y mezcla</B>
      {panel && (
        <div data-capas-panel="" style={{ position: "absolute", top: "calc(100% + 10px)", right: 0, zIndex: 6, boxSizing: "border-box", width: 540, maxWidth: "calc(100vw - 24px)", maxHeight: "60vh", overflowY: "auto", background: "#101012", border: "1px solid #2a2a2e", borderRadius: 14, padding: 12, boxShadow: "0 18px 40px rgba(0,0,0,.7)", display: "grid", gap: 10 }}>
          <div style={fila}>
            <p style={{ margin: 0, flex: "1 1 200px", fontSize: 13, color: "#c8c8cc", lineHeight: 1.4 }}>Tocá «Grabar capa»: cuenta un compás y graba una vuelta. Después se repite sola, y grabás otra encima. Queda en este aparato.</p>
            <B aria-label="Cerrar" onClick={() => setPanel(false)} estilo={{ padding: 0 }}>✕</B>
          </div>
          {!hay && !grabando && <>
            <div style={fila}><span style={rotulo}>Compás</span><Opciones etiqueta="Compás" valor={obra.pulsos} onCambia={(v) => c.ajustar({ pulsos: v })} opciones={PULSOS.map((p) => [p, `${p}/4`])} /></div>
            <div style={fila}><span style={rotulo}>Compases</span><Opciones etiqueta="Cuántos compases" valor={obra.compases} onCambia={(v) => c.ajustar({ compases: v })} opciones={COMPASES.map((x) => [x, String(x)])} /></div>
          </>}
          <div style={fila}>
            <span style={rotulo}>Velocidad</span>
            <B aria-label="Más lento" apagado={!!grabando || obra.bpm <= BPM_MIN} onClick={() => c.ajustar({ bpm: obra.bpm - 4 })} estilo={{ padding: 0 }}>−</B>
            <span data-capas-bpm={obra.bpm} style={{ width: 44, textAlign: "center", fontSize: 16, fontWeight: 700 }}>{obra.bpm}</span>
            <B aria-label="Más rápido" apagado={!!grabando || obra.bpm >= BPM_MAX} onClick={() => c.ajustar({ bpm: obra.bpm + 4 })} estilo={{ padding: 0 }}>+</B>
            <B data-capas-metro={obra.metro ? "si" : "no"} aria-pressed={obra.metro} {...apoyar(() => c.ajustar({ metro: !obra.metro }))} estilo={{ marginLeft: "auto", ...(obra.metro ? { background: "#ececec", color: "#101012" } : {}) }}>Metrónomo</B>
          </div>
          {obra.capas.map((k, i) => (
            <div key={k.id} style={{ ...fila, flexWrap: "nowrap" }}>
              <span style={{ ...rotulo, color: "#d6d6da" }}><b style={{ color: COLORES[i] }}>{i + 1}</b> · <span>{MANO[manoDe(k)]}</span></span>
              <input type="range" min="0" max="1" step="0.05" value={k.vol} aria-label={`Volumen de la capa ${i + 1}`} onChange={(e) => c.editar(k.id, { vol: parseFloat(e.target.value) })} style={{ flex: 1, minWidth: 60, height: 36 }} />
              <B aria-label="Que suene antes" apagado={k.corr <= -CORR_MAX} onClick={() => c.editar(k.id, { corr: k.corr - 10 })} estilo={{ padding: 0 }}>◀</B>
              <span data-capa-corr={k.corr} style={{ width: 52, textAlign: "center" }}>{k.corr} ms</span>
              <B aria-label="Que suene después" apagado={k.corr >= CORR_MAX} onClick={() => c.editar(k.id, { corr: k.corr + 10 })} estilo={{ padding: 0 }}>▶</B>
              <B data-capa-quitar={k.id} aria-label={`Sacar la capa ${i + 1}`} onClick={() => c.quitar(k.id)} estilo={{ padding: 0 }}>✕</B>
            </div>))}
          {hay && <p style={{ margin: 0, fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.4 }}>La barra es el volumen. Si una capa quedó corrida, ◀ la adelanta y ▶ la atrasa.</p>}
          {c.quitada && !llena && <B data-capas-recuperar="" onClick={c.recuperar}>↷ Recuperar la última que sacaste</B>}
        </div>)}
    </div>);
}
