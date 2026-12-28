// AcordeonAlumno-1 (8-dic-2026) — el Acordeón de UN alumno, para quien lo acompaña (profesor o administrador): la meta de minutos y cómo viene
// la semana, el nivel y los ejercicios dominados, y «su canción». Mauro, 8-dic-2026: «objetivo de tiempo de práctica… seguimiento del progreso en los
// ejercicios… y en alguna canción que eligió». Lee progreso/{uid} (una lectura; la regla `veAvance` ya lo deja) y usa los días que ya trajo Estadísticas.
// La cuenta es la misma que ve el alumno: `resumen` de shared/acordeon/acordeon.js. Nada se escribe.
import { useEffect, useState } from "react";
import { tarjeta, Dato, Seccion } from "./estUi.jsx";
import { resumen } from "../../shared/acordeon/acordeon.js";
import { personasDe, leerDe, diasDe } from "../../shared/compartida.js";

export function AcordeonAlumno({ alumno, docs, hoy }) {
  const uid = alumno.id, personas = personasDe(alumno);
  const [d, setD] = useState(null);
  useEffect(() => {
    const x = window.__EST; if (!x || !x.leer.perfil) return;
    let vivo = true;
    x.leer.perfil(uid).then((d) => { if (vivo) setD(d || null); }).catch(() => {});
    return () => { vivo = false; };
  }, [uid]);
  if (!d) return null;
  if (!personas) return <Acordeon a={d.acordeon} docs={docs} hoy={hoy} />;
  // compartida-1: una cuenta que usan dos personas, cada una por separado (los totales de arriba son de la cuenta entera)
  return personas.map((p) => { const suyos = diasDe(d, p.id), n = resumir7(suyos, hoy);
    return <div key={p.id} data-avance-persona={p.id} style={{ marginTop: 22 }}><h4 data-nombre style={{ margin: 0, fontSize: 16, color: "#ececec" }}>{p.nombre}</h4>
      <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "#9a9aa0" }}>{`${n} min en 7 días`}</p><Acordeon a={leerDe(d, personas, p.id).acordeon} docs={suyos} hoy={hoy} /></div>; });
}
const resumir7 = (docs, hoy) => Math.round(window.__EST.E.resumir(docs, hoy).min7);

function Acordeon({ a, docs, hoy }) {
  if (!a) return null;
  const r = resumen(a, docs, hoy), c = r.cancion;
  return (
    <>
      <Seccion>Acordeón</Seccion>
      <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))" }}>
        <Dato valor={r.hoy + " / " + r.meta} rotulo="minutos hoy / meta" nota={`${r.semana} min en 7 días`} />
        <Dato valor={r.diasConMeta + " de 7"} rotulo="días que llegó a la meta" />
        <Dato valor={"Nivel " + r.nivel} rotulo={"de " + r.niveles} nota={`${r.dominados} de ${r.ejercicios} ejercicios dominados`} />
        <Dato valor={c && c.intentos ? c.mejor + " %" : "—"} rotulo={c ? "mejor vuelta de «" + c.titulo + "»" : "todavía sin canción elegida"} nota={c && c.intentos ? `${c.intentos} vueltas · la última ${c.ultima} %` : ""} />
      </div>
      <div style={{ ...tarjeta, marginTop: 8, display: "flex", gap: 6 }} aria-label="Minutos de acordeón, los últimos 7 días">
        {r.dias.map((d) => <div key={d.dia} title={d.dia + ": " + d.min + " min"} style={{ flex: 1, textAlign: "center", fontSize: 10.5, color: "#9a9aa0" }}>
          <div style={{ height: 18, borderRadius: 5, background: d.llego ? "#2dd4bf" : d.min ? "#2dd4bf55" : "#26262b", marginBottom: 3 }} />{d.dia.slice(8)}</div>)}
      </div>
      {r.siguiente && <p style={{ fontSize: 12.5, color: "#9a9aa0", margin: "8px 0 0" }}>Le toca: {r.siguiente}.</p>}
    </>
  );
}
