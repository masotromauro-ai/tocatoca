// afinacion-2 (22-dic-2026, Mauro: «una pestaña de afinación que sea un asistente para el administrador o el profesor… capaz de escuchar las dos lengüetas que están sonando en la nota y decir cuál de las dos
// está desafinada y si hay que subir o bajar cada una»): el afinador de lengüetas. Se toca UNA nota del bandoneón, sostenida; el asistente dice qué nota es, la altura de cada lengüeta, cuál está más floja y
// si hay que subirla o bajarla (la cuenta: shared/bandoneon/lenguetas.js, banco pruebas/lenguetas.mjs; el micrófono: useAfinador.js). Sólo para el profesor y el administrador.
import { useEffect, useMemo, useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { diagnostico, TOLERANCIA_INICIAL } from "../../shared/bandoneon/lenguetas.js";
import { hzDe, leerRef } from "../../shared/audio/referencia.js";
import { nombreMidi } from "./PanelAfinacion.jsx";
import { ReferenciaLa } from "./ReferenciaLa.jsx";
import { useAfinador } from "./useAfinador.js";

const boton = { fontFamily: UI_FONT, fontSize: 14, fontWeight: 600, minHeight: 44, padding: "0 14px", borderRadius: 10, cursor: "pointer", background: "#121214", border: "1px solid #2a2a2e", color: "#ececec" };
const claro = { ...boton, background: "#ececec", color: "#101012" };
const etq = { fontFamily: UI_FONT, fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: "#7c7c82", fontWeight: 600 };
const COLOR = { bien: "#3ddc84", subir: "#ffb020", bajar: "#4dd0e1" };
const TEXTO = { bien: "✓ BIEN", subir: "▲ SUBIRLA", bajar: "▼ BAJARLA" };
const num = (n, d = 1) => (Number.isFinite(n) ? n.toFixed(d).replace(".", ",") : "—");
const con = (n) => (n > 0 ? "+" : "") + num(n);
const MIDIS = Array.from({ length: 61 }, (_, i) => 36 + i);

function Fila({ f }) {
  const pos = Math.max(0, Math.min(100, 50 + f.cents));   // −50…+50 ¢ sobre una barra de 100
  return (
    <div data-lengueta={f.cual} data-accion={f.accion} style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, alignItems: "center", padding: "10px 12px", borderRadius: 12, border: "1px solid " + (f.peor ? COLOR[f.accion] : "#2a2a2e"), background: "#0e0e10" }}>
      <div>
        <div style={{ fontSize: 13, color: "#9a9aa0" }}>{f.cual === "grave" ? "Lengüeta grave" : f.cual === "aguda" ? "Lengüeta aguda" : "Las dos juntas"}{f.peor ? " · la más desafinada" : ""}</div>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{num(f.hz, 2)} Hz <span style={{ fontSize: 16, color: COLOR[f.accion] }}>{con(f.cents)} ¢</span></div>
        <div aria-hidden style={{ position: "relative", height: 8, borderRadius: 4, background: "#1c1c20", marginTop: 6 }}>
          <div style={{ position: "absolute", left: "50%", top: -2, width: 2, height: 12, background: "#555" }} />
          <div style={{ position: "absolute", left: `calc(${pos}% - 6px)`, top: -2, width: 12, height: 12, borderRadius: 6, background: COLOR[f.accion] }} />
        </div>
      </div>
      <div style={{ textAlign: "center", minWidth: 110, fontWeight: 800, fontSize: 17, color: COLOR[f.accion] }}>
        {TEXTO[f.accion]}
        {f.accion !== "bien" && <div style={{ fontSize: 13, fontWeight: 600, color: "#ececec" }}>unos {num(f.pide)} ¢</div>}
      </div>
    </div>
  );
}

export function AfinadorTab() {
  const [activo, setActivo] = useState(false), [midiFijo, setMidiFijo] = useState(0), [modo, setModo] = useState("par"), [batido, setBatido] = useState(3), [tol, setTol] = useState(TOLERANCIA_INICIAL);
  const { estado, error } = useAfinador({ activo, midiFijo: midiFijo || null });
  const [ref, setRef] = useState(leerRef);
  useEffect(() => { const f = (e) => setRef(Number(e.detail) || 440); window.addEventListener("bandomaps-ref", f); return () => window.removeEventListener("bandomaps-ref", f); }, []);
  useEffect(() => { document.body.style.overflowX = "hidden"; return () => { document.body.style.overflowX = ""; }; }, []);
  const an = estado && estado.an, filas = useMemo(() => diagnostico(an, { modo, batidoHz: batido, tolerancia: tol }), [an, modo, batido, tol]);
  return (
    <div data-afinador="" style={{ position: "relative", fontFamily: UI_FONT, color: "#ececec", maxWidth: 760, margin: "0 auto", padding: "14px 14px 40px", display: "grid", gap: 12 }}>
      <ReferenciaLa estilo={{ position: "fixed", top: 56, right: 10 }} />
      <h2 style={{ margin: 0, fontSize: 20 }}>🎯 Afinar lengüetas</h2>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "#b8b8c0" }}>Tocá <b>una sola nota</b> del bandoneón, sostenida unos 2 segundos (abriendo o cerrando), cerca del micrófono y en un lugar tranquilo. El asistente separa las dos lengüetas de esa nota, dice la altura de cada una contra el La que tengas elegido
        (<b>{num(ref)} Hz</b>) y cuál hay que subir o bajar.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <button data-afinador-escuchar="" onClick={() => setActivo((a) => !a)} aria-pressed={activo} style={activo ? { ...claro, minWidth: 150 } : { ...boton, minWidth: 150 }}>{activo ? "⏹ Dejar de escuchar" : "🎤 Escuchar"}</button>
        <label style={{ ...etq, display: "grid", gap: 4 }}>Nota
          <select data-afinador-nota="" value={midiFijo} onChange={(e) => setMidiFijo(Number(e.target.value))} style={{ ...boton, minHeight: 44 }}>
            <option value={0}>La que suene</option>
            {MIDIS.map((m) => <option key={m} value={m}>{nombreMidi(m)} · {num(hzDe(m, ref), 1)} Hz</option>)}
          </select></label>
        <label style={{ ...etq, display: "grid", gap: 4 }}>Cómo tienen que estar
          <select data-afinador-modo="" value={modo} onChange={(e) => setModo(e.target.value)} style={{ ...boton, minHeight: 44 }}>
            <option value="par">Las dos a la par</option>
            <option value="batido">Con batido (la aguda unos Hz arriba)</option>
          </select></label>
        {modo === "batido" && <label style={{ ...etq, display: "grid", gap: 4 }}>Batido (Hz)
          <input data-afinador-batido="" type="number" min="0" max="12" step="0.5" value={batido} onChange={(e) => setBatido(Math.max(0, Math.min(12, Number(e.target.value) || 0)))} style={{ ...boton, width: 90, textAlign: "center" }} /></label>}
        <label style={{ ...etq, display: "grid", gap: 4 }}>Tolerancia
          <select data-afinador-tol="" value={tol} onChange={(e) => setTol(Number(e.target.value))} style={{ ...boton, minHeight: 44 }}>{[3, 5, 8, 12].map((v) => <option key={v} value={v}>±{v} ¢</option>)}</select></label>
      </div>
      {error && <p role="alert" style={{ margin: 0, color: "#ff8a80", fontSize: 14 }}>{error}</p>}
      {activo && !error && !estado && <p style={{ margin: 0, color: "#9a9aa0" }}>🎤 abriendo el micrófono…</p>}
      {activo && estado && !estado.llena && <p data-afinador-espera="" style={{ margin: 0, color: "#9a9aa0" }}>Juntando sonido… {Math.round((estado.lleno || 0) * 100)} %</p>}
      {activo && estado && estado.llena && !an && <p data-afinador-silencio="" style={{ margin: 0, color: "#9a9aa0" }}>{estado.nivel < 1e-3 ? "No se oye nada: acercá el micrófono y tocá una nota sostenida." : "Oigo algo, pero no una nota clara. Sostené una sola nota."}</p>}
      {an && (
        <div data-afinador-resultado="" style={{ display: "grid", gap: 8 }}>
          <div style={{ fontSize: 15 }}>Nota: <b style={{ fontSize: 24, color: "#4dd0e1" }}>{nombreMidi(an.midi)}</b> <span style={{ color: "#9a9aa0" }}>(tendría que sonar a {num(an.objetivo, 2)} Hz)</span></div>
          {filas.map((f) => <Fila key={f.cual} f={f} />)}
          {an.resueltas
            ? <p style={{ margin: 0, fontSize: 13, color: "#9a9aa0" }}>Entre las dos hay {num(an.batido, 2)} Hz: se oye como un temblor de {num(an.batido, 1)} veces por segundo.</p>
            : <p data-afinador-juntas="" style={{ margin: 0, fontSize: 13, lineHeight: 1.5, color: "#e0b14a" }}>Las dos lengüetas suenan tan juntas que no se pueden separar (menos de ~0,3 Hz) o la nota no se sostuvo lo suficiente. Lo que se mide es la altura de las dos juntas. Si una está floja, probá de nuevo con la nota sostenida 2 segundos o con una nota más aguda.</p>}
        </div>)}
      <details style={{ fontSize: 13, color: "#9a9aa0", lineHeight: 1.55 }}>
        <summary style={{ cursor: "pointer", color: "#c8c8d0" }}>Cómo se corrige y qué límites tiene</summary>
        <p style={{ margin: "8px 0 0" }}>Para <b>subir</b> una lengüeta se limpia o afina la <b>punta</b>; para <b>bajarla</b>, cerca de la <b>base</b>. Hacelo de a poco y volvé a medir: lo hace quien sabe afinar lengüetas (esto sólo dice hacia dónde y cuánto). 100 ¢ = un semitono; 1 Hz en el La4 son unos 4 ¢.</p>
        <p style={{ margin: "8px 0 0" }}>Las lengüetas se separan mirando los armónicos agudos de la nota (ahí la diferencia se multiplica): hace falta una nota sostenida unos 1,5 segundos y poco ruido. No se puede saber cuál es cuál si suenan a menos de ~0,3 Hz entre sí: en ese caso lo dice y no inventa. No se graba nada: el sonido sólo se analiza en el aparato.</p>
      </details>
    </div>
  );
}
