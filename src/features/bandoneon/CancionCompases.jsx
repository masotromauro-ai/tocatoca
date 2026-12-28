// CancionCompases-1 (28-dic-2026, compases-1): elegir compases para repetir y, al terminar una vuelta en Ritmo, lo que más costó con el botón para repetirlo.
// Qué costó y cuándo un tramo ya sale lo decide shared/bandoneon/compases.js; las vueltas las lleva useCancion.js.
import { LIMPIAS } from "../../shared/bandoneon/compases.js";
import { UI_FONT } from "../../shared/ui/tema.js";

export const nombreTramo = (r) => (r.desde === r.hasta ? `compás ${r.desde}` : `compases ${r.desde} a ${r.hasta}`);
const AZUL = "#4aa3ff", NARANJA = "#ff8a3d", ROJO = "#ff6b5e";

/** La tira de compases (⏱ Modo): se toca el primero y el último. Debajo de cada número, si abre, cierra o las dos cosas. */
export function ElegirCompases({ g, boton, claro }) {
  const r = g.repite, uno = r && r.desde === r.hasta, dificil = (n) => g.costaron.some((t) => n >= t.desde && n <= t.hasta);
  const toca = (n) => { g.pausar(); g.repetir(uno && n !== r.desde ? { desde: Math.min(n, r.desde), hasta: Math.max(n, r.desde) } : uno ? null : { desde: n, hasta: n }); };
  return (
    <div data-compases style={{ display: "grid", gap: 8 }}>
      <p style={{ margin: 0, fontSize: 13, color: "#a8a8ae", lineHeight: 1.45 }}>{r ? <span data-tramo="">{`Se repiten: ${nombreTramo(r)}, hasta que salgan ${LIMPIAS} vueltas limpias.`}</span> : "Tocá el primer compás y el último. Se repiten hasta que salgan."}</p>
      {(g.costaron.length > 0 || r) && <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {g.costaron.map((t) => { const on = r && r.desde === t.desde && r.hasta === t.hasta; return <button key={t.desde} type="button" data-costo={t.desde + "-" + t.hasta} aria-pressed={!!on} onClick={() => { g.pausar(); g.repetir(t); }} style={{ ...(on ? claro : boton), borderColor: ROJO }}>{`Te costó: ${nombreTramo(t)}`}</button>; })}
        {r && <button type="button" data-entera="" onClick={() => { g.pausar(); g.repetir(null); }} style={boton}>Toda la canción</button>}
      </div>}
      <div role="group" aria-label="Compases" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(46px, 1fr))", gap: 6, maxHeight: 224, overflowY: "auto", touchAction: "pan-y" }}>
        {g.compases.map((c) => { const on = !!r && c.n >= r.desde && c.n <= r.hasta; return (
          <button key={c.n} type="button" data-compas={c.n} disabled={!c.notas} aria-pressed={on} aria-label={`Compás ${c.n}`} onClick={() => toca(c.n)}
            style={{ fontFamily: UI_FONT, minHeight: 46, padding: "4px 0", borderRadius: 10, cursor: c.notas ? "pointer" : "default", opacity: c.notas ? 1 : 0.35, border: `2px solid ${dificil(c.n) ? ROJO : "#2a2a2e"}`, background: on ? "#ececec" : "#121214", color: on ? "#101012" : "#ececec" }}>
            <span style={{ display: "block", fontSize: 15, fontWeight: 700, lineHeight: 1.1 }}>{c.n}</span>
            <span aria-hidden style={{ display: "block", height: 14, fontSize: 13, lineHeight: "14px", fontWeight: 800 }}>{c.abre && <span style={{ color: on ? "#1766b8" : AZUL }}>⟵</span>}{c.cierra && <span style={{ color: on ? "#b14f10" : NARANJA }}>⟶</span>}</span>
          </button>); })}
      </div>
      <p style={{ margin: 0, fontSize: 12, color: "#9a9aa0" }}><span style={{ color: AZUL }}>⟵</span> <span>abriendo</span> · <span style={{ color: NARANJA }}>⟶</span> <span>cerrando</span></p>
    </div>
  );
}

/** Al terminar: qué costó, el pasaje que más falló y un botón para repetir ese pedacito. Si ya se estaba repitiendo, cómo volver a la canción. */
export function LoQueCosto({ r, g, boton }) {
  const fuerte = { ...boton, background: "#ffd400", borderColor: "#ffd400", color: "#101012", fontWeight: 750 };
  const sigue = g.repite ? g.costaron.filter((t) => t.desde !== g.repite.desde || t.hasta !== g.repite.hasta) : r.modo === "ritmo" ? r.dificil.tramos : [];
  const p = !g.repite && r.modo === "ritmo" && r.dificil.pasaje, a = p && r.notas[p.de], b = p && r.notas[p.a];
  if (!g.repite && !sigue.length) return r.modo === "ritmo" && r.dificil.lento ? <p style={{ fontSize: 14, color: "#ffd400", margin: "0 0 14px" }}>Fue muy rápido para empezar. Probá más despacio y ahí vemos qué compases cuestan.</p> : null;
  return (
    <div data-lo-que-costo style={{ margin: "0 0 14px", display: "grid", gap: 8, justifyItems: "center" }}>
      {!g.repite && <p style={{ margin: 0, fontSize: 15, color: "#ececec", lineHeight: 1.45 }}>{`Lo que más costó: ${sigue.map(nombreTramo).join(" · ")}.`}{a && b && <><br /><span data-pasaje style={{ color: "#b8b8be", fontSize: 14 }}><span>El pasaje más difícil:</span> <b>{a.sub}</b> → <b>{b.sub}</b></span></>}</p>}
      {sigue.slice(0, 2).map((t, k) => <button key={t.desde} type="button" data-repetir={t.desde + "-" + t.hasta} onClick={() => g.repetir(t)} style={k || g.repite ? boton : fuerte}>{`↻ Repetir ${nombreTramo(t)}`}</button>)}
      {g.repite && <button type="button" data-entera="" onClick={() => g.repetir(null)} style={fuerte}>▶ Ahora la canción entera</button>}
    </div>
  );
}

/** Al abrir una canción que ya se tocó: lo que quedó costando, a un toque. */
export const RetomarCompases = ({ g, boton }) => (
  <button type="button" data-retomar="" onClick={() => g.repetir(g.costaron[0])} style={{ ...boton, width: "100%", borderColor: "#ffd400" }}>{`↻ La última vez te costó: ${nombreTramo(g.costaron[0])}`}</button>
);
