// EstadisticasTab-1 (7-dic-2026) — el tablero de avance (etapa 4 de PROPUESTA-ALUMNO-ADMIN.md). El administrador ve a todos los alumnos
// (Administración → Estadísticas); el profesor, sólo a los suyos (Mis alumnos → Avance). Nada se escribe: se lee lo que cada alumno ya guarda por día.
// Uso de la base: un documento por día de práctica y alumno, de los últimos 56 días (≤ 56 lecturas por alumno cada vez que se abre o se toca «Actualizar»).
import { useState } from "react";
import { useAvance } from "../../shared/useAvance.js";
import { F, COLOR, tarjeta, boton, Dato, Seccion, Barras } from "./estUi.jsx";
import { AvanceAlumno } from "./AvanceAlumno.jsx";

export function EstadisticasTab({ alcance = "mios" }) {
  const a = useAvance(alcance);
  const [orden, setOrden] = useState("practica"), [abierto, setAbierto] = useState(null), [prof, setProf] = useState("");
  const x = window.__EST, E = x && x.E;
  if (a.cargando) return <p style={{ fontFamily: F, fontSize: 12.5, color: "#9a9aa0" }}>Cargando el avance…</p>;
  if (a.error) return <p role="alert" style={{ fontFamily: F, fontSize: 12.5, color: "#e08a84" }}>{a.error}</p>;
  const profes = alcance === "todos" ? [...new Set(a.filas.map((f) => f.alumno.docente || ""))] : [];
  const nombreDe = (id) => (id ? (a.personas.find((p) => p.id === id) || {}).nombre || "—" : "Sin profesor");
  const filas = E.ordenar(a.filas.filter((f) => !prof || (f.alumno.docente || "") === (prof === "-" ? "" : prof)), orden);
  const g = E.resumirGrupo(filas);
  const fila = filas.find((f) => f.alumno.id === abierto);
  if (fila) return <AvanceAlumno fila={fila} volver={() => setAbierto(null)} />;
  return (
    <div className="stagger" style={{ fontFamily: F }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, flexWrap: "wrap", margin: "4px 0 14px" }}>
        <div>
          <h2 style={{ fontFamily: "'Inter',system-ui,sans-serif", fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: "#f0f0f2", margin: 0 }}>{alcance === "todos" ? "Estadísticas" : "Avance de tus alumnos"}</h2>
          <p style={{ fontSize: 12.5, color: "#8a8a90", margin: "4px 0 0", lineHeight: 1.5 }}>Lo que practicaron en los últimos 30 días, sacado de lo que cada uno guarda por día. {alcance === "todos" ? "" : "Sólo ves a tus alumnos."}</p>
        </div>
        <button onClick={a.actualizar} style={boton(false)}>↻ Actualizar</button>
      </div>
      {!a.filas.length ? <p style={{ fontSize: 13, color: "#9a9aa0" }}>{alcance === "todos" ? "Todavía no hay alumnos activos." : "Todavía no tenés alumnos asignados: el administrador te los asigna (Administración → Profesores)."}</p> : (
        <>
          {alcance === "todos" && profes.length > 1 && (
            <label style={{ fontSize: 12.5, color: "#9a9aa0", display: "block", marginBottom: 10 }}>Ver a los alumnos de{" "}
              <select aria-label="Filtrar por profesor" value={prof} onChange={(e) => setProf(e.target.value)} style={{ padding: "6px 8px", borderRadius: 8, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 13 }}>
                <option value="">todos los profesores</option>
                {profes.map((id) => <option key={id || "-"} value={id || "-"}>{nombreDe(id)}</option>)}
              </select>
            </label>
          )}
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))" }}>
            <Dato valor={`${g.activos} de ${g.total}`} rotulo="practicaron esta semana" />
            <Dato valor={Math.round(g.min7)} rotulo="minutos de práctica esta semana" />
            <Dato valor={E.pct(g.prec)} rotulo="de aciertos (30 días)" color={COLOR[E.estado(g.prec, g.prec === null ? 0 : 1)]} />
            <Dato valor={g.inactivos.length} rotulo="sin practicar hace una semana o más" color={g.inactivos.length ? "#f2d77a" : undefined} nota={g.inactivos.map((f) => f.alumno.nombre).join(", ")} />
          </div>
          {g.herramientas.length > 0 && <><Seccion>Lo más usado (minutos, 30 días)</Seccion><div style={tarjeta}><Barras filas={g.herramientas.slice(0, 6).map((h) => ({ id: h.id, etiqueta: E.nombreHerramienta(h.id), valor: Math.round(h.min) }))} /></div></>}
          <Seccion>Alumnos</Seccion>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
            {Object.entries(E.ORDENES).map(([k, o]) => <button key={k} aria-pressed={orden === k} onClick={() => setOrden(k)} style={boton(orden === k)}>{o.etiqueta}</button>)}
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {filas.map((f) => (
              <button key={f.alumno.id} className="fila-avance" onClick={() => setAbierto(f.alumno.id)} style={{ ...tarjeta, textAlign: "left", cursor: "pointer", display: "block", width: "100%" }}>
                <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                  <b style={{ fontSize: 15 }}>{f.alumno.nombre || (f.alumno.mail || "").split("@")[0]}</b>
                  <span style={{ fontSize: 11.5, color: E.inactivo(f.r) ? "#f2d77a" : "#8a8a90" }}>{E.hace(f.r.sinEntrar)}</span>
                </span>
                <span style={{ display: "flex", gap: 14, flexWrap: "wrap", marginTop: 6, fontSize: 12.5, color: "#cfcfd4" }}>
                  <span>{Math.round(f.r.min7)} min esta semana</span><span>{f.r.dias7} {f.r.dias7 === 1 ? "día" : "días"}</span>
                  <span style={{ color: COLOR[E.estado(f.r.prec, f.r.aciertos + f.r.fallos)] }}>{E.pct(f.r.prec)} de aciertos</span>
                </span>
              </button>
            ))}
          </div>
          {a.fallaron.length > 0 && <p style={{ fontSize: 11.5, color: "#e08a84" }}>No se pudo leer el avance de {a.fallaron.length} {a.fallaron.length === 1 ? "alumno" : "alumnos"}.</p>}
        </>
      )}
    </div>
  );
}
