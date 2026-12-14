// afinacion-1 / escucha-1 (10-dic-2026, Mauro): lo que se ve de «Mi bandoneón por micrófono»: la sección de Opciones y el panel de la calibración (el teclado de la canción queda a la vista
// con la tecla marcada, y la dirección del fuelle en el cartel grande). Las cuentas están en shared/bandoneon/afinacion.js, useCalibracion.js y useEscuchaCancion.js; acá sólo se dibuja.
import { UI_FONT } from "../../shared/ui/tema.js";
import { UMBRAL_CENTS } from "../../shared/bandoneon/afinacion.js";
import { MedidorEscucha } from "./MedidorEscucha.jsx";

const NOM = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Lab", "La", "Sib", "Si"];
export const nombreMidi = (m) => NOM[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const cts = (c) => (Number.isFinite(c) ? (c > 0 ? "+" : "") + Math.round(c) + " ¢" : "");

/** La sección de Opciones. `esc`: lo que devuelve useEscuchaCancion. `g`: useCancion. */
export function SeccionEscucha({ g, esc, estilo, onCalibrar, onEditarFuelle, onMedir, onProbar, onRegistrar }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const n = Object.keys(g.afin.reg).length, on = g.prefs.escucha;
  return (
    <div data-escucha-seccion="" style={{ display: "grid", gap: 8, borderTop: "1px solid #2a2a2e", paddingTop: 10 }}>
      <p style={{ ...etq, margin: 0 }}>Mi bandoneón (micrófono)</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-escucha-toggle="" onClick={() => g.setPref("escucha", !on)} aria-pressed={on} style={on ? claro : boton}>🎤 {on ? "Escuchando mi bandoneón" : "Escuchar mi bandoneón"}</button>
        <button data-calibrar="cancion" onClick={() => onCalibrar("cancion")} style={boton}>🎛 Calibrar las teclas de esta canción</button>
        <button data-calibrar="todo" onClick={() => onCalibrar("todo")} style={boton}>🎛 Calibrar toda la mano</button>
        {onRegistrar && <button data-registrar-abrir="" onClick={onRegistrar} style={boton}>🎚 Registrar la afinación de mis teclas (una por una)</button>}
        {onProbar && <button data-probar-abrir="" onClick={onProbar} style={boton}>🎹 Probar el teclado (ver qué tecla se ilumina)</button>}
        {onMedir && <button data-medir-abrir="" onClick={onMedir} style={boton}>📏 Medir el retraso del micrófono{g.prefs.microMs ? ` (${g.prefs.microMs} ms)` : ""}</button>}
      </div>
      <p style={{ fontSize: 12, color: "#9a9aa0", margin: 0, lineHeight: 1.5 }}>
        {on ? "En Espera y Ritmo la canción avanza con lo que suena en tu bandoneón; la pantalla no suena ni se toca. Con la grabación 🎧 usá auriculares, si no el micrófono escucha la música." : "Con esto prendido, la canción avanza escuchando tu bandoneón por el micrófono (Espera y Ritmo)."}
        {" "}{n ? `Calibración guardada: ${n} teclas (también en tu cuenta: sólo las notas y los cents que detecta el micrófono, nunca audio).` : "Todavía no calibraste: conviene hacerlo una vez, sobre todo si tu bandoneón está desafinado."}
      </p>
      {on && <p style={{ margin: 0, fontSize: 12.5, color: esc.error ? "#ff8a80" : "#9fe0b0" }} role="status">{esc.error || (esc.lista ? `Oigo: ${esc.oyendo.length ? esc.oyendo.map((o) => nombreMidi(o.midi)).join(" · ") : "silencio"}` : "Abriendo el micrófono…")}</p>}
      {on && <MedidorEscucha estilo={estilo} />}
      {n > 0 && (
        <div style={{ display: "grid", gap: 6 }}>
          <p style={{ ...etq, margin: 0 }}>Si tu bandoneón suena distinto</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button data-afin-modo="ajustar" aria-pressed={g.afin.modo === "ajustar"} onClick={() => g.setAfin({ ...g.afin, modo: "ajustar" }, "modo")} style={g.afin.modo === "ajustar" ? claro : boton}>Ajustar las canciones a mi bandoneón</button>
            <button data-afin-modo="ignorar" aria-pressed={g.afin.modo === "ignorar"} onClick={() => g.setAfin({ ...g.afin, modo: "ignorar" }, "modo")} style={g.afin.modo === "ignorar" ? claro : boton}>Ignorar la desafinación</button>
            <button data-afin-borrar="" onClick={() => g.setAfin({ reg: {}, modo: "ignorar" }, "borrar")} style={boton}>Borrar la calibración</button>
          </div>
        </div>)}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-editar-fuelle="" onClick={onEditarFuelle} style={boton}>✎ Editar el fuelle de esta canción{g.fijos ? " (con cambios)" : ""}</button>
      </div>
    </div>);
}

/** El panel de abajo mientras se calibra. `c`: useCalibracion. `onFin(registro, modo|null)`: se guardó (modo: "ajustar" | "ignorar"); `onCancelar`. */
export function PanelCalibracion({ c, estilo, onFin, onCancelar }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const caja = { position: "relative", zIndex: 8, padding: "10px 12px", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.96)", flexShrink: 0, display: "grid", gap: 8, fontFamily: UI_FONT };
  if (c.error) return <div style={caja} data-calibracion="error"><p role="alert" style={{ margin: 0, color: "#ff8a80", fontSize: 14 }}>{c.error}</p><div><button onClick={onCancelar} style={boton}>Cerrar</button></div></div>;
  if (c.fase === "fin") {
    const r = c.resumen, afinado = r && r.afinado;
    return (
      <div style={caja} data-calibracion="fin">
        <p style={{ ...etq, margin: 0 }}>Calibración terminada</p>
        {afinado
          ? <p style={{ margin: 0, fontSize: 15 }}>✅ Tu bandoneón está afinado ({r.registradas} de {r.total} teclas registradas{Math.abs(r.general) >= 5 ? `, a ${cts(r.general)} del diapasón` : ""}). Ya podés practicar escuchándolo.</p>
          : (
            <div style={{ display: "grid", gap: 6, fontSize: 14, lineHeight: 1.5 }}>
              <p style={{ margin: 0, color: "#e0b14a", fontWeight: 700 }}>⚠ Tu bandoneón está desafinado.</p>
              {r.otras.length > 0 && <p style={{ margin: 0 }}>{r.otras.length} {r.otras.length === 1 ? "tecla suena" : "teclas suenan"} otra nota que la de la partitura{r.otras.length <= 4 ? ": " + r.otras.map((o) => `${nombreMidi(o.midi)} → ${nombreMidi(c.borrador[o.clave].midi)}`).join(", ") : ""}.</p>}
              {r.flojas.length > 0 && <p style={{ margin: 0 }}>{r.flojas.length} {r.flojas.length === 1 ? "tecla se aparta" : "teclas se apartan"} más de {UMBRAL_CENTS} ¢ de la afinación general de tu bandoneón ({cts(r.general)}).</p>}
              {Math.abs(r.general) > UMBRAL_CENTS && <p style={{ margin: 0 }}>Todo el instrumento suena {r.general > 0 ? "alto" : "bajo"}: {cts(r.general)} respecto de La = 440 Hz.</p>}
              <p style={{ margin: 0, color: "#b8b8be" }}>¿Cómo seguimos?</p>
            </div>)}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {afinado
            ? <button data-fin="seguir" onClick={() => onFin(c.borrador, "ignorar")} style={claro}>Seguir</button>
            : <>
              <button data-fin="ajustar" onClick={() => onFin(c.borrador, "ajustar")} style={claro} title="Para un bandoneón desafinado a propósito: las canciones se arman con lo que suena cada tecla">Ajustar las canciones a mi bandoneón</button>
              <button data-fin="ignorar" onClick={() => onFin(c.borrador, "ignorar")} style={boton} title="Es una falla del instrumento: las melodías no cambian y la escucha acepta tu tecla aunque suene distinta (provisorio)">Ignorar la desafinación y seguir</button>
            </>}
          <button onClick={onCancelar} style={boton}>Descartar</button>
        </div>
      </div>);
  }
  const o = c.obj; if (!o) return null;
  return (
    <div style={caja} data-calibracion={c.fase}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <p style={{ ...etq, margin: 0, flex: 1 }}>Calibrar mi bandoneón · tecla {c.i + 1} de {c.total}</p>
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

/** calib-2 (14-dic-2026): el panel de abajo mientras se PRUEBA el teclado. `p`: useProbarTeclado; `fuelle`; `oyeIds`: las teclas que se iluminan con lo que se oye.
 *  `onFuelle(f)`, `onGuardar(registro)`, `onCancelar`. Si se ilumina otra, se toca en la pantalla la tecla que se está tocando (eso hace `p.corregir`). */
export function PanelProbar({ p, fuelle, oyeIds, aviso, estilo, onFuelle, onGuardar, onCancelar }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const caja = { position: "relative", zIndex: 8, padding: "10px 12px", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.96)", flexShrink: 0, display: "grid", gap: 8, fontFamily: UI_FONT };
  if (p.error) return <div style={caja} data-probar="error"><p role="alert" style={{ margin: 0, color: "#ff8a80", fontSize: 14 }}>{p.error}</p><div><button onClick={onCancelar} style={boton}>Cerrar</button></div></div>;
  const n = p.hechas.length, ult = n ? p.hechas[n - 1] : null, o = p.oyendo;
  return (
    <div style={caja} data-probar="">
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <p style={{ ...etq, margin: 0, flex: 1 }}>Probar el teclado</p>
        {["abre", "cierra"].map((f) => <button key={f} data-probar-fuelle={f} aria-pressed={fuelle === f} onClick={() => onFuelle(f)} style={{ ...(fuelle === f ? claro : boton), minHeight: 36 }}>{f === "abre" ? "⟵ Abriendo" : "Cerrando ⟶"}</button>)}
        <button onClick={onCancelar} style={{ ...boton, minHeight: 36 }} aria-label="Cerrar la prueba del teclado">✕</button>
      </div>
      <MedidorEscucha estilo={estilo} sinControl />
      <p role="status" data-probar-estado="" style={{ margin: 0, fontSize: 15 }}>
        {o ? (oyeIds.length ? <>Oigo <b style={{ color: "#4dd0e1" }}>{nombreMidi(o.midi)}</b>{Number.isFinite(o.cents) ? ` (${cts(o.cents)})` : ""}: se ilumina en celeste. ¿Es la que estás tocando?</>
          : <>Oigo <b style={{ color: "#4dd0e1" }}>{nombreMidi(o.midi)}</b>, pero ninguna tecla de esta mano suena así {fuelle === "abre" ? "abriendo" : "cerrando"}: tocá en la pantalla la que estás tocando.</>)
          : <>Tocá cualquier tecla de tu bandoneón, {fuelle === "abre" ? "ABRIENDO" : "CERRANDO"} el fuelle, y mirá cuál se ilumina.</>}
      </p>
      <p style={{ margin: 0, fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.5 }}>Si se ilumina otra, tocá <b>en la pantalla</b> la tecla que estás tocando (mientras suena o enseguida): queda corregida.</p>
      {aviso && <p role="alert" style={{ margin: 0, fontSize: 13.5, color: aviso.mal ? "#ffcc80" : "#3ddc84" }} data-probar-aviso="">{aviso.texto}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-probar-guardar="" onClick={() => onGuardar(p.borrador)} disabled={!n} style={{ ...claro, opacity: n ? 1 : 0.4 }}>Guardar{n ? ` (${n} ${n === 1 ? "corrección" : "correcciones"})` : ""}</button>
        {ult && <button data-probar-deshacer="" onClick={p.deshacer} style={boton}>Deshacer la última</button>}
        <button onClick={onCancelar} style={boton}>{n ? "Descartar" : "Listo"}</button>
      </div>
    </div>);
}

/** registrar-1 (14-dic-2026, Mauro: «un botón… que me permita cargar la afinación de cada una de mis teclas… que yo haga un clic en la pantalla en el cambio de cada una de las teclas y registre abriendo y luego cerrando»):
 *  el panel mientras se elige qué tecla registrar. Al tocar una en la pantalla empieza la calibración de ESA tecla (abriendo y después cerrando, con useCalibracion). */
export function PanelRegistrar({ n, total, estilo, onGuardar, onCancelar }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const caja = { position: "relative", zIndex: 8, padding: "10px 12px", borderTop: "1px solid #1f1f22", background: "rgba(10,10,11,.96)", flexShrink: 0, display: "grid", gap: 8, fontFamily: UI_FONT };
  return (
    <div style={caja} data-registrar="">
      <p style={{ ...etq, margin: 0 }}>Registrar la afinación de mis teclas · {n} de {total} listas</p>
      <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>Tocá <b>en la pantalla</b> la tecla que vas a registrar. Después tocala en tu bandoneón <b>abriendo</b> y, cuando lo pida, <b>cerrando</b>. Al terminar, tocá la siguiente.</p>
      <p style={{ margin: 0, fontSize: 12.5, color: "#9a9aa0" }}>Verde: ya tiene abriendo y cerrando · borde claro: sólo una de las dos. Los botones que ya registraste se pueden volver a tocar para repetirlos. Es la mano de la canción que tenés abierta.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button data-registrar-guardar="" onClick={onGuardar} style={claro}>Guardar lo registrado</button>
        <button onClick={onCancelar} style={boton}>Descartar</button>
      </div>
    </div>);
}
