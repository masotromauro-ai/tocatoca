// inclinado-1 (29-dic-2026): lo que se dibuja en «Dos manos en tablet»: una tecla chica, las barras que llegan por la inclinación de cada teclado y los mandos.
// Dónde va cada tecla y a cuál le toca un dedo: inclinadoGeometria.js · el reloj, los modos y el sonido: useCancion.js (el mismo motor de Canciones).
import { useEffect, useRef } from "react";
import { LAT } from "../../shared/teoria/notas.js";
import { nc } from "../../shared/teoria/color.js";
import { TONO, UI_FONT } from "../../shared/ui/tema.js";
import { LEAD_SEG } from "./CancionPiezas.jsx";
import { octDe } from "./EjecucionPiezas.jsx";
import { INC_MAX, INC_MIN, pista } from "./inclinadoGeometria.js";

const ANILLO_SEG = 0.6, COL_PIDE = "#ffd400", COL_HECHA = "#3ddc84", COL_MAL = "#ff4d4d";
export const DIBUJO = 0.7;   // la tecla se dibuja más chica que lo que se puede tocar: deja aire para ver pasar las barras

/** Una tecla. No recibe el dedo: lo recibe la pantalla entera y va a la tecla más cercana. */
export function TeclaChica({ t, sep, fuelle, estado, nota, nombres, apretada, mia }) {
  const lat = fuelle === "abre" ? t.b.abre : t.b.cierra, col = nc(LAT[lat] || lat), d = sep * DIBUJO, pide = estado === "pide", llena = pide || apretada;
  const borde = pide ? COL_PIDE : estado === "hecha" ? COL_HECHA : estado === "mal" ? COL_MAL : apretada ? "#fff" : col;
  const nombre = lat.charAt(0) + lat.slice(1).toLowerCase();
  return (
    <div data-btn={t.b.id} data-estado={estado || undefined} data-apretada={apretada ? "1" : undefined} style={{ position: "absolute", left: t.x - d / 2, top: t.y - d / 2, width: d, height: d, borderRadius: "50%", boxSizing: "border-box", pointerEvents: "none",
      display: "grid", placeItems: "center", background: llena ? col : estado === "hecha" ? COL_HECHA : estado === "mal" ? COL_MAL : "#17171a", border: `${pide ? 4 : 2}px solid ${borde}`, opacity: mia ? 1 : 0.5, zIndex: pide ? 3 : 2,
      transform: apretada ? "scale(1.18)" : "none", boxShadow: pide ? `0 0 ${sep * 0.35}px 3px ${COL_PIDE}aa` : "none", fontFamily: UI_FONT, lineHeight: 1, color: llena || estado ? "#fff" : "#d0d0d6", textShadow: llena ? "0 1px 3px #000" : "none" }}>
      {(nombres || pide) && <span style={{ fontSize: Math.max(9, sep * (nombre.length > 2 ? 0.22 : 0.26)), fontWeight: 800 }}>{nombre}<span style={{ fontSize: "0.72em", opacity: 0.8 }}>{octDe(t.b, fuelle)}</span></span>}
      {pide && nota && nota.dedo ? <span aria-label={`dedo ${nota.dedo}`} style={{ position: "absolute", right: -7, top: -7, width: 18, height: 18, borderRadius: 9, background: "#101012", color: COL_PIDE, border: `1.5px solid ${COL_PIDE}`, boxSizing: "border-box", fontSize: 11, fontWeight: 800, display: "grid", placeItems: "center" }}>{nota.dedo}</span> : null}
    </div>
  );
}

/** Las barras. Cada una entra por el costado de SU mano, viaja en la inclinación de ese teclado y llega al borde de la tecla justo cuando hay que tocarla; mientras la nota dura, se consume ahí. */
export function LluviaInclinada({ viva, clk, activa, enc, w, h }) {
  const cv = useRef(null);
  useEffect(() => {
    const c = cv.current; if (!c || !enc) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const ctx = c.getContext("2d"), r = (enc.sep * DIBUJO) / 2, ancho = Math.max(9, enc.sep * 0.36), giro = { izq: Math.atan2(enc.rumbo.izq.y, enc.rumbo.izq.x), der: -Math.atan2(enc.rumbo.der.y, -enc.rumbo.der.x) };
    let raf = 0;
    const pinta = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
      const p = viva.current.prep;
      if (p && activa) {
        const rate = (p.tempo * viva.current.vel) / 60, lead = LEAD_SEG * rate, ani = ANILLO_SEG * rate, bt = clk.current.bt;
        const una = (n, otra) => {
          const t = enc.teclas.get(n.id), dt = n.t - bt; if (!t || dt + n.d <= 1e-6 || dt > lead) return;
          const izq = t.mano === "izq", largo = Math.max(10, pista(t, enc.rumbo[t.mano], w) - r - 3), px = (q) => (Math.max(0, Math.min(1, q / lead)) * largo), a = px(dt), b = px(dt + n.d);   // de la tecla hacia afuera
          const col = otra ? "#b9bcc4" : nc(LAT[n.lat] || n.lat), suena = dt < 0;
          ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(giro[t.mano]); ctx.scale(izq ? -1 : 1, 1);   // acá el eje x sale de la tecla hacia el costado de su mano
          if (!suena && a > 4) { ctx.globalAlpha = otra ? 0.12 : 0.3; ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(r + 3, 0); ctx.lineTo(r + 3 + a, 0); ctx.stroke(); }   // el hilo que dice a qué tecla va
          const g = Math.max(suena ? 0 : 8, b - a);
          if (g > 1) {
            ctx.globalAlpha = (suena ? 0.95 : 0.6 + 0.35 * (1 - dt / lead)) * (otra ? 0.5 : 1); ctx.fillStyle = col; ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 1.2;
            ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(r + 3 + a, -ancho / 2, g, ancho, Math.min(ancho / 2, g / 2)); else ctx.rect(r + 3 + a, -ancho / 2, g, ancho); ctx.fill(); ctx.stroke();
          }
          if (!otra && !suena && dt <= ani) { const f = 1 - dt / ani; ctx.globalAlpha = 0.35 + 0.65 * f; ctx.strokeStyle = COL_PIDE; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r * (1.15 + 0.9 * (1 - f)), 0, Math.PI * 2); ctx.stroke(); }
          ctx.restore();
        };
        // De la última a la primera: dos teclas en línea comparten camino, y la que toca antes se ve encima
        for (const [l, otra] of [[p.otras || [], true], [p.notas, false]]) for (let i = l.length - 1; i >= 0; i--) una(l[i], otra);
        ctx.globalAlpha = 1;
      }
      raf = requestAnimationFrame(pinta);
    };
    raf = requestAnimationFrame(pinta);
    return () => cancelAnimationFrame(raf);
  }, [viva, clk, activa, enc, w, h]);
  return <canvas ref={cv} data-lluvia="" style={{ position: "absolute", left: 0, top: 0, width: w, height: h, zIndex: 1, pointerEvents: "none" }} />;
}

const caja = { display: "flex", alignItems: "center", gap: 6, padding: 4, borderRadius: 14, background: "rgba(11,11,12,.85)", border: "1px solid #333338" };
/** Con los teclados encastrados, a la vista mientras no suena la canción: la inclinación (de a 5°) y qué mano va más arriba. */
export function Posicion({ grados, alta, poner, boton, claro }) {
  const chico = { ...boton, minHeight: 42, padding: "0 10px", fontSize: 13 };
  return (
    <div data-posicion="" style={{ display: "grid", gap: 6, justifyItems: "start", fontFamily: UI_FONT }}>
      <div role="group" aria-label="Inclinación de los teclados" style={caja}>
        <button type="button" data-inclina="-" disabled={grados <= INC_MIN} onClick={() => poner({ grados: Math.max(INC_MIN, grados - 5) })} style={{ ...chico, minWidth: 42, fontSize: 20, opacity: grados <= INC_MIN ? 0.35 : 1 }} aria-label="Menos inclinación">−</button>
        <span data-grados={grados} style={{ minWidth: 104, textAlign: "center", fontSize: 13, fontWeight: 700, color: TONO.texto }}>Inclinación <span style={{ fontVariantNumeric: "tabular-nums" }}>{grados}°</span></span>
        <button type="button" data-inclina="+" disabled={grados >= INC_MAX} onClick={() => poner({ grados: Math.min(INC_MAX, grados + 5) })} style={{ ...chico, minWidth: 42, fontSize: 20, opacity: grados >= INC_MAX ? 0.35 : 1 }} aria-label="Más inclinación">+</button>
      </div>
      <div role="radiogroup" aria-label="Qué mano va más arriba" style={caja}>
        <span style={{ padding: "0 4px 0 8px", fontSize: 13, color: TONO.suave }}>Más arriba</span>
        {[["izq", "Izquierda"], ["igual", "Parejas"], ["der", "Derecha"]].map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={alta === v} data-alta={v} onClick={() => poner({ alta: v })} style={alta === v ? { ...claro, minHeight: 42, padding: "0 10px", fontSize: 13 } : chico}>{t}</button>)}
      </div>
    </div>
  );
}
