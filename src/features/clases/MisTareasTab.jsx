// MisTareas-2 (23-dic-2026): lo que el alumno tiene para hacer, leído de la base (public/cuenta/clases-datos.js). Lo que marca como hecho queda en su cuenta y lo ve su profesor.
// onGuiada({serie, ejId, fuelle, tareaId}) abre ESE ejercicio en la Práctica guiada; onCancion({cancion, modo, tareaId}) abre la canción.
// onEntrenador(e): sólo si esa persona tiene el Entrenador habilitado.
// `alumno`: undefined = quien mira; un uid o "" en «Ver como», donde nada se guarda.
import { useEffect, useState } from "react";
import { descEj } from "./org.jsx";
import { CHROMATIC } from "../../shared/teoria/notas.js";
import { nc } from "../../shared/teoria/color.js";
import { txtSobre } from "../../shared/teoria/etiquetas.js";
import { TONO, uiPill, uiPlay } from "../../shared/ui/tema.js";
import { useClases } from "../../shared/tareas/useClases.js";

const texto = { fontSize: 14.5, color: TONO.suave, lineHeight: 1.5 };
/** Lo que hace falta para abrir un ejercicio de una clase tal como lo ve el alumno (lo usa también «Probar»). */
export const abrirEjercicio = (c, e, k, { onGuiada, onCancion }) => (e.tipo === "cancion"
  ? onCancion({ cancion: e.cancion, modo: e.modo, fuelle: e.fuelleCancion, tareaId: e.id })
  : onGuiada({ serie: "tarea-" + c.id, ejId: `tarea-${c.id}-${k}`, fuelle: e.fuelle === "cierra" ? "cierra" : "abre", tareaId: e.id }));

export function MisTareasTab({ alumno, onGuiada, onCancion, onEntrenador = null }) {
  const { clases, error, api, recargar } = useClases(alumno, true);
  const [hechas, setHechas] = useState({}), uid = !api ? "" : alumno === undefined ? api.yo.id : alumno;
  useEffect(() => { let vivo = true; if (api && uid) api.hechas(uid).then((h) => { if (vivo) setHechas(h); }).catch(() => {}); return () => { vivo = false; }; }, [api, uid]);
  const marcar = (id) => { const si = !hechas[id]; setHechas({ ...hechas, [id]: si }); if (api && alumno === undefined) api.marcar(id, si).catch(() => setHechas((h) => ({ ...h, [id]: !si }))); };

  return (
    <div data-tareas>
      <h2 style={{ fontSize: 24, fontWeight: 750, letterSpacing: "-0.02em", color: TONO.texto, margin: "0 0 14px" }}>Mis tareas</h2>
      {!clases && <p style={texto}>Cargando…</p>}
      {error && <p role="alert" style={{ ...texto, color: TONO.mal }}>No se pudieron traer tus tareas. Revisá la conexión. <button onClick={recargar} style={uiPill(false, { fontSize: 13.5, padding: "9px 13px" })}>Reintentar</button></p>}
      {clases && !error && !clases.length && <p style={texto}>Todavía no tenés tareas. Cuando tu profesor te deje una, la vas a ver acá.</p>}
      {(clases || []).map((c) => (
        <section key={c.id} data-clase={c.id} style={{ background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 14, padding: 14, marginBottom: 12 }}>
          <h3 data-nombre style={{ fontSize: 16.5, fontWeight: 700, color: TONO.texto, margin: "0 0 8px" }}>{c.nombre}</h3>
          {c.ejercicios.map((e, k) => (
            <div key={e.id} data-tarea={e.id} style={{ padding: "12px 0", borderTop: `1px solid ${TONO.linea}` }}>
              <p style={{ margin: "0 0 9px", fontSize: 15, lineHeight: 1.45, color: TONO.texto, opacity: hechas[e.id] ? .55 : 1 }}>{k + 1}. <span data-nombre={e.tipo === "texto" ? "" : undefined}>{descEj(e)}</span></p>
              {e.indic && <p data-nombre style={{ ...texto, margin: "0 0 9px", whiteSpace: "pre-wrap" }}>{e.indic}</p>}
              {e.ruta && e.ruta.some((p) => p.d) && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
                  {e.ruta.map((p, i) => { const col = nc(CHROMATIC[p.pc]); return <span key={i} style={{ background: col, color: txtSobre(col), borderRadius: 8, padding: "4px 8px", fontSize: 13, fontWeight: 700, textAlign: "center" }}>{p.n}{p.d && <span title="Dedo" style={{ display: "block", fontSize: 12 }}>☝{p.d}</span>}</span>; })}
                </div>
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {e.tipo !== "texto" && <button onClick={() => abrirEjercicio(c, e, k, { onGuiada, onCancion })} style={uiPlay(false, { fontSize: 14, padding: "10px 18px", minHeight: 42 })}>▶ Practicar</button>}
                {onEntrenador && (e.tipo === "escala" || e.tipo === "acorde") && <button onClick={() => onEntrenador(e)} style={uiPill(false, { fontSize: 13.5, padding: "10px 14px", minHeight: 42 })}>En el Entrenador</button>}
                <button aria-pressed={!!hechas[e.id]} onClick={() => marcar(e.id)} style={uiPill(!!hechas[e.id], { fontSize: 13.5, padding: "10px 14px", minHeight: 42 })}>{hechas[e.id] ? "✓ Hecha" : "Marcar hecha"}</button>
              </div>
            </div>
          ))}
        </section>
      ))}
      {clases && clases.length > 0 && <p style={{ fontSize: 13, color: TONO.tenue }}>Tu profesor ve lo que marcás como hecho.</p>}
    </div>
  );
}
