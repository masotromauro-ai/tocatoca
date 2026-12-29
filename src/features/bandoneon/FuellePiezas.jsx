// fuelle-2 (10-dic-2026, Mauro): el cartel GRANDE del fuelle y el editor del fuelle de una canción.
// «Que el cartel esté bien grande hacia un costado, hacia el otro del teclado, en un ángulo superior: que está abriendo y que está cerrando, para que ese cambio sea muy evidente.»
// El cartel va en el ángulo de arriba: ABRE a la izquierda con la flecha hacia la izquierda, CIERRA a la derecha con la flecha hacia la derecha; cada cambio lo hace latir, y unos
// tiempos antes avisa «viene CIERRA». El editor deja elegir el fuelle de cada nota (o de un tramo) y cortar donde se cambia; lo fijado se guarda en el aparato (no cambia la canción).
import { useState } from "react";
import { UI_FONT } from "../../shared/ui/tema.js";
import { FUELLE_MAXIMO, FUELLE_COMODO, corridaMaxima } from "../../shared/bandoneon/cancion.js";

import { COL_ABRE, COL_CIERRA, FlechaFuelle, useAlApoyar } from "./CambioFuelle.jsx";

const TXT = { abre: "ABRE", cierra: "CIERRA" };

export const ESTILO_FUELLE = `
@keyframes fuelle-latido { 0% { transform: scale(1.35); filter: brightness(1.5); } 55% { transform: scale(0.96); } 100% { transform: scale(1); filter: none; } }
@keyframes fuelle-aviso { 0%,100% { opacity: .55; } 50% { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { [data-cartel-fuelle], [data-aviso-fuelle] { animation: none !important; } }`;

/** fuelle-5 (29-dic-2026, Mauro: «agregar al lado un icono de automático que se active o desactive… para cambiar en un clic y al instante»). Prendido, el fuelle cambia solo donde conviene;
 *  apagado, queda en la dirección de ahora hasta que se toque el cartel. Contesta al apoyar el dedo y sin parar la canción. */
export function BotonAuto({ si, onCambia, alto = 46 }) {
  const alApoyar = useAlApoyar();
  return (
    <button type="button" data-fuelle-auto="" aria-pressed={si} aria-label={si ? "Fuelle automático prendido: tocar para manejarlo a mano" : "Fuelle automático apagado: tocar para que cambie solo"} {...alApoyar(onCambia)}
      style={{ pointerEvents: "auto", touchAction: "manipulation", flexShrink: 0, width: Math.max(54, alto), height: alto, padding: 0, borderRadius: 14, cursor: "pointer", fontFamily: UI_FONT, display: "grid", placeItems: "center", alignContent: "center", gap: 1,
        background: si ? "#ececec" : "rgba(16,16,18,.85)", color: si ? "#101012" : "#a0a0a8", border: `2px solid ${si ? "#ececec" : "#55555c"}` }}>
      <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: alto * 0.44 }}><path d="M20 11a8 8 0 0 0-14.5-3.6M4 13a8 8 0 0 0 14.5 3.6M5 3v5h5M19 21v-5h-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />{!si && <path d="M3 3l18 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />}</svg>
      <span style={{ fontSize: 10.5, fontWeight: 800, letterSpacing: ".06em", lineHeight: 1 }}>AUTO</span>
    </button>);
}

/** El cartel. `fuelle`: la dirección de ahora. `aviso`: {en: tiempos que faltan, a: dirección a la que cambia} si el cambio está cerca (o null). `onCambia`: tocarlo da vuelta el fuelle ahí mismo (fuelle-4). `arriba`: píxeles que baja desde el borde de arriba. */
export function CartelFuelle({ fuelle, aviso = null, arriba = 6, grande = true, costado = 8, izquierda = false, onCambia = null, auto = true, onAuto = null }) {   // `costado`: cuánto se aparta del borde (mandos-1: deja libres los botones de la esquina)
  const FT = grande ? "clamp(26px, min(7vw, 11vh), 60px)" : "clamp(20px, min(5.5vw, 9vh), 40px)", FL = grande ? "clamp(46px, min(9.5vw, 14vh), 88px)" : "clamp(32px, min(8vw, 13vh), 56px)";
  const abre = fuelle === "abre", col = abre ? COL_ABRE : COL_CIERRA, lado = abre || izquierda ? "left" : "right";
  const alApoyar = useAlApoyar();
  return (
    <div aria-live="polite" style={{ position: "absolute", top: arriba, [lado]: costado, [lado === "left" ? "right" : "left"]: "auto", zIndex: 7, pointerEvents: "none", maxWidth: `calc(100% - ${2 * costado}px)`, fontFamily: UI_FONT }}>
      <div style={{ display: "flex", flexDirection: abre ? "row" : "row-reverse", alignItems: "center", gap: 8 }}>
      <button type="button" key={fuelle} data-cartel-fuelle={fuelle} aria-label={abre ? "Fuelle abriendo: tocar para cerrar" : "Fuelle cerrando: tocar para abrir"} {...alApoyar(() => onCambia && onCambia())} style={{ border: 0, cursor: "pointer", fontFamily: UI_FONT, pointerEvents: onCambia ? "auto" : "none", touchAction: "manipulation", display: "flex", flexDirection: abre ? "row" : "row-reverse", alignItems: "center", gap: 10, padding: "6px 18px 6px 12px", borderRadius: 16, background: col,
        color: "#fff", boxShadow: "0 10px 30px rgba(0,0,0,.6), 0 0 0 3px #ffffff55", animation: "fuelle-latido .7s ease-out", transformOrigin: abre ? "left top" : "right top" }}>
        <FlechaFuelle fuelle={fuelle} ancho={FL} />
        <span style={{ fontSize: FT, fontWeight: 900, letterSpacing: ".04em", lineHeight: 1, textShadow: "0 2px 6px rgba(0,0,0,.5)" }}>{abre ? "ABRIENDO" : "CERRANDO"}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: grande ? 30 : 20, flexShrink: 0, opacity: .9 }}><path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {onAuto && <BotonAuto si={auto} onCambia={onAuto} alto={grande ? 64 : 46} />}
      </div>
      {aviso && (
        <div data-aviso-fuelle={aviso.a} style={{ marginTop: 6, textAlign: abre ? "left" : "right", animation: "fuelle-aviso .6s ease-in-out infinite" }}>
          <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 12, background: "#000b", border: `3px solid ${aviso.a === "abre" ? COL_ABRE : COL_CIERRA}`, color: "#fff", fontWeight: 800, fontSize: "clamp(15px, 4.4vw, 26px)" }}>
            {aviso.a === "abre" ? "⟵" : "⟶"} en {aviso.en} {aviso.en === 1 ? "tiempo" : "tiempos"}: {TXT[aviso.a]}
          </span>
        </div>)}
    </div>);
}

// Las corridas (tramos seguidos con la misma dirección) de una lista de fuelles
const corridas = (fs) => { const o = []; fs.forEach((f, i) => { if (i && f === fs[i - 1]) o[o.length - 1].hasta = i; else o.push({ f, desde: i, hasta: i }); }); return o; };

/** El editor: una ficha por nota, del color de su dirección; se toca una y se elige qué hacer. `probar(fijos)` → {prep} | {falta} (lo da useCancion); `fijar(fijos|null)` guarda.
 *  `prepTodo`: la canción entera preparada. `hay`: si hay algo fijado a mano. */
export function EditorFuelle({ prepTodo, probar, fijar, hay, auto, onCerrar, estilo }) {
  const { boton, etq } = estilo, claro = { ...boton, background: "#ececec", color: "#101012" };
  const [sel, setSel] = useState(-1), [aviso, setAviso] = useState("");
  const fs = prepTodo.notas.map((n) => n.fuelle), run = sel >= 0 ? corridas(fs).find((r) => sel >= r.desde && sel <= r.hasta) : null;
  const aplicar = (indices) => {
    const dir = fs[sel] === "abre" ? "cierra" : "abre", m = Object.fromEntries(fs.map((f, i) => [i, f]));   // se fija TODO lo de ahora y se cambia sólo lo elegido: nada más se mueve solo
    for (const i of indices) m[i] = dir;
    const r = probar(m);
    if (r.prep) { fijar(m); setAviso(""); setSel(-1); return; }
    const malas = (r.falta || []).slice(0, 4).map((i) => `${i + 1} (${prepTodo.notas[i] ? prepTodo.notas[i].sub : "?"})`).join(", ");
    setAviso(`Así no se puede: en esta mano no hay un botón ${dir === "abre" ? "abriendo" : "cerrando"} para la nota ${malas}. Probá con otro tramo.`);
  };
  const rango = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
  const nom = (d) => (d === "abre" ? "abriendo" : "cerrando"), otro = sel >= 0 ? (fs[sel] === "abre" ? "cierra" : "abre") : "";
  const corrida = corridaMaxima(prepTodo.notas, prepTodo.tempo), cambios = fs.filter((f, i) => i && f !== fs[i - 1]).length;
  const porCompas = Array.isArray(prepTodo.compas) && prepTodo.compas[1] ? (prepTodo.compas[0] * 4) / prepTodo.compas[1] : 0;
  return (
    <div role="dialog" aria-label="Editar el fuelle de la canción" data-editor-fuelle="" style={{ position: "absolute", inset: 0, zIndex: 20, background: "#0b0b0cf8", overflowY: "auto", padding: "14px 14px 90px", touchAction: "pan-y", fontFamily: UI_FONT, color: "#ececec" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
        <b style={{ flex: 1, fontSize: 17 }}>Fuelle de «{prepTodo.titulo}»</b>
        <button onClick={onCerrar} style={boton} aria-label="Cerrar">✕ Listo</button>
      </div>
      <p style={{ margin: "0 0 8px", fontSize: 13, color: "#b8b8be", lineHeight: 1.5 }}>
        Cada ficha es una nota: <b style={{ color: COL_ABRE }}>azul = abre</b>, <b style={{ color: COL_CIERRA }}>naranja = cierra</b>. Tocá una y elegí: cambiar sólo esa nota, cambiar desde ahí hasta que el fuelle cambie solo, o todo el tramo.
        Donde dos colores se juntan está el cambio de dirección: movelo cambiando la nota de la orilla, o cortá un tramo tocando una del medio. Lo que cambies se guarda en este aparato; la canción no se modifica.
      </p>
      <p style={{ margin: "0 0 10px", fontSize: 13, color: corrida > FUELLE_MAXIMO ? "#ff8a80" : corrida > FUELLE_COMODO ? "#e0b14a" : "#9fe0b0" }}>
        {cambios} cambios · la corrida más larga {corrida} s{corrida > FUELLE_MAXIMO ? ` (más de ${FUELLE_MAXIMO} s seguidos: el fuelle no aguanta)` : corrida > FUELLE_COMODO ? " (se hace pesada)" : " (cómoda)"} · {hay ? "con tus cambios" : "automático"}
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "stretch" }}>
        {prepTodo.notas.map((n, i) => {
          const nuevoCompas = porCompas > 0 && Math.abs(n.t / porCompas - Math.round(n.t / porCompas)) < 1e-6 && n.t > 0, col = n.fuelle === "abre" ? COL_ABRE : COL_CIERRA, cambia = i > 0 && fs[i - 1] !== n.fuelle;
          return (
            <span key={i} style={{ display: "inline-flex", alignItems: "stretch" }}>
              {nuevoCompas && <span aria-hidden="true" style={{ width: 2, margin: "0 3px", background: "#ffffff30", borderRadius: 1 }} />}
              <button type="button" data-nota-fuelle={i} data-fuelle={n.fuelle} aria-pressed={sel === i} onClick={() => { setSel(i); setAviso(""); }} title={`Nota ${i + 1}: ${n.sub}, ${nom(n.fuelle)}`}
                style={{ minWidth: 40, minHeight: 44, padding: "2px 4px", borderRadius: 8, border: sel === i ? "3px solid #fff" : `2px solid ${col}`, borderLeftWidth: cambia ? 6 : undefined, background: col + (sel === i ? "ff" : "55"), color: "#fff", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: UI_FONT }}>
                {n.sub}<span style={{ display: "block", fontSize: 10, fontWeight: 500, opacity: .85 }}>{n.fuelle === "abre" ? "⟵" : "⟶"}</span>
              </button>
            </span>);
        })}
      </div>
      {sel >= 0 && run && (
        <div data-acciones-fuelle="" style={{ position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 21, background: "#101012", borderTop: "1px solid #2a2a2e", padding: "10px 12px", display: "grid", gap: 8 }}>
          <p style={{ ...etq, margin: 0 }}>Nota {sel + 1} ({prepTodo.notas[sel].sub}) · {nom(fs[sel])} · tramo de la {run.desde + 1} a la {run.hasta + 1}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button data-accion="una" onClick={() => aplicar([sel])} style={claro}>Sólo esta nota → {nom(otro)}</button>
            {sel < run.hasta && <button data-accion="desde" onClick={() => aplicar(rango(sel, run.hasta))} style={boton}>Desde acá hasta el cambio → {nom(otro)}</button>}
            {(run.hasta > run.desde) && <button data-accion="tramo" onClick={() => aplicar(rango(run.desde, run.hasta))} style={boton}>Todo el tramo → {nom(otro)}</button>}
            <button onClick={() => { setSel(-1); setAviso(""); }} style={boton}>Cancelar</button>
          </div>
          {aviso && <p role="alert" style={{ margin: 0, fontSize: 13, color: "#ff8a80" }}>{aviso}</p>}
        </div>)}
      <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-accion="auto" disabled={!hay} onClick={() => { fijar(null); setSel(-1); }} style={{ ...boton, opacity: hay ? 1 : 0.4 }}>↺ Volver al fuelle automático</button>
      </div>
      {auto === false && <p style={{ fontSize: 12.5, color: "#e0b14a" }}>Ahora está elegido «Sólo abriendo» o «Sólo cerrando»: elegí «Automático» para que valgan estos cambios.</p>}
    </div>);
}
