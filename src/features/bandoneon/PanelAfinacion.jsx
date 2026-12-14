// afinacion-1 / escucha-1 (10-dic-2026, Mauro): lo que se ve de «Mi bandoneón por micrófono»: la sección de Opciones y el panel de la calibración (el teclado de la canción queda a la vista
// con la tecla marcada, y la dirección del fuelle en el cartel grande). Las cuentas están en shared/bandoneon/afinacion.js, useCalibracion.js y useEscuchaCancion.js; acá sólo se dibuja.
import { useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { MedidorEscucha } from "./MedidorEscucha.jsx";

const NOM = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Lab", "La", "Sib", "Si"];
export const nombreMidi = (m) => NOM[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const cts = (c) => (Number.isFinite(c) ? (c > 0 ? "+" : "") + Math.round(c) + " ¢" : "");

/** calib-6 (14-dic-2026): cómo seguir si el bandoneón suena distinto, y borrar lo calibrado. `afin`/`setAfin`: useAfinacion. */
export function ModoAfinacion({ afin, setAfin, estilo }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  if (!Object.keys(afin.reg).length) return null;
  return (
    <div style={{ display: "grid", gap: 6 }}>
      <p style={{ ...etq, margin: 0 }}>Si tu bandoneón suena distinto</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-afin-modo="ajustar" aria-pressed={afin.modo === "ajustar"} onClick={() => setAfin({ ...afin, modo: "ajustar" }, "modo")} style={afin.modo === "ajustar" ? claro : boton}>Ajustar las canciones a mi bandoneón</button>
        <button data-afin-modo="ignorar" aria-pressed={afin.modo === "ignorar"} onClick={() => setAfin({ ...afin, modo: "ignorar" }, "modo")} style={afin.modo === "ignorar" ? claro : boton}>Ignorar la desafinación</button>
        <button data-afin-borrar="" onClick={() => setAfin({ reg: {}, modo: "ignorar" }, "borrar")} style={boton}>Borrar la calibración</button>
      </div>
    </div>);
}

/** La sección de Opciones. `esc`: lo que devuelve useEscuchaCancion. `g`: useCancion. `onCalibrar`: abre la pantalla «Calibrar mi bandoneón» (calib-6: es la ÚNICA calibración, tecla por tecla). */
export function SeccionEscucha({ g, esc, estilo, onCalibrar, onEditarFuelle, onMedir }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const n = Object.keys(g.afin.reg).length, on = g.prefs.escucha;
  const [reco, setReco] = useState(false);   // calib-6: al prender el micrófono sin calibrar, se recomienda calibrar primero
  const alternar = () => { if (!on && !n && !reco) { setReco(true); return; } setReco(false); g.setPref("escucha", !on); };
  return (
    <div data-escucha-seccion="" style={{ display: "grid", gap: 8, borderTop: "1px solid #2a2a2e", paddingTop: 10 }}>
      <p style={{ ...etq, margin: 0 }}>Mi bandoneón (micrófono)</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-escucha-toggle="" onClick={alternar} aria-pressed={on} style={on ? claro : boton}>🎤 {on ? "Escuchando mi bandoneón" : "Escuchar mi bandoneón"}</button>
        {onCalibrar && <button data-calibrar-abrir="" onClick={onCalibrar} style={n ? boton : claro}>🎛 Calibrar mi bandoneón</button>}
        {onMedir && <button data-medir-abrir="" onClick={onMedir} style={boton}>📏 Medir el retraso del micrófono{g.prefs.microMs ? ` (${g.prefs.microMs} ms)` : ""}</button>}
      </div>
      {reco && (
        <div data-recomendar="" role="status" style={{ display: "grid", gap: 8, border: "1px solid #6b5a1f", background: "#1b1408", borderRadius: 10, padding: "10px 12px" }}>
          <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5, color: "#f2d77a" }}>Antes de usar el micrófono conviene <b>calibrar tu bandoneón</b>, tecla por tecla: así la pantalla sabe qué suena cada una. Se hace una sola vez.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button data-reco="calibrar" onClick={onCalibrar} style={claro}>🎛 Calibrar ahora</button>
            <button data-reco="igual" onClick={() => { setReco(false); g.setPref("escucha", true); }} style={boton}>Escuchar igual, sin calibrar</button>
          </div>
        </div>)}
      <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.5 }}>
        {on ? "En Espera y Ritmo la canción avanza con lo que suena en tu bandoneón; la pantalla no suena ni se toca. Con la grabación 🎧 usá auriculares, si no el micrófono escucha la música." : "Con esto prendido, la canción avanza escuchando tu bandoneón por el micrófono (Espera y Ritmo)."}
        {" "}{n ? `Calibración guardada: ${n} teclas (también en tu cuenta: sólo las notas y los cents que detecta el micrófono, nunca audio).` : "Todavía no calibraste: conviene hacerlo una vez, sobre todo si tu bandoneón está desafinado."}
      </p>
      {on && <p style={{ margin: 0, fontSize: 12.5, color: esc.error ? "#ff8a80" : "#9fe0b0" }} role="status">{esc.error || (esc.lista ? `Oigo: ${esc.oyendo.length ? esc.oyendo.map((o) => nombreMidi(o.midi)).join(" · ") : "silencio"}` : "Abriendo el micrófono…")}</p>}
      {on && <MedidorEscucha estilo={estilo} />}
      <ModoAfinacion afin={g.afin} setAfin={g.setAfin} estilo={estilo} />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-editar-fuelle="" onClick={onEditarFuelle} style={boton}>✎ Editar el fuelle de esta canción{g.fijos ? " (con cambios)" : ""}</button>
      </div>
    </div>);
}

/** El panel de abajo mientras se calibra UNA tecla (abriendo y después cerrando). `c`: useCalibracion; `onCancelar`. Al terminar, la pantalla (CalibrarTab) toma `c.borrador`. */
export function PanelCalibracion({ c, estilo, onCancelar }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const caja = { position: "relative", zIndex: 8, padding: "10px 12px", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.96)", flexShrink: 0, display: "grid", gap: 8, fontFamily: UI_FONT };
  if (c.error) return <div style={caja} data-calibracion="error"><p role="alert" style={{ margin: 0, color: "#ff8a80", fontSize: 14 }}>{c.error}</p><div><button onClick={onCancelar} style={boton}>Cerrar</button></div></div>;
  const o = c.obj; if (!o) return null;
  return (
    <div style={caja} data-calibracion={c.fase}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <p style={{ ...etq, margin: 0, flex: 1 }}>{o.id} · {o.fuelle === "abre" ? "abriendo" : "cerrando"} · paso {c.i + 1} de {c.total}</p>
        <button onClick={c.retroceder} disabled={c.i === 0} style={{ ...boton, minHeight: 36, opacity: c.i === 0 ? 0.4 : 1 }}>◀ Anterior</button>
        <button onClick={c.saltear} style={{ ...boton, minHeight: 36 }}>Saltear ▶</button>
        <button onClick={onCancelar} style={{ ...boton, minHeight: 36 }} aria-label="Cancelar la calibración">✕</button>
      </div>
      <div role="progressbar" aria-valuemin={0} aria-valuemax={c.total} aria-valuenow={c.i} style={{ height: 6, borderRadius: 3, background: "#1b1b1e", overflow: "hidden" }}><div style={{ width: `${(c.i / Math.max(1, c.total)) * 100}%`, height: "100%", background: "#3ddc84" }} /></div>
      {(c.fase === "espera" || c.fase === "otra") && <MedidorEscucha estilo={estilo} sinControl />}
      {c.fase === "espera" && <p style={{ margin: 0, fontSize: 15 }}>Tocá en tu bandoneón la tecla <b style={{ color: "#ffd400" }}>iluminada</b>, {o.fuelle === "abre" ? "ABRIENDO" : "CERRANDO"} el fuelle: tiene que sonar <b>{nombreMidi(o.midi)}</b>. <span style={{ color: "#9a9aa0" }}>{c.oyendo ? `Oigo ${nombreMidi(c.oyendo.midi)}…` : "Esperando el sonido…"}</span></p>}
      {c.fase === "bien" && (
        <div style={{ display: "grid", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 16, color: "#3ddc84", fontWeight: 700 }}>✓ Sonó {nombreMidi(o.midi)}{c.visto && Number.isFinite(c.visto.cents) ? ` (${cts(c.visto.cents)})` : ""}, {o.fuelle === "abre" ? "abriendo" : "cerrando"}. Quedó anotada.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button data-seguir="" onClick={c.seguir} style={{ ...claro, minHeight: 48, fontSize: 16, flex: "1 1 160px" }}>Siguiente ▶</button>
            <button data-repetir="" onClick={c.reintentar} style={boton}>↺ Repetir esta tecla</button>
          </div>
          <span style={{ fontSize: 12, color: "#9a9aa0" }}>Se queda acá hasta que toques «Siguiente», así tenés tiempo de cambiar el fuelle.</span>
        </div>)}
      {c.fase === "otra" && c.visto && (
        <div style={{ display: "grid", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 15 }}>Escuché <b style={{ color: "#ffd400" }}>{nombreMidi(c.visto.midi)}</b>{Number.isFinite(c.visto.cents) ? ` (${cts(c.visto.cents)})` : ""}, pero esta tecla tendría que sonar <b>{nombreMidi(o.midi)}</b>. ¿Tocaste la tecla iluminada?{Math.abs(c.visto.midi - o.midi) > 12 && <span style={{ color: "#ffd400" }}> Es una diferencia muy grande ({Math.abs(c.visto.midi - o.midi)} semitonos): si tu bandoneón suena así en esa tecla, registrala; queda anotado lo que suena de verdad.</span>}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button data-otra="registrar" onClick={c.registrarAsi} style={claro}>Sí: mi tecla suena {nombreMidi(c.visto.midi)}, registrarla</button>
            <button data-otra="reintentar" onClick={c.reintentar} style={boton}>No, probar de nuevo</button>
            <button data-otra="saltear" onClick={c.saltear} style={boton}>Saltear esta tecla</button>
          </div>
        </div>)}
    </div>);
}

/** calib-6 (14-dic-2026, Mauro: «una ventana que permita identificar en la pantalla la tecla que se está tocando en tiempo real»): lo que el micrófono oye ahora y qué tecla es.
 *  `oido`: {midi, cents} o null; `teclas`: [{id, fuelle}] las que suenan esa nota (las mismas que el teclado ilumina en celeste). */
export function VentanaTecla({ oido, teclas, estilo }) {
  const { etq } = estilo;
  return (
    <div data-ventana="" role="status" aria-live="polite" style={{ display: "grid", gap: 4, border: "1px solid #1f5c63", background: "#0b1a1c", borderRadius: 12, padding: "10px 12px" }}>
      <p style={{ ...etq, margin: 0, color: "#4dd0e1" }}>Lo que suena ahora</p>
      {!oido ? <p data-ventana-texto="" style={{ margin: 0, fontSize: 15, color: "#9a9aa0" }}>Tocá una tecla de tu bandoneón y mirá cuál se ilumina…</p>
        : (
          <p data-ventana-texto="" style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#ececec", lineHeight: 1.35 }}>
            <span style={{ color: "#4dd0e1" }}>{nombreMidi(oido.midi)}</span>{Number.isFinite(oido.cents) ? <span style={{ fontSize: 13, fontWeight: 500, color: "#9a9aa0" }}> {cts(oido.cents)}</span> : null}
            {" → "}{teclas.length ? teclas.slice(0, 4).map((t) => `tecla ${t.id} ${t.fuelle === "abre" ? "abriendo" : "cerrando"}`).join(" · ") : <span style={{ fontWeight: 500, color: "#ffcc80" }}>ninguna tecla de esta mano suena así</span>}
          </p>)}
    </div>);
}
