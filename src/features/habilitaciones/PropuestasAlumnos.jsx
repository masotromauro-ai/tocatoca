// PropuestasAlumnos-1 (8-dic-2026) — «Mis alumnos» → Propuestas: qué conviene proponerle a cada alumno, de un vistazo.
// Mauro, 8-dic-2026: «que Mauro tenga dentro de BandoMaps la visualización de propuestas de ejercicios para los alumnos que dependen de él».
// Lee por alumno sus días y su avance (window.__EST: `leer.dias`, `leer.perfil`; reglas `veAvance`, nada nuevo) y la cuenta es shared/propuestas.js.
// Nada se escribe: proponer o habilitar sigue en «Herramientas» (la ficha) y las tareas en «Clases y tareas».
import { useEffect, useState } from "react";
import { propuestas } from "../../shared/propuestas.js";
import { tarjeta, boton, nombreDe, Chip, Aviso, Herramientas } from "./habUi.jsx";

function Una({ alumno, extras, H, abrir, verComo }) {
  const [d, setD] = useState(undefined);   // undefined: cargando · {r, acordeon, docs, hoy} · null: no se pudo
  useEffect(() => {
    const x = window.__EST; if (!x) { setD(null); return; }
    let vivo = true;
    const hoy = x.E.hoyLocal(), desde = x.E.desdeLectura(hoy);
    Promise.all([x.leer.dias(alumno.id, desde).catch(() => []), x.leer.perfil ? x.leer.perfil(alumno.id).catch(() => ({})) : Promise.resolve({})])
      .then(([docs, perfil]) => { if (vivo) setD({ r: x.E.resumir(docs, hoy), acordeon: (perfil && perfil.acordeon) || null, docs, hoy }); })
      .catch(() => vivo && setD(null));
    return () => { vivo = false; };
  }, [alumno.id]);
  const lista = d ? propuestas({ ...d, extras }) : [];
  return (
    <div style={{ ...tarjeta }} className="propuestas-alumno">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <b style={{ fontSize: 16 }}>{nombreDe(alumno)}</b>
        <span style={{ fontSize: 12, color: "#8a8a90" }}>{d && d.r ? "Última vez: " + window.__EST.E.hace(d.r.sinEntrar) + " · " + Math.round(d.r.min7) + " min esta semana" : ""}</span>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", margin: "6px 0 10px" }}><Herramientas ids={extras} H={H} /></div>
      {d === undefined ? <p style={{ fontSize: 13, color: "#9a9aa0", margin: 0 }}>Cargando…</p>
        : d === null ? <p style={{ fontSize: 13, color: "#e08a84", margin: 0 }}>No se pudo leer su avance.</p>
        : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 8 }}>
            {lista.map((p) => (
              <li key={p.id} style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                <span aria-hidden="true" style={{ width: 22, textAlign: "center", fontSize: 15 }}>{p.icono}</span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: "block", fontSize: 14, fontWeight: 700, color: p.importante ? "#f2d77a" : "#ececec" }}>{p.texto}</span>
                  {p.detalle && <span style={{ display: "block", fontSize: 12.5, color: "#9a9aa0", marginTop: 2 }}>{p.detalle}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button style={boton()} onClick={() => abrir(alumno.id)}>Herramientas</button>
        {verComo && <button style={boton()} onClick={() => verComo({ id: alumno.id, nombre: nombreDe(alumno), extras, perfil: H.perfilDe(extras) === "personalizado" ? "a medida" : H.PERFILES[H.perfilDe(extras)].etiqueta })}>Ver como {nombreDe(alumno)}</button>}
      </div>
    </div>
  );
}

export function PropuestasAlumnos({ alumnos, hab, H, abrir, verComo }) {
  if (!window.__EST) return <Aviso>Las propuestas salen del avance de cada alumno, que ven su profesor y el administrador.</Aviso>;
  if (!alumnos.length) return <Aviso>No hay alumnos en esta lista.</Aviso>;
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <p style={{ fontSize: 12.5, color: "#8a8a90", margin: 0 }}>Sale de lo que cada uno practicó (56 días) y de su avance en el Acordeón. <Chip color="#f2d77a">amarillo</Chip> = para mirar primero.</p>
      {alumnos.map((a) => <Una key={a.id} alumno={a} extras={H.vigente(hab[a.id]).extras} H={H} abrir={abrir} verComo={verComo} />)}
    </div>
  );
}
