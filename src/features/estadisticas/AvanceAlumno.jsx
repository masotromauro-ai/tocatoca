// AvanceAlumno-2 (8-dic-2026: suma el Acordeón, AcordeonAlumno.jsx) · AvanceAlumno-1 (7-dic-2026) — el avance de UN alumno: cuánto practicó, con qué, qué notas le cuestan y cómo viene por semana.
// Todo sale de lo que ya se guarda por día (progreso/{uid}/dias); nada se escribe. Cuentas: public/cuenta/estadisticas.js.
import { useEffect, useState } from "react";
import { personasDe } from "../../shared/compartida.js";
import { CancionesAlumno } from "./CancionesAlumno.jsx";
import { F, COLOR, tarjeta, boton, Dato, Seccion, Barras, Semanas } from "./estUi.jsx";
import { AcordeonAlumno } from "./AcordeonAlumno.jsx";

export function AvanceAlumno({ fila, volver }) {
  const { E } = window.__EST, { alumno, r } = fila;
  const nombre = alumno.nombre || (alumno.mail || "").split("@")[0];
  const sinNada = !r.ult;
  const [d, setD] = useState(null);   // progreso/{uid}: los compases que le cuestan y el acordeón (una lectura para los dos)
  useEffect(() => {
    const x = window.__EST; if (!x || !x.leer.perfil) return undefined;
    let vivo = true; setD(null);
    x.leer.perfil(alumno.id).then((p) => { if (vivo) setD(p || null); }).catch(() => {});
    return () => { vivo = false; };
  }, [alumno.id]);
  return (
    <div style={{ fontFamily: F }} className="avance-alumno">
      {volver && <><button onClick={volver} style={{ ...boton(false), marginBottom: 12 }}>‹ Volver a la lista</button>
      <h3 style={{ margin: 0, fontSize: 18, color: "#ececec" }}>{nombre}</h3></>}
      <p style={{ margin: "3px 0 14px", fontSize: 12.5, color: "#8a8a90" }}>Última vez: {E.hace(r.sinEntrar)}{r.racha > 1 ? ` · racha de ${r.racha} días` : ""}</p>
      {d && !personasDe(alumno) && <CancionesAlumno cuestan={d.cuestan} />}
      {sinNada ? <p style={{ fontSize: 13, color: "#9a9aa0" }}>Todavía no hay práctica en los últimos 56 días.</p> : (
        <>
          <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))" }}>
            <Dato valor={Math.round(r.min7)} rotulo="minutos esta semana" nota={`${Math.round(r.min30)} en 30 días`} />
            <Dato valor={r.dias7} rotulo="días de práctica esta semana" nota={`${r.dias30} en 30 días`} />
            <Dato valor={E.pct(r.prec)} rotulo="de aciertos (30 días)" nota={r.aciertos + r.fallos ? `${r.aciertos} de ${r.aciertos + r.fallos} respuestas` : "todavía sin respuestas"} color={COLOR[E.estado(r.prec, r.aciertos + r.fallos)]} />
            <Dato valor={r.ingresos30} rotulo="veces que entró (30 días)" />
          </div>
          <Seccion>Minutos por semana (8 semanas)</Seccion>
          <div style={tarjeta}><Semanas semanas={r.semanas} /></div>
          <Seccion>Qué usa (30 días)</Seccion>
          <div style={tarjeta}><Barras filas={r.porHerr.map((h) => ({ id: h.id, etiqueta: E.nombreHerramienta(h.id), valor: Math.round(h.min * 10) / 10 }))} vacio="Todavía no usó nada en los últimos 30 días." /></div>
          <Seccion>Cómo le va con cada nota (30 días)</Seccion>
          <div style={{ ...tarjeta, display: "grid", gridTemplateColumns: "repeat(6,1fr)", gap: 6 }}>
            {r.notas.map((n, i) => {
              const e = E.estado(n.prec, n.a + n.f);
              return (
                <div key={i} title={n.a + n.f ? `${n.a} bien, ${n.f} mal` : "sin respuestas"} style={{ textAlign: "center", padding: "6px 2px", borderRadius: 8, border: `1px solid ${COLOR[e]}`, background: e === "sin" ? "transparent" : COLOR[e] + "22" }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#ececec" }}>{E.NOTAS[i]}</div>
                  <div style={{ fontSize: 10.5, color: "#9a9aa0" }}>{E.pct(n.prec)}</div>
                </div>
              );
            })}
          </div>
          {r.flojas.length > 0 && <p style={{ fontSize: 12.5, color: "#f2d77a", margin: "8px 0 0" }}>Le cuestan: {r.flojas.map((n) => E.NOTAS[n.nota] + " (" + E.pct(n.prec) + ")").join(", ")}.</p>}
          {r.ejercicios.length > 0 && (
            <>
              <Seccion>Ejercicios con más errores</Seccion>
              <div style={tarjeta}><Barras unidad=" errores" filas={r.ejercicios.map((x) => ({ id: x.id, etiqueta: x.id.replace(/-/g, " "), valor: x.f }))} /></div>
            </>
          )}
        </>
      )}
      <AcordeonAlumno alumno={alumno} docs={fila.docs || []} hoy={window.__EST.E.hoyLocal()} d={d} />
    </div>
  );
}
