// Seguimiento.jsx (acordeon-2, 8-dic-2026) — lo que se ve arriba de la pestaña Acordeón: la META de minutos de hoy (y la semana), cómo van los
// ejercicios y «mi canción». Sólo dibuja; las cuentas son de shared/acordeon/acordeon.js y los datos, de useAvanceAcordeon.js.
// Mauro, 8-dic-2026: «objetivo de tiempo de práctica con la versión virtual del instrumento, un seguimiento del progreso en los ejercicios planteados y
// el progreso en el aprendizaje de alguna canción que ella eligió».
import { uiLabel, uiPlay } from "../../shared/ui/tema.js";
import { METAS } from "../../shared/acordeon/acordeon.js";

const caja = { background: "#141416", border: "1px solid #26262b", borderRadius: 14, padding: 14 };
const DIAS = ["D", "L", "M", "M", "J", "V", "S"];
const diaSemana = (iso) => { const [y, m, d] = iso.split("-").map(Number); return DIAS[new Date(y, m - 1, d).getDay()]; };

/** Una barra simple (sin animación: respeta «reducir movimiento» por no moverse). */
function Barra({ valor, max, color = "#2dd4bf", alto = 12 }) {
  const p = max > 0 ? Math.min(100, Math.round((valor / max) * 100)) : 0;
  return <div role="progressbar" aria-valuemin={0} aria-valuemax={max} aria-valuenow={valor} style={{ height: alto, borderRadius: 99, background: "#26262b", overflow: "hidden" }}><div style={{ width: p + "%", height: "100%", background: color }} /></div>;
}

export function Seguimiento({ av, dias, ejercicios, nivel, niveles, dominados, cambiarMeta, enCuenta, tocarCancion, escucharCancion, partes = [] }) {
  const hoy = dias[dias.length - 1] || { min: 0 }, llego = hoy.min >= av.meta, c = av.cancion;
  return (
    <div style={{ display: "grid", gap: 10, gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
      <div style={{ ...caja, borderColor: llego ? "#2dd4bf" : "#26262b" }} aria-live="polite">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
          <span style={uiLabel}>Práctica de hoy</span>
          <label style={{ fontSize: 12, color: "#9a9aa2" }}>meta{" "}
            <select aria-label="Meta de minutos por día" value={av.meta} onChange={(e) => cambiarMeta(Number(e.target.value))} style={{ background: "#0e0e10", color: "#ececec", border: "1px solid #3a3a40", borderRadius: 8 }}>
              {METAS.map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </label>
        </div>
        <p style={{ margin: "6px 0", fontSize: 22, fontWeight: 800 }}>{hoy.min} <span style={{ fontSize: 14, color: "#9a9aa2", fontWeight: 600 }}>de {av.meta} minutos</span>{llego ? " ✓" : ""}</p>
        <Barra valor={hoy.min} max={av.meta} />
        <div style={{ display: "flex", gap: 6, marginTop: 10 }} aria-label="Los últimos 7 días">
          {dias.map((d) => <div key={d.dia} title={d.dia + ": " + d.min + " min"} style={{ flex: 1, textAlign: "center", fontSize: 11, color: "#9a9aa2" }}>
            <div style={{ height: 22, borderRadius: 6, background: d.llego ? "#2dd4bf" : d.min ? "#2dd4bf55" : "#26262b", marginBottom: 3 }} />{diaSemana(d.dia)}</div>)}
        </div>
        <p style={{ margin: "8px 0 0", fontSize: 12, color: "#8a8a90" }}>Cuentan los minutos tocando en esta pestaña.{enCuenta ? "" : " (Sin conexión con la cuenta: se guarda en este aparato.)"}</p>
      </div>
      <div style={caja}>
        <span style={uiLabel}>Ejercicios</span>
        <p style={{ margin: "6px 0", fontSize: 22, fontWeight: 800 }}>Nivel {nivel} <span style={{ fontSize: 14, color: "#9a9aa2", fontWeight: 600 }}>de {niveles}</span></p>
        <Barra valor={dominados} max={ejercicios} color="#f2d77a" />
        <p style={{ margin: "8px 0 0", fontSize: 13, color: "#c9c9cf" }}>{dominados} de {ejercicios} ejercicios con ★★★</p>
      </div>
      <div style={caja}>
        <span style={uiLabel}>Mi canción</span>
        {!c ? <p style={{ margin: "8px 0 0", color: "#c9c9cf" }}>Todavía no elegiste. En «Canciones», tocá ☆ en la que quieras aprender.</p> : (<>
          <p style={{ margin: "6px 0", fontSize: 18, fontWeight: 800 }}>{c.titulo}</p>
          <Barra valor={c.mejor} max={100} color="#a78bfa" />
          <p style={{ margin: "8px 0", fontSize: 13, color: "#c9c9cf" }}>{c.intentos ? `Mejor vuelta: ${c.mejor} % limpia · la última: ${c.ultima} % · ${c.intentos} ${c.intentos === 1 ? "vuelta" : "vueltas"}` : "Todavía no la tocaste entera."}</p>
          {c.historial.length > 1 && <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 36, marginBottom: 8 }} aria-label="Cómo viene, día por día">
            {c.historial.map((h) => <div key={h.d} title={h.d + ": " + h.p + " %"} style={{ flex: 1, height: Math.max(3, h.p * 0.36), background: "#a78bfa", borderRadius: 3 }} />)}</div>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" style={uiPlay(false)} onClick={escucharCancion}>Escuchar</button>
            <button type="button" style={uiPlay(true)} onClick={tocarCancion}>Tocar</button>
          </div>
          {partes.length > 0 && <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }} aria-label="De a una parte">
            {partes.map((p) => <button key={p.nombre} type="button" onClick={p.tocar} style={{ background: "#0e0e10", color: "#c9c9cf", border: "1px solid #3a3a40", borderRadius: 99, padding: "6px 10px", fontSize: 12, minHeight: 36 }}>{p.nombre}</button>)}
          </div>}
        </>)}
      </div>
    </div>
  );
}
