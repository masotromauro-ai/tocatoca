// CancionesAlumno-1 (28-dic-2026) — qué compases le cuestan a UN alumno en cada canción, para preparar la clase. Lee progreso/{uid}.cuestan (lo escribe useCuestan.js al terminar una vuelta en Ritmo).
import { tarjeta, Seccion } from "./estUi.jsx";
import { leerCuestan } from "../../shared/bandoneon/compases.js";

const DIA = 86400000;
const nombre = (t) => (t.desde === t.hasta ? `compás ${t.desde}` : `compases ${t.desde} a ${t.hasta}`);
export function CancionesAlumno({ cuestan }) {
  const lista = leerCuestan(cuestan), { E } = window.__EST;
  if (!lista.length) return null;
  return (
    <div data-cuestan>
      <Seccion>Canciones: los compases que le cuestan</Seccion>
      <ul style={{ ...tarjeta, listStyle: "none", margin: 0, display: "grid", gap: 12 }}>
        {lista.map((c) => (
          <li key={c.id} data-cuestan-cancion={c.id}>
            <span data-nombre style={{ display: "block", fontSize: 14, fontWeight: 700, color: "#ececec" }}>{c.titulo}</span>
            {c.tramos.length ? <span style={{ display: "block", fontSize: 14, color: "#f2d77a", marginTop: 2 }}>{c.tramos.map(nombre).join(" · ")}</span>
              : <span style={{ display: "block", fontSize: 14, color: "#7fd49b", marginTop: 2 }}>Sin compases difíciles en la última vuelta.</span>}
            {c.pasaje && <span style={{ display: "block", fontSize: 13, color: "#b8b8be", marginTop: 2 }}><span>El pasaje más difícil:</span> <b>{c.pasaje.de}</b> → <b>{c.pasaje.a}</b></span>}
            <span style={{ display: "block", fontSize: 12.5, color: "#8a8a90", marginTop: 2 }}>{`En Ritmo, al ${Math.round(c.vel * 100)} % de velocidad`} · {E.hace(Math.max(0, Math.floor((Date.now() - c.en) / DIA)))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
