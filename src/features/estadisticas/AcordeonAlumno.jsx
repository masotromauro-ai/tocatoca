// AcordeonAlumno-1 (8-dic-2026) — el Acordeón de UN alumno, para quien lo acompaña (profesor o administrador): la meta de minutos y cómo viene
// la semana, el nivel y los ejercicios dominados, y «su canción». Mauro, 8-dic-2026: «objetivo de tiempo de práctica… seguimiento del progreso en los
// ejercicios… y en alguna canción que eligió». Lee progreso/{uid} (una lectura; la regla `veAvance` ya lo deja) y usa los días que ya trajo Estadísticas.
// La cuenta es la misma que ve el alumno: `resumen` de shared/acordeon/acordeon.js. Nada se escribe.
import { useEffect, useState } from "react";
import { tarjeta, Dato, Seccion } from "./estUi.jsx";
import { resumen } from "../../shared/acordeon/acordeon.js";

export function AcordeonAlumno({ uid, docs, hoy }) {
  const [a, setA] = useState(undefined);   // undefined: cargando · null: no usa el Acordeón
  useEffect(() => {
    const x = window.__EST; if (!x || !x.leer.perfil) { setA(null); return; }
    let vivo = true;
    x.leer.perfil(uid).then((d) => { if (vivo) setA(d && d.acordeon ? d.acordeon : null); }).catch(() => { if (vivo) setA(null); });
    return () => { vivo = false; };
  }, [uid]);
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
