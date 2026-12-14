// AdministracionTab-4 (etapa 5: Contenido; etapa 4: Estadísticas; etapa 3: Habilitaciones y Profesores) (6-dic-2026) — el inicio de la Administración (sólo administrador): puertas grandes a lo que ya existe.
// Lo que todavía no está (profesores, habilitaciones, estadísticas, contenido) se dice con su etapa, en gris, y no se puede tocar.
// No decide nada: `irA` lo pasa App.jsx. Plan: PROPUESTA-ALUMNO-ADMIN.md.
import { UI_FONT } from "../../shared/ui/tema.js";
import { useGente } from "../../shared/useHabilitaciones.js";

const PUERTAS = [
  { id: "cuentas", icono: "👥", titulo: "Cuentas", texto: "Invitar, activar y dar de baja personas; cambiar su rol.", enlace: "/usuarios.html" },
  { id: "niveles", icono: "🪜", titulo: "Niveles", texto: "Qué trae cada nivel (Principiante, Intermedio, Avanzado): herramientas y ejercicios. Y verlo como alumno.", tab: "niveles" },
  { id: "habilitaciones", icono: "✔", titulo: "Habilitaciones", texto: "Lo que proponen los profesores, para aprobar; y lo que tiene cada alumno.", tab: "habilitaciones" },
  { id: "profesores", icono: "🎓", titulo: "Profesores", texto: "Qué profesor acompaña a cada alumno y qué herramientas puede dar cada profesor.", tab: "profesores" },
  { id: "estadisticas", icono: "📈", titulo: "Estadísticas", texto: "Cuánto practica cada alumno, con qué herramientas y cómo le va.", tab: "estadisticas" },
  { id: "contenido", icono: "♫", titulo: "Contenido", texto: "Canciones (las de los alumnos, para publicar) y los dedos de la Práctica guiada.", tab: "contenido" },
  { id: "organizador", icono: "☰", titulo: "Alumnos y clases", texto: "Clases, tareas, el avance y las herramientas de cada alumno.", tab: "alumnos" },
  { id: "avanzado", icono: "⚙", titulo: "Avanzado", texto: "Lo técnico: Ejecución, editor del bandoneón y el ajuste del retraso.", tab: "avanzado" },
];
const PRONTO = [];   // lo que todavía no está (se dice con su etapa); hoy está todo lo planeado para esta vista
const tarjeta = { textAlign: "left", background: "#131315", border: "1px solid #2a2a2e", borderRadius: 16, padding: "18px 16px", color: "#ececec", cursor: "pointer", textDecoration: "none", display: "block" };

export function AdministracionTab({ irA, acciones }) {
  const g = useGente();
  const hab = window.__HAB, pendientes = hab && !g.cargando && !g.error ? g.personas.filter((p) => p.rol === "alumno" && hab.H.pendiente(g.hab[p.id])).length : 0;
  return (
    <div className="stagger" style={{ fontFamily: UI_FONT }}>
      <h2 style={{ fontFamily: "'Libre Baskerville',serif", fontSize: 20, fontWeight: 700, color: "#f2d77a", margin: "4px 0 4px" }}>Administración</h2>
      <p style={{ fontSize: 12.5, color: "#8a8a90", margin: "0 0 14px" }}>Desde acá se gestiona el sitio. Practicar y los menús de siempre están en «Practicar».</p>
      {acciones && <div style={{ margin: "0 0 16px" }}>{acciones}</div>}
      <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
        {PUERTAS.map((p) => {
          const cuerpo = (<><span style={{ fontSize: 24 }}>{p.icono}</span><span style={{ display: "block", fontSize: 16, fontWeight: 700, margin: "6px 0 3px" }}>{p.titulo}{p.id === "habilitaciones" && pendientes > 0 && <span className="insignia-pendientes" style={{ marginLeft: 8, fontSize: 11, padding: "2px 8px", borderRadius: 999, background: "#f2d77a", color: "#0a0a0b" }}>{pendientes} por aprobar</span>}</span><span style={{ display: "block", fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.45 }}>{p.texto}</span></>);
          return p.enlace
            ? <a key={p.id} href={p.enlace} className="puerta-admin" style={tarjeta}>{cuerpo}</a>
            : <button key={p.id} className="puerta-admin" onClick={() => irA(p.tab)} style={tarjeta}>{cuerpo}</button>;
        })}
      </div>
      {PRONTO.length > 0 && (<>
        <p style={{ fontSize: 10.5, letterSpacing: ".16em", textTransform: "uppercase", color: "#6a6a70", margin: "22px 0 8px" }}>Próximamente</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {PRONTO.map(([t, e]) => (
            <span key={t} aria-disabled="true" style={{ fontSize: 12, padding: "7px 12px", borderRadius: 999, border: "1px dashed #2a2a2e", color: "#6a6a70" }}>{t} · {e}</span>
          ))}
        </div>
      </>)}
    </div>
  );
}
