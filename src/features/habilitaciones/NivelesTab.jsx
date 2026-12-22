// NivelesTab-2 (11-dic-2026: las herramientas se marcan en desarrollo) · NivelesTab-1 (10-dic-2026, niveles-1, Mauro: «el administrador del sitio desarrolla paquetes de funciones o habilita ejercicios para cada uno de
// los niveles. Esto tiene que quedar bien claro en la interfaz del administrador») — Administración → «Niveles».
// Por nivel (Principiante, Intermedio, Avanzado): qué herramientas trae y qué series de la Práctica guiada se le ofrecen. Se guarda en
// `config/niveles` (un documento; reglas v17). La cuenta es public/cuenta/niveles.js; el criterio, para Mariano, en GUIA-NIVELES.md.
import { useEffect, useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { catalogo } from "../../shared/bandoneon/guiada-series.js";
import { F, tarjeta, boton, Titulo, Aviso, Chip, Interruptor, listaHerramientas } from "./habUi.jsx";

const SERIES = catalogo().filter((s) => s.grupo !== "profesor");
const pequeno = { margin: "0 0 6px", fontSize: 14, fontWeight: 700, color: "#cfcfd4" };

export function NivelesTab({ verComoNivel }) {
  const hab = window.__HAB, H = hab && hab.H, N = niveles();
  const [paq, setPaq] = useState(null), [guardado, setGuardado] = useState(""), [elegido, setElegido] = useState("inicial");
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  useEffect(() => {
    let vivo = true;
    if (!hab || !N) return;
    hab.api.niveles().then((c) => { if (!vivo) return; const p = N.paquetes(c); setPaq(p); setGuardado(JSON.stringify(p)); })
      .catch((e) => vivo && setMsg({ t: motivo(e), mal: true }));
    return () => { vivo = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!hab || !N) return <Aviso>Cargando…</Aviso>;
  if (!paq) return msg.t ? <Aviso mal>{msg.t}</Aviso> : <Aviso>Cargando los niveles…</Aviso>;

  const p = paq[elegido], cambiado = JSON.stringify(paq) !== guardado;
  const poner = (cambio) => setPaq((x) => ({ ...x, [elegido]: { ...x[elegido], ...cambio } }));
  const alternarHerr = (id) => poner({ extras: H.alternar(p.extras, id) });
  const todas = !p.series.length;
  const serieOn = (s) => todas || p.series.includes(s.id) || p.series.includes("g:" + s.grupo);
  const alternarGrupo = (g) => {
    const k = "g:" + g, sin = p.series.filter((x) => x !== k && !SERIES.some((s) => s.grupo === g && s.id === x));
    poner({ series: p.series.includes(k) ? sin : [...sin, k] });
  };
  const alternarSerie = (s) => {
    if (p.series.includes("g:" + s.grupo)) {   // estaba todo el grupo: queda el grupo sin esta
      poner({ series: [...p.series.filter((x) => x !== "g:" + s.grupo), ...SERIES.filter((o) => o.grupo === s.grupo && o.id !== s.id).map((o) => o.id)] });
    } else poner({ series: p.series.includes(s.id) ? p.series.filter((x) => x !== s.id) : [...p.series, s.id] });
  };
  const guardar = async () => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try {
      const d = await hab.api.guardarNiveles(paq);
      window.__NIVELES_CFG = d || paq; window.dispatchEvent(new Event("bm-hab"));
      setGuardado(JSON.stringify(paq)); setMsg({ t: "Listo: los alumnos de cada nivel ya ven su paquete.", mal: false });
    } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };
  const info = N.NIVELES.find((n) => n.id === elegido);
  const herramientas = listaHerramientas(H);

  return (
    <div className="stagger" style={{ fontFamily: F, maxWidth: 720 }}>
      <Titulo sub="Lo que trae cada nivel: el alumno lo elige al registrarse y vos o su profesor lo pueden cambiar en su ficha.">Niveles</Titulo>
      <details data-como-funciona style={{ ...tarjeta, marginBottom: 12 }} open={!window.__NIVELES_CFG}>
        <summary style={{ cursor: "pointer", fontWeight: 700, fontSize: 14 }}>Cómo funciona (tres capas que se suman)</summary>
        <ol style={{ margin: "10px 0 0", paddingLeft: 20, fontSize: 13, lineHeight: 1.6, color: "#cfcfd4" }}>
          <li><b>Lo básico</b>, que tiene todo alumno: Práctica guiada, Canciones, Mis tareas, Colores y Quintas.</li>
          <li><b>El paquete de su nivel</b>, que armás acá: herramientas y qué ejercicios de la Práctica guiada se le ofrecen.</li>
          <li><b>Lo que le suma o le quita su profesor</b> (o vos) a él solo, en su ficha, y las tareas que le deja. Las tareas se abren siempre, aunque el ejercicio no esté en su nivel.</li>
        </ol>
        <p style={{ margin: "8px 0 0", fontSize: 12.5, color: "#9a9aa0", lineHeight: 1.5 }}>Lo de su nivel y lo que le suma su profesor se juntan; para un alumno puntual, en su ficha, se le puede además agregar o quitar ejercicios y herramientas. Un alumno sin nivel (las cuentas viejas) cuenta como Principiante: todos arrancan con la versión simple. Lo que puede dar cada profesor se elige en Profesores. La guía completa está en GUIA-NIVELES.md.</p>
      </details>

      <div role="tablist" aria-label="Nivel" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {N.NIVELES.map((n) => (
          <button key={n.id} role="tab" aria-selected={elegido === n.id} data-nivel-edita={n.id} onClick={() => setElegido(n.id)}
            style={{ ...boton(), fontSize: 14, padding: "10px 16px", ...(elegido === n.id ? { borderColor: "#f2d77a", color: "#f2d77a", background: "#1a1810" } : {}) }}>{n.etiqueta}</button>
        ))}
      </div>

      <div style={tarjeta}>
        <p style={{ margin: "0 0 10px", fontSize: 13, color: "#9a9aa0" }}>{info.texto} <span style={{ color: "#6a6a70" }}>(lo que lee el alumno al registrarse)</span></p>
        <button className="ver-como-nivel" data-ver-nivel={elegido} onClick={() => verComoNivel(elegido)} disabled={cambiado} style={{ ...boton(), fontSize: 14, padding: "10px 16px" }}>👁 Ver el sitio como un alumno {info.etiqueta}</button>
        {cambiado && <Aviso>Guardá los cambios para verlos como alumno.</Aviso>}

        <p style={{ ...pequeno, marginTop: 16 }}>Herramientas que trae</p>
        <p style={{ margin: "0 0 8px", fontSize: 12, color: "#9a9aa0", lineHeight: 1.45 }}><span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#c9a227", marginRight: 6 }} />Todas están en desarrollo: de base ningún nivel trae una; sumalas para quienes las vayan a probar.</p>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
          {p.extras.length ? p.extras.map((id) => <Chip key={id} color="#2dd4bf">{H.etiquetaDe(id)}</Chip>) : <Chip>Sólo lo básico</Chip>}
        </div>
        {herramientas.map((c) => (
          <Interruptor key={c.id} on={H.estaOn(p.extras, c.id)} onClick={() => alternarHerr(c.id)} titulo={(c.icono ? c.icono + " " : "") + c.etiqueta} texto={c.texto} sangria={c.modo}
            etiqueta={c.modo ? "Entrenador · " + c.etiqueta : c.etiqueta} clase={c.modo ? "interruptor interruptor-modo" : "interruptor"} />
        ))}

        <p style={{ ...pequeno, marginTop: 18 }}>Ejercicios de la Práctica guiada</p>
        <Interruptor on={todas} clase="interruptor serie-todas" titulo="Todos los ejercicios" texto={todas ? "Se le ofrecen todas las series, menos «Escala y acordes» (avanzado): para sumarla a este nivel, apagá esto y elegí los grupos." : "Apagado: sólo las que elijas abajo."}
          onClick={() => poner({ series: todas ? N.GRUPOS_GUIADA.slice(0, 1).map(([g]) => "g:" + g) : [] })} />
        {!todas && N.GRUPOS_GUIADA.map(([g, nombre]) => {
          const del = SERIES.filter((s) => s.grupo === g), cuantas = del.filter(serieOn).length;
          return (
            <div key={g} data-grupo-nivel={g}>
              <Interruptor on={p.series.includes("g:" + g)} onClick={() => alternarGrupo(g)} titulo={nombre} texto={`${cuantas} de ${del.length} series`} clase="interruptor serie-grupo" />
              <details style={{ margin: "0 0 4px 28px" }}>
                <summary style={{ cursor: "pointer", fontSize: 12, color: "#8a8a90", padding: "4px 0" }}>Elegir de a una</summary>
                {del.map((s) => <Interruptor key={s.id} sangria on={serieOn(s)} onClick={() => alternarSerie(s)} titulo={s.titulo} clase="interruptor serie-una" />)}
              </details>
            </div>
          );
        })}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
          <button className="guardar-niveles" disabled={ocupado || !cambiado} onClick={guardar} style={boton("ok")}>Guardar los niveles</button>
          <button className="nivel-base" disabled={ocupado} onClick={() => poner({ extras: H.limpiar(N.PAQUETES_BASE[elegido].extras), series: [...N.PAQUETES_BASE[elegido].series] })} style={boton()}>Volver al paquete de base de {info.etiqueta}</button>
        </div>
      </div>
      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
    </div>
  );
}
