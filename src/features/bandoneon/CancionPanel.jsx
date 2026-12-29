// CancionPanel-1 (29-dic-2026, mandos-3, Mauro: «los botones que aparecen para la configuración de la canción son poco intuitivos y están organizados un poco extraño»; «se tiene que poder
// elegir fácilmente el fuelle automático y el abriendo y cerrando»). Con la canción quieta, UN panel con lo que se elige en cada práctica: cómo, con qué mano, el fuelle, qué toco, la velocidad
// y Empezar. Lo de vez en cuando vive en «Ajustes» (Hoja de CancionMandos.jsx). Sonando no hay panel: queda el teclado. No decide nada: lo dicen useCancion.js y PracticaCancionTab.jsx.
import { TONO, UI_FONT } from "../../shared/ui/tema.js";
import { COL_ABRE, COL_CIERRA } from "./CambioFuelle.jsx";
import { ElegirCompases, RetomarCompases, nombreTramo } from "./CancionCompases.jsx";
import { QueMano } from "./DosManos.jsx";
import { Tomas } from "./Grabarme.jsx";

export const MODOS = [["ver", "👂 Ver"], ["espera", "⏸ Espera"], ["ritmo", "🎯 Ritmo"]];
const AYUDA = { ver: "Mirá cómo baja cada nota y escuchala.", espera: "Se frena en cada nota hasta que toques el botón iluminado.", ritmo: "Tocá cada botón cuando la barra llegue a él y se encienda." };
const fila = { width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 46, padding: "2px 0", fontFamily: UI_FONT, fontSize: 15.5, fontWeight: 600, color: TONO.texto, textAlign: "left", background: "none", border: 0, borderTop: `1px solid ${TONO.linea}` };
const nota = { margin: 0, fontFamily: UI_FONT, fontSize: 12.5, color: TONO.suave, lineHeight: 1.45 };

/** Un renglón que abre otra cosa: el nombre a la izquierda y cómo está ahora a la derecha. */
export const Renglon = ({ titulo, valor = "", ...resto }) => (
  <button type="button" {...resto} style={{ ...fila, cursor: "pointer" }}><span>{titulo}</span><span style={{ color: TONO.suave, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{valor ? <span>{valor}</span> : null} <span aria-hidden="true">›</span></span></button>
);
/** Un renglón que se prende o se apaga. */
export const Interruptor = ({ titulo, si, debajo = "", ...resto }) => (
  <button type="button" aria-pressed={si} {...resto} style={{ ...fila, cursor: "pointer" }}>
    <span><span>{titulo}</span>{debajo && <span style={{ ...nota, display: "block", fontWeight: 400 }}>{debajo}</span>}</span>
    <span aria-hidden="true" style={{ position: "relative", flexShrink: 0, width: 46, height: 28, borderRadius: 14, background: si ? TONO.acento : "#3a3a40", transition: "background .15s" }}><span style={{ position: "absolute", top: 3, left: si ? 21 : 3, width: 22, height: 22, borderRadius: 11, background: "#fff", transition: "left .15s" }} /></span>
  </button>
);
/** Opciones una al lado de la otra: una sola elegida. `lista`: [valor, texto, atributos?, color?] */
function Tira({ nombre, valor, lista, onElegir, dato, ...resto }) {
  return (
    <div role="radiogroup" aria-label={nombre} {...resto} style={{ display: "grid", gridTemplateColumns: `repeat(${lista.length}, 1fr)`, gap: 4, padding: 4, borderRadius: 14, background: TONO.fondo, border: "1px solid #333338" }}>
      {lista.map(([v, t, mas = {}, color = "#ececec"]) => <button key={v} type="button" role="radio" aria-checked={valor === v} {...{ [dato]: v }} {...mas} onClick={() => onElegir(v)}
        style={{ minHeight: 46, padding: "0 4px", border: 0, borderRadius: 10, cursor: mas.disabled ? "not-allowed" : "pointer", opacity: mas.disabled ? 0.35 : 1, fontFamily: UI_FONT, fontSize: 14, fontWeight: 700, background: valor === v ? color : "transparent", color: valor === v ? "#101012" : "#c4c4ca" }}>{t}</button>)}
    </div>
  );
}

/** Las tres maneras de usar el fuelle, a un toque. La que esta mano no puede tocar entera queda apagada y dice por qué. */
export function FuelleTres({ g, onElegir }) {
  const no = ["abre", "cierra"].filter((v) => g.faltaFuelle[v] > 0), at = (v) => ({ disabled: g.faltaFuelle[v] > 0 });
  return (<>
    <Tira nombre="Fuelle" data-fuelle-modo="" dato="data-fuelle-solo" valor={g.fuelleModo} onElegir={onElegir}
      lista={[["abre", "⟵ Abriendo", at("abre"), COL_ABRE], ["auto", "Automático"], ["cierra", "Cerrando ⟶", at("cierra"), COL_CIERRA]]} />
    {no.length > 0 && <p style={nota}>{no.length === 2 ? "Con esta mano, esta canción necesita abrir y cerrar." : no[0] === "abre" ? "Sólo abriendo no se puede: a esta mano le faltan notas." : "Sólo cerrando no se puede: a esta mano le faltan notas."}</p>}
  </>);
}

/** Qué se toca ahora, dicho corto. */
export const queToco = (g) => (g.repite ? nombreTramo(g.repite).replace(/^c/, "C") : g.iParte >= 0 && g.partes[g.iParte] ? g.partes[g.iParte].nombre : "Toda la canción");

export function PanelPractica({ g, gr, boton, claro, ancha, conGrab, onGrab, onFuelle, onQue, onPlay, puedeGrabar, plegado, setPlegado }) {
  const { prefs, setPref, fase } = g;
  if (fase !== "listo" && fase !== "pausa") return null;
  const redondo = { ...boton, padding: 0, minWidth: 46, minHeight: 46, borderRadius: 23, fontSize: 21 };
  return (
    <div data-panel={plegado ? "plegado" : "abierto"} style={{ position: "absolute", zIndex: 8, boxSizing: "border-box", touchAction: "pan-y", background: "rgba(20,20,22,.97)", border: "1px solid #333338", boxShadow: "0 -10px 40px rgba(0,0,0,.55)", overflowY: "auto", overscrollBehavior: "contain", padding: "6px 16px 0", display: "grid", gap: 9,
      ...(ancha ? { right: 16, bottom: 16, width: 400, borderRadius: 22, maxHeight: "calc(100% - 92px)" } : { left: 0, right: 0, bottom: 0, borderRadius: "22px 22px 0 0", maxHeight: "calc(100% - 122px)" }) }}>
      <button type="button" data-plegar="" aria-expanded={!plegado} onClick={() => setPlegado(!plegado)} style={{ border: 0, background: "none", color: TONO.suave, fontFamily: UI_FONT, fontSize: 13, fontWeight: 600, minHeight: 34, cursor: "pointer" }}><span aria-hidden="true">{plegado ? "▴" : "▾"}</span> <span>{plegado ? "Elegir cómo practicar" : "Ver el teclado"}</span></button>
      {!plegado && <>
        <Tira nombre="Modo" dato="data-modo-cancion" valor={prefs.modo} lista={MODOS} onElegir={(m) => setPref("modo", m)} />
        <p style={{ ...nota, textAlign: "center" }}>{AYUDA[prefs.modo]}</p>
        {g.dos && <QueMano g={g} boton={boton} claro={claro} />}
        <FuelleTres g={g} onElegir={onFuelle} />
        <div>
          <Renglon data-que-toco="" titulo="Qué toco" valor={queToco(g)} onClick={onQue} />
          {g.costaron.length > 0 && !g.repite && fase === "listo" && <div style={{ padding: "2px 0 8px" }}><RetomarCompases g={g} boton={boton} /></div>}
          <div role="group" aria-label="Velocidad" style={fila}><span>Velocidad</span>
            <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button type="button" onClick={() => g.cambiarVel(-0.05)} style={redondo} aria-label="Más despacio">−</button>
              <span style={{ minWidth: 58, textAlign: "center", fontSize: 17, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{`${Math.round(prefs.vel * 100)} %`}</span>
              <button type="button" onClick={() => g.cambiarVel(0.05)} style={redondo} aria-label="Más rápido">+</button>
            </span></div>
          {prefs.modo === "ritmo" && <Interruptor titulo="Subir la velocidad sola" debajo="Si la vuelta salió bien." si={prefs.autoVel} onClick={() => setPref("autoVel", !prefs.autoVel)} />}
          {prefs.modo !== "espera" && !conGrab && <Interruptor data-metronomo="" titulo="Metrónomo" si={g.metro} onClick={() => setPref("metro", !g.metro)} />}
          {g.ac.hay && <Interruptor data-grabacion="" titulo="Con la grabación" debajo={conGrab && g.ac.estado === "cargando" ? "Trayendo…" : conGrab && g.ac.estado === "error" ? "No se pudo traer." : ""} si={conGrab} onClick={onGrab} />}
          {puedeGrabar && <Interruptor data-grabarme="" titulo="Grabarme" debajo={gr.activo ? "Queda sólo en este aparato: no se envía a nadie." : ""} si={gr.activo} onClick={gr.alternar} />}
          {gr.error && <p role="alert" style={{ ...nota, color: "#e0b14a" }}>{gr.error}</p>}
          <Tomas gr={gr} boton={boton} />
        </div>
      </>}
      <div style={{ position: "sticky", bottom: 0, display: "flex", gap: 8, padding: "6px 0 max(14px, env(safe-area-inset-bottom))", background: "rgba(20,20,22,.97)" }}>
        {fase === "pausa" && <button type="button" onClick={g.alPrincipio} style={{ ...boton, minHeight: 56, borderRadius: 28 }} aria-label="Volver al principio">⏮ <span>Al principio</span></button>}
        <button type="button" data-play-grande={fase} onClick={onPlay} style={{ flex: 1, minHeight: 56, border: 0, borderRadius: 28, background: TONO.acento, color: "#04211c", fontFamily: UI_FONT, fontSize: 20, fontWeight: 800, cursor: "pointer" }}>{fase === "pausa" ? "▶ Seguir" : "▶ Empezar"}</button>
      </div>
    </div>
  );
}

/** «Qué toco»: la canción entera, una parte, lo que costó o los compases que uno elija. `onListo`: cerrar. */
export function QueToco({ g, boton, claro, onListo }) {
  const elige = (i) => { g.pausar(); g.elegirParte(i); onListo(); };
  return (<>
    <div role="group" aria-label="Parte de la canción" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
      {[["Toda la canción", -1], ...g.partes.map((p, i) => [p.nombre, i])].map(([n, i]) => <button key={i} type="button" data-parte={i} onClick={() => elige(i)} aria-pressed={!g.repite && g.iParte === i} style={!g.repite && g.iParte === i ? claro : boton}>{n}</button>)}
    </div>
    <ElegirCompases g={g} boton={boton} claro={claro} />
    <button type="button" data-que-listo="" onClick={onListo} style={{ ...claro, minHeight: 50 }}>Listo</button>
  </>);
}
