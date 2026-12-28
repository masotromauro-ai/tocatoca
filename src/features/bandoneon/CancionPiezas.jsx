// Las piezas visuales de la pestaña Canciones: la cascada de barras que se deslizan hacia cada botón, el menú de canciones, el cierre y el ajuste del retraso.
// Qué se ilumina y cuándo lo decide `useCancion.js`; acá sólo se dibuja. La cascada va en un canvas (no en React): se repinta cada cuadro sin tocar el árbol.

import { useEffect, useRef, useState } from "react";
import { LAT } from "../../shared/teoria/notas.js";
import { nc } from "../../shared/teoria/color.js";
import { UI_FONT } from "../../shared/ui/tema.js";
import { retrasoMedido } from "../../shared/bandoneon/cancion.js";
import { LIMPIAS } from "../../shared/bandoneon/compases.js";
import { LoQueCosto } from "./CancionCompases.jsx";

export const LEAD_SEG = 2.2;      // cuántos segundos antes se ve venir una nota
const ANILLO_SEG = 0.6;           // el anillo que se cierra sobre el botón en el último tramo
const COL_PIDE = "#ffd400", COL_HECHA = "#3ddc84";

// ── La cascada ──
// pos: Map id → {x, y, r} (centro y radio del botón en pantalla, relativos a la raíz). Una barra nace arriba del teclado con el COLOR del botón que le toca,
// baja por la columna del botón y llega a su borde justo cuando hay que tocarlo; el anillo se cierra en los últimos 0,6 s.
export function Cascada({ viva, clk, activa, pos, escenaRef, raizRef }) {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current, raiz = raizRef.current; if (!c || !raiz) return;
    let raf = 0, w = 0, h = 0, dpr = 1;
    const ajusta = () => { dpr = Math.min(2, window.devicePixelRatio || 1); w = raiz.clientWidth; h = raiz.clientHeight; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); };
    ajusta();
    let ro = null; if (window.ResizeObserver) { ro = new ResizeObserver(ajusta); ro.observe(raiz); }
    const ctx = c.getContext("2d");
    const pinta = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const p = viva.current.prep, esc = escenaRef.current;
      if (!p || !esc || !activa) { raf = requestAnimationFrame(pinta); return; }
      const rr = raiz.getBoundingClientRect(), er = esc.getBoundingClientRect();
      const x0 = er.left - rr.left, techo = er.top - rr.top, rate = p.tempo * viva.current.vel / 60, lead = LEAD_SEG * rate, bt = clk.current.bt, ani = ANILLO_SEG * rate;
      ctx.save(); ctx.beginPath(); ctx.rect(x0, techo, er.width, er.height); ctx.clip();
      const una = (n, otra) => {   // `otra`: la mano que suena sola en una canción a dos manos (dosmanos-1): su barra va en gris claro, sin anillo
        const b = pos.current.get(n.id); if (!b) return;
        const y0 = b.techo ?? techo;
        // Mauro, 8-dic-2026: «la barra tiene que mantener su duración visible»: llegada al botón, la barra no desaparece; se va consumiendo
        // contra el borde del botón mientras la nota dura (en Espera el reloj se queda en la nota que sigue, así que dura lo que se la sostiene).
        const dt = n.t - bt; if (dt + n.d <= 1e-6 || dt > lead) return;
        const col = otra ? "#b9bcc4" : nc(LAT[n.lat] || n.lat), llega = b.y - b.r - 3, largo = llega - y0, suena = dt < 0;
        const cabeza = llega - Math.max(0, Math.min(1, dt / lead)) * largo, cola = Math.max(y0, llega - Math.min(1, (dt + n.d) / lead) * largo);
        if (suena && cabeza - cola < 2) return;
        const ancho = Math.max(14, b.r * 1.15), alto = suena ? cabeza - cola : Math.max(10, cabeza - cola);
        ctx.globalAlpha = (suena ? 0.95 : 0.55 + 0.4 * (1 - dt / lead)) * (otra ? 0.6 : 1);
        ctx.fillStyle = col; ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 1.5;
        ctx.beginPath(); (ctx.roundRect ? ctx.roundRect(b.x - ancho / 2, cabeza - alto, ancho, alto, Math.min(10, ancho / 2)) : ctx.rect(b.x - ancho / 2, cabeza - alto, ancho, alto)); ctx.fill(); ctx.stroke();
        if (alto > 24 && n.sub) { ctx.globalAlpha = 1; ctx.fillStyle = "#fff"; ctx.font = "700 11px sans-serif"; ctx.textAlign = "center"; ctx.fillText(n.dedo ? n.sub + " ☝" + n.dedo : n.sub, b.x, cabeza - alto + 14); }
        if (!otra && !suena && dt <= ani) {   // anillo que se cierra
          const f = 1 - Math.max(0, dt) / ani;
          ctx.globalAlpha = 0.35 + 0.65 * f; ctx.strokeStyle = COL_PIDE; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1.1 + 0.9 * (1 - f)), 0, Math.PI * 2); ctx.stroke();
        }
      };
      for (const n of p.otras || []) una(n, true);
      for (const n of p.notas) una(n, false);
      ctx.restore(); ctx.globalAlpha = 1;
      raf = requestAnimationFrame(pinta);
    };
    raf = requestAnimationFrame(pinta);
    return () => { cancelAnimationFrame(raf); if (ro) ro.disconnect(); };
  }, [viva, clk, pos, escenaRef, raizRef, activa]);
  return <canvas ref={cv} data-cascada style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", zIndex: 5, pointerEvents: "none" }} />;
}

// ── El menú de canciones ──
export function MenuCanciones({ lista, actual, onElegir, onCerrar, onNueva, onEditar, estilo, yoId = "", esAdmin = false }) {
  return (
    <div role="dialog" aria-label="Elegir una canción" style={{ position: "absolute", top: 58, left: 12, zIndex: 8, boxSizing: "border-box", width: 440, maxWidth: "calc(100vw - 24px)", maxHeight: "calc(100% - 140px)", overflowY: "auto", touchAction: "pan-y",
      background: "#101012", border: "1px solid #2a2a2e", borderRadius: 14, padding: 12, boxShadow: "0 18px 40px rgba(0,0,0,.7)" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
        <p style={{ ...estilo.etq, flex: 1, margin: 0 }}>¿Qué canción?</p>
        <button onClick={onCerrar} style={{ ...estilo.boton, minHeight: 36, minWidth: 36, padding: 0 }} aria-label="Cerrar">✕</button>
      </div>
      {lista.map((c) => {
        const mia = c.origen === "base" && c.dueno === yoId, puedeEditar = c.origen === "base" && (mia || esAdmin) && onEditar;
        return (
          <div key={c.id} style={{ display: "flex", gap: 6, marginBottom: 4 }}>
            <button onClick={() => onElegir(c.id)} aria-pressed={c.id === actual}
              style={{ flex: 1, display: "block", textAlign: "left", fontFamily: UI_FONT, padding: "9px 12px", minHeight: 44, borderRadius: 10, cursor: "pointer",
                border: "1px solid " + (c.id === actual ? "#ececec" : "#2a2a2e"), background: c.id === actual ? "#ececec" : "#161618", color: c.id === actual ? "#101012" : "#d6d6da" }}>
              <span style={{ display: "block", fontSize: 14, fontWeight: 700 }}>{c.titulo}</span>
              <span style={{ display: "block", fontSize: 12, opacity: .75, marginTop: 2 }}>{[c.autor, c.tonalidad, c.notas.length + (c.izq ? c.izq.length : 0) + " notas", c.izq && c.izq.length ? "a dos manos" : ""].filter(Boolean).join(" · ")}{mia ? (c.publicada ? " · tuya, publicada" : c.para && c.para.length ? ` · tuya, compartida con ${c.para.length}` : " · tuya, sin publicar") : c.origen === "base" && !c.publicada ? " · 🔒 compartida con vos" : ""}</span>
            </button>
            {puedeEditar && <button onClick={() => onEditar(c)} style={{ ...estilo.boton, padding: "0 12px" }} aria-label={"Corregir " + c.titulo}>✎</button>}
          </div>
        );
      })}
      {onNueva && <button onClick={onNueva} style={{ ...estilo.boton, width: "100%", marginTop: 6, borderStyle: "dashed" }}>＋ Cargar una canción mía</button>}
    </div>
  );
}

// ── El cierre de una vuelta ──
export function ResumenCancion({ r, g = null, children = null, onRepetir, onCerrar, onVolver, onSiguiente = null, siguienteNombre = "", onMano = null, manoNombre = "", estilo }) {
  if (!r) return null;
  const caja = { position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 9, boxSizing: "border-box", width: 400, maxWidth: "calc(100vw - 32px)", textAlign: "center",
    background: "#101012ee", border: `2px solid ${COL_HECHA}`, borderRadius: 18, padding: "20px 18px", boxShadow: "0 22px 50px rgba(0,0,0,.8)" };
  const pct = (v) => `${Math.round(v * 100)} %`;
  let titulo = "¡Terminó!", cuerpo = null;
  if (r.modo === "ritmo") {
    titulo = r.estrellas === 3 ? "🌟🌟🌟 ¡Impecable!" : r.estrellas === 2 ? "🌟🌟 ¡Muy bien!" : r.estrellas === 1 ? "🌟 ¡Bien, a seguir!" : "👏 ¡Terminaste! Otra vuelta más despacio";
    cuerpo = <>{r.aTiempo} a tiempo · {r.casi} casi · {r.perdidas} {r.perdidas === 1 ? "perdida" : "perdidas"} · {r.errores} {r.errores === 1 ? "botón equivocado" : "botones equivocados"}<br />
      {r.velNueva > r.velAntes ? `Sube la velocidad a ${pct(r.velNueva)} para la próxima.` : r.velNueva < r.velAntes ? `Baja la velocidad a ${pct(r.velNueva)} para que salga mejor.` : `Seguimos a ${pct(r.velAntes)}.`}</>;
  } else if (r.modo === "espera") {
    titulo = r.errores === 0 ? "🌟 ¡Sin un solo error!" : "👏 ¡Terminaste!";
    cuerpo = <>{r.total} notas · {r.errores === 0 ? "ningún error" : r.errores === 1 ? "1 error" : `${r.errores} errores`}<br />Cuando te salga seguido, probá el modo «Ritmo».</>;
  } else cuerpo = <>Ahora probala vos en «Espera»: se frena en cada nota hasta que la toques.</>;
  if (g && g.repite && g.vueltas.limpias >= LIMPIAS) titulo = "🌟 ¡Ese tramo ya sale!";
  return (
    <div role="status" style={caja}>
      <p style={{ fontSize: 20, fontWeight: 800, margin: "0 0 8px", fontFamily: UI_FONT }}>{titulo}</p>
      <p style={{ fontSize: 14, color: "#b8b8be", margin: "0 0 14px", fontFamily: UI_FONT }}>{cuerpo}</p>
      {g && <LoQueCosto r={r} g={g} boton={estilo.boton} />}
      {children}
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={onRepetir} style={{ ...estilo.boton, background: "#ececec", color: "#101012" }}>↺ Otra vuelta</button>
        {onSiguiente && <button onClick={onSiguiente} data-parte-siguiente style={{ ...estilo.boton, background: "#ececec", color: "#101012" }}>Siguiente: {siguienteNombre} ▶</button>}
        {onMano && <button onClick={onMano} data-mano-siguiente style={{ ...estilo.boton, background: "#ececec", color: "#101012" }}>{manoNombre}</button>}
        {onVolver && <button onClick={onVolver} style={{ ...estilo.boton, background: "#ececec", color: "#101012" }}>✓ Volver a mis tareas</button>}
        <button onClick={onCerrar} style={estilo.boton}>Cerrar</button>
      </div>
    </div>
  );
}

// ── Medir cuánto tarda la pantalla en contestar: se toca al compás de una luz que parpadea; la mediana de las diferencias es el retraso ──
export function Calibrador({ valor, onAplicar, onCerrar, estilo }) {
  const [luz, setLuz] = useState(false);
  const [medidas, setMedidas] = useState([]);
  const t0 = useRef(0), paso = 800;
  useEffect(() => {
    t0.current = performance.now() + 600;
    const id = setInterval(() => { const d = (performance.now() - t0.current) % paso; setLuz(d >= 0 && d < 140); }, 30);
    return () => clearInterval(id);
  }, []);
  const toca = (e) => {
    e.preventDefault();
    const ts = Math.abs(performance.now() - e.timeStamp) < 250 ? e.timeStamp : performance.now(), d = ts - t0.current;
    if (d < 0) return;
    const r = d % paso, dif = r > paso / 2 ? r - paso : r;   // + : tarde · − : temprano
    setMedidas((m) => [...m.slice(-11), dif]);
  };
  const r = retrasoMedido(medidas);
  return (
    <div role="dialog" aria-label="Ajustar el retraso" style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", zIndex: 10, boxSizing: "border-box", width: 380, maxWidth: "calc(100vw - 32px)", textAlign: "center",
      background: "#101012", border: "1px solid #2a2a2e", borderRadius: 18, padding: 18, boxShadow: "0 22px 50px rgba(0,0,0,.8)" }}>
      <p style={{ ...estilo.etq, margin: "0 0 6px" }}>Ajustar el retraso</p>
      <p style={{ fontSize: 13.5, color: "#b8b8be", margin: "0 0 12px", fontFamily: UI_FONT }}>Tocá el círculo justo cuando se enciende. Con 4 toques o más se calcula cuánto tarda tu pantalla (y los auriculares, si son Bluetooth).</p>
      <div data-calibrar onPointerDown={toca} style={{ width: 140, height: 140, margin: "0 auto 12px", borderRadius: "50%", touchAction: "none", cursor: "pointer", border: "3px solid #ffd400", background: luz ? "#ffd400" : "#1b1b1e", transition: "none" }} />
      <p style={{ fontSize: 14, margin: "0 0 12px", fontFamily: UI_FONT, color: "#d6d6da" }}>{medidas.length} toques · {r === null ? "todavía no alcanza" : `retraso medido: ${r} ms`} · ahora: {valor} ms</p>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={() => { onAplicar(r); }} disabled={r === null} style={{ ...estilo.boton, background: "#ececec", color: "#101012", opacity: r === null ? .4 : 1 }}>Aplicar</button>
        <button onClick={() => onAplicar(0)} style={estilo.boton}>Sin ajuste</button>
        <button onClick={onCerrar} style={estilo.boton}>Cerrar</button>
      </div>
    </div>
  );
}
