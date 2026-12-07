// MisAlumnosTab-1 (6-dic-2026) — «Mis alumnos»: quién tiene qué y la ficha de cada uno (etapa 3), y al lado las clases y tareas del Organizador.
// El profesor ve sólo a SUS alumnos (`usuarios/{uid}.docente`); el administrador, a todos. El Organizador llega por `organizador` (App.jsx
// lo arma: un feature no importa de otro). Plan: PROPUESTA-ALUMNO-ADMIN.md.
import { useState } from "react";
import { useGente } from "../../shared/useHabilitaciones.js";
import { FichaAlumno } from "./FichaAlumno.jsx";
import { F, tarjeta, boton, nombreDe, Titulo, Chip, Aviso, Herramientas } from "./habUi.jsx";

export function MisAlumnosTab({ organizador, verComo, avance, previa = false }) {
  const [sec, setSec] = useState("habilitaciones");
  const [abierto, setAbierto] = useState(null);
  const g = useGente();
  const hab = window.__HAB, H = hab && hab.H, yo = hab && hab.api.yo;
  const alumnos = !H ? [] : g.personas.filter((p) => p.rol === "alumno" && p.activo === true && (yo.rol === "admin" || p.docente === yo.id))
    .sort((a, b) => nombreDe(a).localeCompare(nombreDe(b), "es"));
  const profesor = (p) => g.personas.find((x) => x.id === p.docente);
  const sel = alumnos.find((a) => a.id === abierto);
  const segmento = (id, rot) => (
    <button key={id} aria-pressed={sec === id} onClick={() => { setSec(id); setAbierto(null); }}
      style={{ ...boton(), ...(sec === id ? { background: "#17171a", borderColor: "#ececec", color: "#ececec" } : {}) }}>{rot}</button>
  );
  return (
    <div className="stagger" style={{ fontFamily: F }}>
      <Titulo sub={previa ? "Vista previa de lo que ve un profesor (acá aparecen todos los alumnos). Nada se guarda." : yo && yo.rol === "admin" ? "Todos los alumnos. Lo que habilitás vale al instante." : "Tus alumnos. Lo que proponés vale cuando el administrador lo aprueba."}>Mis alumnos</Titulo>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>{segmento("habilitaciones", "Herramientas")}{segmento("avance", "Avance")}{segmento("clases", "Clases y tareas")}</div>

      {sec === "clases" && organizador}
      {sec === "avance" && avance}
      {sec === "habilitaciones" && (
        g.cargando ? <Aviso>Cargando…</Aviso>
        : g.error ? <Aviso mal>{g.error}</Aviso>
        : sel ? <FichaAlumno key={sel.id} alumno={sel} doc={g.hab[sel.id]} profesor={profesor(sel)} volver={() => setAbierto(null)} verComo={verComo} recargar={g.recargar} previa={previa} />
        : !alumnos.length ? <Aviso>{yo.rol === "admin" ? "Todavía no hay alumnos activos." : "Todavía no tenés alumnos asignados: el administrador te los asigna (Administración → Profesores)."}</Aviso>
        : (
          <div style={{ display: "grid", gap: 8 }}>
            {alumnos.map((a) => {
              const d = g.hab[a.id], ped = H.pendiente(d), p = profesor(a);
              return (
                <button key={a.id} className="fila-alumno" onClick={() => setAbierto(a.id)}
                  style={{ ...tarjeta, textAlign: "left", cursor: "pointer", display: "block", width: "100%" }}>
                  <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                    <b style={{ fontSize: 15 }}>{nombreDe(a)}</b>
                    {ped ? <Chip color="#f2d77a">⏳ Pendiente</Chip> : null}
                  </span>
                  {yo.rol === "admin" && <span style={{ display: "block", fontSize: 11.5, color: "#8a8a90", margin: "2px 0 6px" }}>{p ? "Profesor: " + nombreDe(p) : "Sin profesor"}</span>}
                  <span style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}><Herramientas ids={H.vigente(d).extras} H={H} /></span>
                </button>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
