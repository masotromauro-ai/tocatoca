// ProfesoresTab-1 (6-dic-2026) — Administración → «Profesores»: a quién le da clase cada profesor (`usuarios/{uid}.docente`).
// Sólo administrador. Un administrador también puede ser profesor. Quien tiene profesor lo ve en «Mis alumnos» y puede proponerle herramientas.
import { useState } from "react";
import { useGente, motivo } from "../../shared/useHabilitaciones.js";
import { F, tarjeta, nombreDe, Titulo, Aviso } from "./habUi.jsx";

export function ProfesoresTab() {
  const g = useGente();
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const hab = window.__HAB, H = hab && hab.H;
  if (g.cargando) return <Aviso>Cargando…</Aviso>;
  if (g.error) return <Aviso mal>{g.error}</Aviso>;
  const alumnos = g.personas.filter((p) => p.rol === "alumno" && p.activo === true).sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  const profes = H.posiblesProfesores(g.personas);
  const cuantos = (id) => alumnos.filter((a) => a.docente === id).length;
  const asignar = async (a, id) => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try { await hab.api.asignarProfesor(a.id, id); setMsg({ t: nombreDe(a) + (id ? " ahora tiene a " + nombreDe(profes.find((p) => p.id === id)) + " de profesor." : " quedó sin profesor."), mal: false }); await g.recargar(); }
    catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  return (
    <div className="stagger" style={{ fontFamily: F }}>
      <Titulo sub="Elegí quién acompaña a cada alumno. Su profesor puede proponerle herramientas; vos aprobás.">Profesores</Titulo>
      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "0 0 12px" }}>
        {profes.map((p) => <span key={p.id} style={{ fontSize: 12, padding: "4px 10px", borderRadius: 999, border: "1px solid #2a2a2e", color: "#cfcfd4" }}>{nombreDe(p)} · {cuantos(p.id)}</span>)}
      </div>
      {!alumnos.length ? <Aviso>Todavía no hay alumnos activos.</Aviso> : (
        <div style={{ display: "grid", gap: 8 }}>
          {alumnos.map((a) => (
            <label key={a.id} className="fila-profesor" style={{ ...tarjeta, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <b style={{ fontSize: 14.5 }}>{nombreDe(a)}</b>
              <select aria-label={"Profesor de " + nombreDe(a)} disabled={ocupado} value={a.docente || ""} onChange={(e) => asignar(a, e.target.value)}
                style={{ padding: "8px 10px", borderRadius: 10, border: "1px solid #2a2a2e", background: "#0e0e10", color: "#ececec", fontSize: 14, fontFamily: F, minWidth: 160 }}>
                <option value="">Sin profesor</option>
                {profes.map((p) => <option key={p.id} value={p.id}>{nombreDe(p)}{p.rol === "admin" ? " (administrador)" : ""}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
