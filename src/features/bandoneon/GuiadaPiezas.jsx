// Las piezas visuales de la Práctica guiada: la tecla que se ilumina, el menú de series y el resumen del final.
// Lo que se ilumina y cuándo avanza lo decide `useGuiada.js` (y, abajo de él, `shared/bandoneon/guiada.js`); acá sólo se dibuja.

import { useState } from "react";
import { LAT } from "../../shared/teoria/notas.js";
import { nc } from "../../shared/teoria/color.js";
import { UI_FONT } from "../../shared/ui/tema.js";
import { BTN_SIZE } from "../../shared/bandoneon/layouts.js";
import { GRUPOS } from "../../shared/bandoneon/guiada-series.js";
import { dedosATexto, leerDedos } from "../../shared/canciones/texto.js";
import { octDe } from "./EjecucionPiezas.jsx";

const nombre = (lat) => lat.charAt(0) + lat.slice(1).toLowerCase();
const base = { position: "absolute", pointerEvents: "auto", cursor: "pointer", touchAction: "none", userSelect: "none", WebkitUserSelect: "none", WebkitTouchCallout: "none" };
const COL_PIDE = "#ffd400", COL_HECHA = "#3ddc84", COL_MAL = "#ff4d4d", COL_OYE = "#4dd0e1";

// Los latidos de la tecla que se pide (se apagan con «reducir movimiento»)
export const ESTILO_GUIADA = `
@keyframes guiadaLatido { 0%,100% { box-shadow: 0 0 14px 2px rgba(255,212,0,.55), 0 0 0 3px rgba(255,212,0,.35); } 50% { box-shadow: 0 0 30px 8px rgba(255,212,0,.9), 0 0 0 5px rgba(255,212,0,.6); } }
@media (prefers-reduced-motion: reduce) { .guiada-pide { animation: none !important; } }`;

// ── Una tecla. estado: "pide" (es la que hay que tocar) · "hecha" (ya tocada, en un acorde) · "previa" (la del paso anterior) · "mal" (se tocó la que no era) · "oye" (calib-2: la que el micrófono
//    cree que suena, al calibrar o probar el teclado) · "" (apagada) ──
export function TeclaGuiada({ it, fuelle, estado, nota, nombres, abajo, arriba, extra }) {
  const { b, x, y } = it;
  const lat = fuelle === "abre" ? b.abre : b.cierra, oct = octDe(b, fuelle), col = nc(LAT[lat] || lat);
  const d = BTN_SIZE + extra, pide = estado === "pide", hecha = estado === "hecha", mal = estado === "mal", previa = estado === "previa", oye = estado === "oye";
  const borde = pide ? COL_PIDE : oye ? COL_OYE : hecha ? COL_HECHA : mal ? COL_MAL : previa ? "#ffffff88" : col + "55";
  const fondo = pide || oye ? `radial-gradient(circle at 36% 30%,${col}ff,${col}dd 60%,${col}aa)`
    : hecha ? `radial-gradient(circle at 36% 30%,${COL_HECHA}ee,${COL_HECHA}88)`
    : mal ? `radial-gradient(circle at 36% 30%,${COL_MAL}ee,${COL_MAL}88)`
    : `radial-gradient(circle at 36% 30%,${col}33,${col}14 60%,#0000)`;
  const sueltaTodo = { onPointerUp: () => arriba(b.id), onPointerCancel: () => arriba(b.id), onPointerLeave: () => arriba(b.id), onContextMenu: (e) => e.preventDefault() };
  return (
    <div data-btn={b.id} data-estado={estado || undefined} className={pide ? "guiada-pide" : undefined}
      onPointerDown={(e) => { e.preventDefault(); abajo(b, lat, oct, e.timeStamp); }} {...sueltaTodo}
      style={{ ...base, left: x - extra / 2, top: y - extra / 2, width: d, height: d, borderRadius: "50%", boxSizing: "border-box",
        display: "flex", alignItems: "center", justifyContent: "center", background: fondo, border: `${pide || oye ? 4 : 2.5}px solid ${borde}`,
        boxShadow: pide ? undefined : oye ? `0 0 22px 6px ${COL_OYE}cc, 0 0 0 3px ${COL_OYE}88` : hecha ? `0 0 14px ${COL_HECHA}aa` : "0 2px 6px rgba(0,0,0,.7)",
        animation: pide ? "guiadaLatido 1.1s ease-in-out infinite" : "none", zIndex: pide ? 10 : oye ? 9 : hecha || mal ? 6 : 1, transition: "background .12s, border-color .12s" }}>
      {/* El grado (o lo que pide el ejercicio) va grande encima; la nota con su octava, chica. Apagada, sólo se ve el nombre si se lo pidió. */}
      {(pide || hecha || oye) && nota ? (
        <span style={{ display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1, pointerEvents: "none", fontFamily: UI_FONT, color: "#fff", textShadow: "0 1px 4px rgba(0,0,0,.95)" }}>
          {nota.rot !== "" && <span style={{ fontSize: String(nota.rot).length > 2 ? 14 : 20, fontWeight: 900 }}>{nota.rot}</span>}
          <span style={{ fontSize: 10, fontWeight: 700, opacity: .95, marginTop: 1 }}>{nota.sub}</span>
        </span>
      ) : nombres ? (
        <span style={{ display: "flex", alignItems: "baseline", gap: 1, pointerEvents: "none", fontFamily: "'Courier New',monospace", color: "#ffffffaa", textShadow: "0 1px 3px #000" }}>
          <span style={{ fontSize: lat.length > 2 ? 9 : 11, fontWeight: 800 }}>{nombre(lat)}</span><span style={{ fontSize: 10, fontWeight: 800 }}>{oct}</span>
        </span>
      ) : null}
      {pide && nota && nota.dedo ? <span aria-label={`dedo ${nota.dedo}`} style={{ position: "absolute", right: -4, top: -4, minWidth: 18, height: 18, borderRadius: 9, background: "#101012", color: COL_PIDE, border: `1.5px solid ${COL_PIDE}`, fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: UI_FONT, pointerEvents: "none" }}>{nota.dedo}</span> : null}
    </div>
  );
}

// ── El menú de series: agrupadas, con la que está en uso marcada ──
export function MenuSeries({ series, actual, onElegir, onCerrar, estilo }) {
  const grupos = GRUPOS.map(([g, t]) => [g, t, series.filter((s) => s.grupo === g)]).filter((x) => x[2].length);
  return (
    <div role="dialog" aria-label="Elegir una serie de ejercicios" style={{ position: "absolute", top: 58, left: 12, zIndex: 8, boxSizing: "border-box", width: 440, maxWidth: "calc(100vw - 24px)", maxHeight: "calc(100% - 140px)", overflowY: "auto", touchAction: "pan-y",
      background: "#101012", border: "1px solid #2a2a2e", borderRadius: 14, padding: 12, boxShadow: "0 18px 40px rgba(0,0,0,.7)" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
        <p style={{ ...estilo.etq, flex: 1, margin: 0 }}>¿Qué querés practicar?</p>
        <button onClick={onCerrar} style={{ ...estilo.boton, minHeight: 36, minWidth: 36, padding: 0 }} aria-label="Cerrar">✕</button>
      </div>
      {grupos.map(([g, t, lista]) => (
        <div key={g} style={{ marginTop: 10 }}>
          <p style={{ ...estilo.etq, margin: "0 0 4px" }}>{t}</p>
          {lista.map((s) => (
            <button key={s.id} onClick={() => onElegir(s.id)} aria-pressed={s.id === actual}
              style={{ display: "block", width: "100%", textAlign: "left", fontFamily: UI_FONT, padding: "9px 12px", minHeight: 44, marginBottom: 4, borderRadius: 10, cursor: "pointer",
                border: "1px solid " + (s.id === actual ? "#ececec" : "#2a2a2e"), background: s.id === actual ? "#ececec" : "#161618", color: s.id === actual ? "#101012" : "#d6d6da" }}>
              <span style={{ display: "block", fontSize: 14, fontWeight: 700 }}>{s.titulo}</span>
              <span style={{ display: "block", fontSize: 12, opacity: .75, marginTop: 2 }}>{s.desc}</span>
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

// ── El cierre de un ejercicio: cuántos pasos, cuántos errores y cuánto tardó ──
const reloj = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export { reloj };
export function Resumen({ ej, st, seg, hayOtro, onOtro, onRepetir, onVolver, estilo }) {
  const total = ej.pasos.length, tocados = total + st.errores;
  const limpio = st.errores === 0;
  return (
    <div role="status" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 9, boxSizing: "border-box", width: 380, maxWidth: "calc(100vw - 32px)", textAlign: "center",
      background: "#101012ee", border: `2px solid ${limpio ? COL_HECHA : COL_PIDE}`, borderRadius: 18, padding: "20px 18px", boxShadow: "0 22px 50px rgba(0,0,0,.8)" }}>
      <p style={{ fontSize: 34, margin: 0 }}>{limpio ? "🌟" : "👏"}</p>
      <p style={{ fontSize: 20, fontWeight: 800, margin: "6px 0 2px", fontFamily: UI_FONT }}>{limpio ? "¡Sin un solo error!" : "¡Terminaste!"}</p>
      <p style={{ fontSize: 14, color: "#b8b8be", margin: "0 0 14px", fontFamily: UI_FONT }}>{ej.titulo}<br />{total} pasos en {reloj(seg)} · {st.errores === 0 ? "ningún error" : st.errores === 1 ? "1 error" : `${st.errores} errores`}{limpio ? "" : ` (de ${tocados} toques)`}</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={onRepetir} style={estilo.boton}>↺ Repetir</button>
        {hayOtro && !onVolver && <button onClick={onOtro} style={{ ...estilo.boton, background: "#ececec", color: "#101012" }}>Siguiente ejercicio ▶</button>}
        {onVolver && <button onClick={onVolver} style={{ ...estilo.boton, background: "#ececec", color: "#101012" }}>✓ Volver a mis tareas</button>}
      </div>
    </div>
  );
}

// ── Los dedos de un ejercicio (sólo el administrador): un dedo por paso, «-» si el paso no lleva ──
export function PanelDedos({ ej, dedosHoy, onGuardar, onCerrar, estilo }) {
  const [texto, setTexto] = useState(dedosATexto(dedosHoy)), [estado, setEstado] = useState("");
  const { dedos, malos } = leerDedos(texto), pasos = ej.pasos.length;
  const guardar = async (t) => { setEstado("guardando"); try { await onGuardar(t); setEstado("ok"); } catch (e) { setEstado(e && e.code === "permission-denied" ? "La base no lo permitió (reglas v5 sin publicar)." : "No se pudo guardar."); } };
  return (
    <div role="dialog" aria-label="Dedos del ejercicio" style={{ position: "absolute", top: 58, right: 12, zIndex: 8, boxSizing: "border-box", width: 460, maxWidth: "calc(100vw - 24px)", background: "#101012", border: "1px solid #2a2a2e", borderRadius: 14, padding: 14, boxShadow: "0 18px 40px rgba(0,0,0,.7)" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
        <p style={{ ...estilo.etq, flex: 1, margin: 0 }}>Dedos de «{ej.titulo}»</p>
        <button onClick={onCerrar} style={{ ...estilo.boton, minHeight: 36, minWidth: 36, padding: 0 }} aria-label="Cerrar">✕</button>
      </div>
      <p style={{ fontFamily: UI_FONT, fontSize: 12.5, color: "#9a9aa0", margin: "0 0 8px", lineHeight: 1.5 }}>Un dedo (1 a 5) por cada paso, en orden y separados por espacios; «-» si ese paso no lleva (por ejemplo, un acorde). Este ejercicio tiene {pasos} pasos.</p>
      <textarea aria-label="Dedos" value={texto} onChange={(e) => { setTexto(e.target.value); setEstado(""); }} spellCheck={false}
        style={{ width: "100%", boxSizing: "border-box", minHeight: 76, padding: 9, borderRadius: 8, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 15, fontFamily: "'Courier New',monospace" }} />
      <p role="status" style={{ fontFamily: UI_FONT, fontSize: 12.5, margin: "6px 0 10px", color: malos.length || dedos.length > pasos ? "#e08a84" : "#9a9aa0" }}>
        {malos.length ? `No se entiende: ${malos.slice(0, 4).join(", ")}.` : dedos.length > pasos ? `Sobran ${dedos.length - pasos}.` : `${dedos.filter(Boolean).length} dedos puestos de ${pasos} pasos.`}{estado === "ok" ? " ✓ Guardado." : estado && estado !== "guardando" ? " " + estado : ""}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button onClick={() => guardar(texto)} disabled={!!malos.length || dedos.length > pasos || estado === "guardando"} style={{ ...estilo.boton, background: "#ececec", color: "#101012", opacity: malos.length || dedos.length > pasos ? .4 : 1 }}>Guardar</button>
        <button onClick={() => { setTexto(""); guardar(""); }} style={estilo.boton}>Quitar los dedos</button>
      </div>
    </div>
  );
}
