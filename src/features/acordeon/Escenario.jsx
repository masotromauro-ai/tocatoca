// Escenario.jsx (acordeon-6, 8-dic-2026) — la práctica del acordeón con CASCADA, como la pestaña Canciones del bandoneón.
// Mauro, 8-dic-2026: «tiene que ser igual que la del bandoneón con las barras que van bajando en la duración de las notas cayendo arriba de cada tecla;
// para eso quizás proponerse el teclado de la mano en el largo de la pantalla para tener más lugar para poner los dedos y practicar la digitación».
// Ocupa la pantalla entera: arriba caen las barras (el color de la nota, el largo es lo que dura, con el nombre y el DEDO), abajo el teclado grande.
// Con el teléfono parado, el escenario se GIRA (el teclado va a lo largo de la pantalla); «⟳ Girar» cambia de lado. Las cuentas: useCancionAcordeon.js.
// acomp-1 (8-dic-2026): si la canción de la base tiene GRABACIÓN, «🎧 Con la grabación» la pone detrás y las barras corren con ella (useAcompanamiento).
import { useEffect, useMemo, useRef, useState } from "react";
import { nc } from "../../shared/teoria/color.js";
import { UI_FONT, uiPlay, uiPill, uiLabel } from "../../shared/ui/tema.js";
import { geometriaTeclado } from "../../shared/acordeon/acordeon.js";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";
import { Teclado, Bajos } from "./Instrumento.jsx";
import { sonarBajo } from "./voces.js";
import { useCancionAcordeon } from "./useCancionAcordeon.js";
import { useAcompanamiento } from "../../shared/canciones/useAcompanamiento.js";

const LEAD_SEG = 2.4;   // cuántos segundos antes se ve venir una nota
const MODOS = [["ver", "Escuchar"], ["espera", "Espera"], ["ritmo", "Ritmo"]];
const VEL_MIN = 0.25, VEL_MAX = 1.25;
const parado = () => typeof window !== "undefined" && window.innerHeight > window.innerWidth;

// Las barras: un canvas encima del teclado. Cada barra cae por la columna de SU tecla y llega a su borde justo cuando hay que tocarla;
// mientras la nota dura, se consume contra la tecla (como en el bandoneón).
function Cascada({ prep, modelo, clk, vel, activa }) {
  const cv = useRef(null), viva = useRef({}); viva.current = { prep, vel, activa };
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const geo = new Map(geometriaTeclado(modelo).map((g) => [g.midi, g]));
    let raf = 0, w = 0, h = 0, dpr = 1;
    const ajusta = () => { dpr = Math.min(2, window.devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); };
    ajusta();
    let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(ajusta); ro.observe(c); }
    const ctx = c.getContext("2d");
    const pinta = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      for (const g of geo.values()) if (!g.negra) { ctx.fillStyle = "#ffffff08"; ctx.fillRect(g.x / 100 * w, 0, 1, h); }   // las columnas, apenas
      const { prep: p, vel: v, activa: a } = viva.current;
      if (p && a) {
        const rate = p.tempo * v / 60, lead = LEAD_SEG * rate, bt = clk.current.bt;
        for (const n of p.notas) {
          const g = geo.get(n.midi); if (!g) continue;
          const dt = n.t - bt; if (dt + n.d <= 1e-6 || dt > lead) continue;
          const cabeza = h - Math.max(0, Math.min(1, dt / lead)) * h, cola = Math.max(0, h - Math.min(1, (dt + n.d) / lead) * h), suena = dt < 0;
          if (suena && cabeza - cola < 2) continue;
          const ancho = g.w / 100 * w * (g.negra ? 0.9 : 0.78), x = (g.x + g.w / 2) / 100 * w - ancho / 2, alto = suena ? cabeza - cola : Math.max(12, cabeza - cola);
          ctx.globalAlpha = suena ? 0.95 : 0.55 + 0.4 * (1 - dt / lead);
          ctx.fillStyle = nc(n.col); ctx.strokeStyle = g.negra ? "#000c" : "#ffffffcc"; ctx.lineWidth = 1.5;
          ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(x, cabeza - alto, ancho, alto, Math.min(10, ancho / 2)) : ctx.rect(x, cabeza - alto, ancho, alto)); ctx.fill(); ctx.stroke();
          if (alto > 26) {
            ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.shadowColor = "#000"; ctx.shadowBlur = 3;
            if (n.dedo) { ctx.font = "900 " + Math.round(Math.min(26, ancho * 0.55)) + "px sans-serif"; ctx.fillText(n.dedo, x + ancho / 2, cabeza - 8); }
            if (alto > 52 || !n.dedo) { ctx.font = "700 11px sans-serif"; ctx.fillText(n.sub, x + ancho / 2, cabeza - alto + 14); }
            ctx.shadowBlur = 0;
          }
        }
      }
      ctx.globalAlpha = 1; ctx.fillStyle = "#ffd40099"; ctx.fillRect(0, h - 2, w, 2);   // donde llegan
      raf = requestAnimationFrame(pinta);
    };
    raf = requestAnimationFrame(pinta);
    return () => { cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
  }, [modelo, clk]);
  return <canvas ref={cv} data-cascada style={{ display: "block", width: "100%", height: "100%" }} />;
}

/** `prep`: la canción preparada. `onToque({midi, bien})` para medir; `onFin(resumen)` al terminar; `onSalir`; `siguiente`: {nombre, ir} si hay otra parte. */
export function Escenario({ prep, modelo, nombres = true, prefs, setPref, onToque, onFin, onSalir, siguiente = null, dbId = "" }) {
  const modo = MODOS.some(([k]) => k === prefs.cmodo) ? prefs.cmodo : "espera";
  const vel = Number.isFinite(prefs.vel) ? Math.min(VEL_MAX, Math.max(VEL_MIN, prefs.vel)) : 0.7;
  const ac = useAcompanamiento(dbId);
  const [conGrab, setConGrab] = useState(false);
  const grab = useMemo(() => (conGrab && ac.url && ac.meta ? { url: ac.url, meta: ac.meta } : null), [conGrab, ac.url, ac.meta]);
  const m = useCancionAcordeon({ prep, modo, vel, onFin, grab });
  const alternarGrab = () => { if (conGrab) { setConGrab(false); return; } setConGrab(true); if (!ac.url) ac.cargar(); };
  const raiz = useRef(null); useToqueLimpio(raiz);
  const [limpia, setLimpia] = useState(false);   // acordeon-9: «sólo teclado» — se esconden las opciones; un toque en el borde de arriba o de los costados las trae
  const [giro, setGiro] = useState(() => (parado() ? 90 : 0));
  const [vp, setVp] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const f = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", f); return () => window.removeEventListener("resize", f);
  }, []);
  useEffect(() => { const k = (e) => { if (e.key === "Escape") onSalir(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onSalir]);
  const g = giro !== 0, W = g ? vp.h : vp.w, H = g ? vp.w : vp.h;
  const escena = { position: "fixed", top: 0, left: 0, zIndex: 1000, width: W, height: H, background: "#0b0b0d", display: "flex", flexDirection: "column", fontFamily: UI_FONT, color: "#ececec",
    transformOrigin: "top left", transform: giro === 90 ? "rotate(90deg) translateY(-100%)" : giro === 270 ? "rotate(-90deg) translateX(-100%)" : "none" };
  const pide = m.lit[0] || null, tocar = (t) => { const r = m.toque(t.midi, t.ts); if (r && r !== "nada" && onToque) onToque({ midi: t.midi, bien: r !== "mal" }); };
  const cambiarVel = (d) => setPref("vel", Math.min(VEL_MAX, Math.max(VEL_MIN, Math.round((vel + d) * 20) / 20)));
  const r = m.resumen, total = prep.notas.length;
  const boton = { ...uiPlay(false), minHeight: 40, padding: "8px 14px", fontSize: 13.5 };
  return (
    <div ref={raiz} data-toque-limpio="" role="dialog" aria-label={"Practicar " + prep.titulo} style={escena}>
      <style>{ESTILO_TOQUE}</style>
      {!limpia && <div data-opciones="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "8px 12px", borderBottom: "1px solid #1f1f23" }}>
        <b style={{ fontSize: 15, flex: "1 1 160px", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{prep.titulo}</b>
        {MODOS.map(([k, t]) => <button key={k} type="button" aria-pressed={modo === k} style={uiPill(modo === k, { minHeight: 40 })} onClick={() => setPref("cmodo", k)}>{t}</button>)}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
          <button type="button" style={boton} aria-label="Más despacio" onClick={() => cambiarVel(-0.05)}>−</button>
          <span style={{ minWidth: 48, textAlign: "center", fontSize: 13 }} aria-label="Velocidad">{Math.round(vel * 100)} %</span>
          <button type="button" style={boton} aria-label="Más rápido" onClick={() => cambiarVel(0.05)}>＋</button>
        </span>
        {m.fase === "va" ? <button type="button" style={{ ...uiPlay(true), minHeight: 40 }} onClick={m.pausar}>⏸ Pausa</button>
          : m.fase === "pausa" ? <button type="button" style={{ ...uiPlay(true), minHeight: 40 }} onClick={m.seguir}>▶ Seguir</button>
          : <button type="button" style={{ ...uiPlay(true), minHeight: 40 }} onClick={m.empezar}>▶ Empezar</button>}
        <button type="button" style={boton} onClick={m.alPrincipio} aria-label="Al principio">⏮</button>
        {ac.hay && <button type="button" data-grabacion="" aria-pressed={conGrab} style={uiPill(conGrab, { minHeight: 40 })} onClick={alternarGrab}
          title="La grabación de la canción suena detrás y las barras corren con ella">{conGrab && ac.estado === "cargando" ? "🎧 Trayendo…" : "🎧 Con la grabación"}</button>}
        <button type="button" style={boton} onClick={() => setGiro((x) => (x === 0 ? 90 : x === 90 ? 270 : 0))} title="El teclado a lo largo de la pantalla">⟳ Girar</button>
        <button type="button" data-solo-teclado="" style={boton} onClick={() => setLimpia(true)} title="Sólo el teclado y las barras; tocá el borde de arriba o de los costados para volver a ver las opciones">🎹 Sólo teclado</button>
        <button type="button" style={boton} onClick={onSalir}>Salir</button>
      </div>}
      {!limpia && <div style={{ ...uiLabel, padding: "4px 12px", display: "flex", gap: 12, flexWrap: "wrap" }}>
        <span>{modo === "ver" ? "Mirá y escuchá" : m.vista.hechas + " de " + total}</span>
        {modo !== "ver" && <span>{m.vista.errores} {m.vista.errores === 1 ? "error" : "errores"}</span>}
        {pide && modo !== "ver" && <span style={{ color: "#f2d77a" }}>Ahora: {pide.sub}{pide.dedo ? " · dedo " + pide.dedo : ""}</span>}
        {m.fase === "listo" && prep.texto && <span style={{ color: "#c9c9cf", textTransform: "none", letterSpacing: 0, fontSize: 13 }}>{prep.texto}</span>}
        {conGrab && ac.estado === "error" && <span style={{ color: "#ff8a80" }}>No se pudo traer la grabación</span>}
        {grab && m.fase === "listo" && <span style={{ color: "#9fe0b0" }}>🎧 Suena la grabación: las barras van con ella{ac.meta.semitonos ? " (subida al tono de la partitura)" : ""}</span>}
        {m.fase === "listo" && <span>{modo === "espera" ? "Espera: se frena en cada nota hasta que la toques" : modo === "ritmo" ? "Ritmo: tocá cuando la barra llega a la tecla" : "Escuchar: suena sola"}</span>}
      </div>}
      <div style={{ flex: 1, minHeight: 0, padding: "0 12px", position: "relative" }}>
        <Cascada prep={prep} modelo={modelo} clk={m.clk} vel={vel} activa />
        {limpia && ["top", "left", "right"].map((lado) => (
          <button key={lado} type="button" data-borde={lado} aria-label="Mostrar las opciones" onClick={() => setLimpia(false)}
            style={{ position: "absolute", zIndex: 4, border: 0, padding: 0, background: lado === "top" ? "linear-gradient(#ffffff26,#ffffff00)" : "transparent", cursor: "pointer",
              ...(lado === "top" ? { top: 0, left: 0, right: 0, height: 28 } : { top: 28, bottom: 0, width: 22, [lado]: 0 }) }}>
            {lado === "top" && <span style={{ display: "block", margin: "6px auto 0", width: 44, height: 5, borderRadius: 3, background: "#ffffff66" }} />}
          </button>))}
      </div>
      {!limpia && prep.izq && prep.izq.length > 0 && (
        <div data-escena="" data-izquierda="" style={{ display: "flex", alignItems: "center", gap: 12, padding: "6px 12px", borderTop: "1px solid #1f1f23" }}>
          <div style={{ flex: "0 0 auto", width: 190 }}><Bajos modelo={modelo} luz={m.izq.ahora ? m.izq.ahora.id : null} nombres={nombres} onToque={(t) => sonarBajo(t.bajo, modelo)} /></div>
          <div style={{ ...uiLabel, textTransform: "none", letterSpacing: 0, fontSize: 13, lineHeight: 1.5 }}>
            <div>🪗 Mano izquierda · bajo y acorde</div>
            <div style={{ color: "#f2d77a" }}>Ahora: {m.izq.ahora ? m.izq.ahora.nombre : "—"}</div>
            <div style={{ color: "#c9c9cf" }}>Sigue: {m.izq.sigue ? m.izq.sigue.nombre : "—"}</div>
          </div>
        </div>
      )}
      <div data-escena="" style={{ height: Math.max(150, Math.round(H * (limpia ? 0.5 : 0.4))), padding: "0 12px 12px", boxSizing: "border-box" }}>
        <Teclado modelo={modelo} alto="100%" luz={pide ? pide.midi : null} dedo={pide && pide.dedo} nombres={nombres}
          mal={m.flash && m.flash.tipo === "mal" ? m.flash.midi : null} hecha={m.flash && m.flash.tipo === "hecha" ? m.flash.midi : null} onToque={tocar} onSuelta={(t) => m.suelta(t.midi)} />
      </div>
      {r && (
        <div role="status" style={{ position: "absolute", left: "50%", top: "40%", transform: "translate(-50%,-50%)", zIndex: 3, width: 380, maxWidth: "calc(100% - 32px)", boxSizing: "border-box", textAlign: "center",
          background: "#101012ee", border: "2px solid #3ddc84", borderRadius: 18, padding: "18px 16px", boxShadow: "0 22px 50px rgba(0,0,0,.8)" }}>
          <p style={{ fontSize: 20, fontWeight: 800, margin: "0 0 8px" }}>{r.modo === "ritmo" ? (r.estrellas === 3 ? "🌟🌟🌟 ¡Impecable!" : r.estrellas === 2 ? "🌟🌟 ¡Muy bien!" : r.estrellas === 1 ? "🌟 ¡Bien, a seguir!" : "👏 ¡Terminaste! Otra vuelta más despacio") : r.modo === "espera" ? (r.errores <= 1 ? "🌟 ¡Te salió limpio!" : "👏 ¡Terminaste!") : "¡Terminó!"}</p>
          <p style={{ fontSize: 14, color: "#b8b8be", margin: "0 0 14px" }}>{r.modo === "ritmo" ? `${r.aTiempo} a tiempo · ${r.casi} casi · ${r.perdidas} perdidas · ${r.errores} teclas equivocadas`
            : r.modo === "espera" ? `${r.total} notas · ${r.errores === 0 ? "ningún error" : r.errores === 1 ? "1 error" : r.errores + " errores"}. Cuando salga seguido, probá «Ritmo».` : "Ahora probala vos en «Espera»: se frena en cada nota hasta que la toques."}</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
            <button type="button" style={{ ...uiPlay(true), minHeight: 40 }} onClick={m.empezar}>↺ Otra vuelta</button>
            {siguiente && <button type="button" style={{ ...uiPlay(true), minHeight: 40 }} onClick={siguiente.ir}>Siguiente: {siguiente.nombre} ▶</button>}
            <button type="button" style={boton} onClick={onSalir}>Salir</button>
          </div>
        </div>
      )}
    </div>
  );
}
