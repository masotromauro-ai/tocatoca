// AjusteAlumno-1 (21-dic-2026, simple-1, Mauro: «pasemos a la versión simplificada para todos los alumnos dando al profesor o administrador la capacidad de agregar o quitar
// funcionalidades al alumno: herramientas, ejercicios…»): en la ficha de un alumno, lo que ve DE SU NIVEL y se le puede quitar o devolver, y los ejercicios que se le pueden sumar.
// Se guarda en `habilitaciones/{uid}.series` y `.sacar` (reglas v19); vale al instante, para el administrador y para el profesor del alumno; queda en el registro.
// La cuenta (qué ve, qué se guarda) es public/cuenta/niveles.js; acá sólo se dibuja.
import { useState } from "react";
import { motivo } from "../../shared/useHabilitaciones.js";
import { catalogo } from "../../shared/bandoneon/guiada-series.js";
import { tarjeta, boton, Aviso, Interruptor } from "./habUi.jsx";

const TODAS = catalogo().filter((s) => s.grupo !== "profesor");

export function AjusteAlumno({ alumno, doc, nivel, cfg, previa = false, recargar }) {
  const { api, H, N } = window.__HAB;
  const aj = N.ajusteDe(doc), paquete = N.paquetes(cfg)[N.nivelEfectivo(nivel)].extras;
  const inicial = () => new Set(TODAS.filter((s) => N.serieVale(N.seriesDe(nivel, cfg, aj.series, aj.sacar), s)).map((s) => s.id));
  const [ve, setVe] = useState(inicial), [quitadas, setQuitadas] = useState(() => paquete.filter((x) => aj.sacar.includes(x)));
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const nuevo = () => { const d = N.ajusteDeVisibles(nivel, cfg, ve, TODAS); return { series: d.series, sacar: [...d.sacar, ...quitadas] }; };
  const n = nuevo(), sin = JSON.stringify(n) === JSON.stringify({ series: aj.series, sacar: aj.sacar.filter((x) => TODAS.some((s) => s.id === x) || paquete.includes(x)) });
  const alternarSerie = (id) => setVe((v) => { const o = new Set(v); if (o.has(id)) o.delete(id); else o.add(id); return o; });
  const alternarGrupo = (g) => setVe((v) => { const ids = TODAS.filter((s) => s.grupo === g).map((s) => s.id), todas = ids.every((i) => v.has(i)), o = new Set(v); ids.forEach((i) => (todas ? o.delete(i) : o.add(i))); return o; });
  const guardar = async () => {
    if (previa) { setMsg({ t: "Es una vista previa: no se guarda nada.", mal: false }); return; }
    setOcupado(true); setMsg({ t: "", mal: false });
    try { const c = await api.guardarAjuste(alumno, doc, n); setMsg({ t: c ? "Listo: el alumno ya ve lo nuevo." : "Sin cambios.", mal: false }); await recargar(); }
    catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  const volver = () => { setVe(inicial()); setQuitadas(paquete.filter((x) => aj.sacar.includes(x))); setMsg({ t: "", mal: false }); };
  const pequeno = { margin: "12px 0 4px", fontSize: 10.5, letterSpacing: ".14em", textTransform: "uppercase", color: "#6a6a70" };

  return (
    <div data-ajuste-alumno="" style={{ ...tarjeta, marginTop: 12 }}>
      <p style={{ margin: "0 0 4px", fontSize: 13.5, fontWeight: 700, color: "#ececec" }}>Agregarle o quitarle ejercicios y herramientas</p>
      <p style={{ margin: "0 0 4px", fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.5 }}>Todos los alumnos empiezan con la versión simple de su nivel. Acá le <b>prendés</b> un ejercicio que su nivel no trae o le <b>apagás</b> uno que sí trae; sólo cambia a este alumno.</p>
      {paquete.length > 0 && <>
        <p style={pequeno}>Herramientas que trae su nivel</p>
        {paquete.map((id) => <Interruptor key={id} on={!quitadas.includes(id)} etiqueta={"Herramienta " + H.etiquetaDe(id)} titulo={H.etiquetaDe(id)} texto={quitadas.includes(id) ? "Quitada a este alumno" : "Por su nivel"} clase="ajuste-sw ajuste-herr"
          onClick={() => setQuitadas((q) => (q.includes(id) ? q.filter((x) => x !== id) : [...q, id]))} />)}
      </>}
      <p style={pequeno}>Ejercicios de la Práctica guiada</p>
      {N.GRUPOS_GUIADA.map(([g, nombre]) => {
        const del = TODAS.filter((s) => s.grupo === g), cuantas = del.filter((s) => ve.has(s.id)).length;
        return (
          <div key={g} data-ajuste-grupo={g}>
            <Interruptor on={cuantas === del.length} onClick={() => alternarGrupo(g)} titulo={nombre} texto={`${cuantas} de ${del.length} ejercicios`} clase="ajuste-sw ajuste-grupo" etiqueta={"Grupo " + nombre} />
            <details style={{ margin: "0 0 4px 28px" }}>
              <summary style={{ cursor: "pointer", fontSize: 12, color: "#8a8a90", padding: "4px 0" }}>Elegir de a uno</summary>
              {del.map((s) => <Interruptor key={s.id} sangria on={ve.has(s.id)} onClick={() => alternarSerie(s.id)} titulo={s.titulo} texto={N.serieVale(N.seriesDe(nivel, cfg), s) ? "" : "Fuera de su nivel"} clase="ajuste-sw ajuste-serie" etiqueta={"Ejercicio " + s.titulo} />)}
            </details>
          </div>
        );
      })}
      <p style={{ margin: "8px 0 0", fontSize: 11.5, color: "#8a8a90" }}>Las tareas que le deje su profesor se abren siempre.</p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        <button className="guardar-ajuste" disabled={ocupado || sin} onClick={guardar} style={boton("ok")}>Guardar</button>
        {!sin && <button disabled={ocupado} onClick={volver} style={boton()}>Descartar</button>}
      </div>
      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
    </div>
  );
}
