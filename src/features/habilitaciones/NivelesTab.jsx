// NivelesTab-3 (26-dic-2026, Mauro: «tildando una lista de las disponibles… por el paquete de todos los alumnos, o todos los alumnos de intermedio, principiantes o avanzados»): una lista para tildar
// (ListaAccesos.jsx), la misma que tiene la ficha de cada alumno, y arriba a quién se le arma: Todos, o un nivel. «Todos» no es otro paquete: tilda o destilda en los tres a la vez.
// Se guarda en `config/niveles` (un documento, lo escribe el administrador; reglas v17). La cuenta: shared/accesos.js y public/cuenta/niveles.js; el criterio, en GUIA-NIVELES.md.
import { useEffect, useMemo, useState } from "react";
import { motivo, niveles } from "../../shared/useHabilitaciones.js";
import { SERIES, aPaquete, mismas, poner, secciones, tildadas } from "../../shared/accesos.js";
import { BarraGuardar, ListaAccesos } from "./ListaAccesos.jsx";
import { F, tarjeta, boton, Titulo, Aviso } from "./habUi.jsx";

export function NivelesTab({ verComoNivel }) {
  const hab = window.__HAB, H = hab && hab.H, N = niveles();
  const [paq, setPaq] = useState(null), [guardado, setGuardado] = useState(null), [elegido, setElegido] = useState("todos");
  const [ocupado, setOcupado] = useState(false), [msg, setMsg] = useState({ t: "", mal: false });
  const lista = useMemo(() => (H && N ? secciones(H, N) : []), [H, N]);
  const deCfg = (c) => Object.fromEntries(N.IDS_NIVEL.map((n) => [n, tildadas(H, N, n, c)]));
  useEffect(() => {
    let vivo = true;
    if (!hab || !N) return;
    hab.api.niveles().then((c) => { if (!vivo) return; const p = deCfg(c); setPaq(p); setGuardado(p); })
      .catch((e) => vivo && setMsg({ t: motivo(e), mal: true }));
    return () => { vivo = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!hab || !N) return <Aviso>Cargando…</Aviso>;
  if (!paq) return msg.t ? <Aviso mal>{msg.t}</Aviso> : <Aviso>Cargando los niveles…</Aviso>;

  const cuales = elegido === "todos" ? N.IDS_NIVEL : [elegido], info = N.NIVELES.find((n) => n.id === elegido);
  const cambiado = N.IDS_NIVEL.some((n) => !mismas(paq[n], guardado[n]));
  const vacio = N.NIVELES.find((n) => !SERIES.some((s) => paq[n.id].has(s.id)));   // sin un solo ejercicio, «Practicar» no tendría qué abrir
  const con = (id) => cuales.filter((n) => paq[n].has(id));
  const on = (id) => { const c = con(id).length; return c === cuales.length ? true : c ? "parte" : false; };
  const nota = (id) => (on(id) === "parte" ? "Sólo " + con(id).map(N.etiquetaNivel).join(" y ").replace(/y(?= I)/, "e") : "");
  const cambiar = (f) => { setMsg({ t: "", mal: false }); setPaq((p) => ({ ...p, ...Object.fromEntries(cuales.map((n) => [n, f(p[n], n)])) })); };
  const guardar = async () => {
    setOcupado(true); setMsg({ t: "", mal: false });
    try {
      const doc = Object.fromEntries(N.IDS_NIVEL.map((n) => [n, aPaquete(H, N, paq[n])]));
      await hab.api.guardarNiveles(doc);
      window.__NIVELES_CFG = doc; window.dispatchEvent(new Event("bm-hab"));
      setGuardado(paq); setMsg({ t: "Listo: los alumnos de cada nivel ya ven su paquete.", mal: false });
    } catch (e) { setMsg({ t: motivo(e), mal: true }); } finally { setOcupado(false); }
  };

  return (
    <div className="stagger" style={{ fontFamily: F, maxWidth: 720 }}>
      <Titulo sub="Tildá lo que viene de entrada. Después, en la página de cada alumno, vos o su profesor le agregan o le quitan cosas a él solo.">Qué trae cada nivel</Titulo>
      <div role="tablist" aria-label="Para quién" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
        {[{ id: "todos", etiqueta: "Todos los alumnos" }, ...N.NIVELES].map((n) => (
          <button key={n.id} role="tab" aria-selected={elegido === n.id} data-nivel-edita={n.id} onClick={() => setElegido(n.id)}
            style={{ ...boton(), fontSize: 14, padding: "10px 16px", ...(elegido === n.id ? { borderColor: "#f2d77a", color: "#f2d77a", background: "#1a1810" } : {}) }}>{n.etiqueta}</button>
        ))}
      </div>
      <div style={tarjeta}>
        <p style={{ margin: 0, fontSize: 13, color: "#a8a8ae", lineHeight: 1.5 }}>{info ? <><span>Así se describe este nivel al registrarse:</span> <span>{info.texto}</span></> : "Lo que tildes o destildes acá cambia en los tres niveles a la vez."}</p>
        <ListaAccesos secciones={lista} on={on} nota={nota} poner={(ids, si) => cambiar((v) => poner(v, ids, si))} />
        <p style={{ margin: "12px 0 0", fontSize: 12.5, color: "#a8a8ae", lineHeight: 1.5 }}>Mis tareas, Mensajes y Calibrar los tienen todos. Las tareas que deja el profesor se abren siempre, aunque el ejercicio no esté tildado.</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
          <button className="nivel-base" disabled={ocupado} onClick={() => cambiar((_, n) => tildadas(H, N, n, null))} style={boton()}>Volver a como venía</button>
          {info && <button className="ver-como-nivel" data-ver-nivel={elegido} onClick={() => verComoNivel(elegido)} disabled={cambiado} style={boton()}>👁 Ver el sitio como un alumno {info.etiqueta}</button>}
        </div>
        {cambiado && info && <Aviso>Guardá los cambios para verlos como alumno.</Aviso>}
        <BarraGuardar flota={cambiado}>
          {vacio && <Aviso mal>Cada nivel necesita al menos un ejercicio de la Práctica guiada. Falta en: {vacio.etiqueta}.</Aviso>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="guardar-niveles" disabled={ocupado || !cambiado || !!vacio} onClick={guardar} style={{ ...boton("ok"), opacity: cambiado && !vacio ? 1 : 0.45 }}>Guardar los niveles</button>
            {cambiado && <button disabled={ocupado} onClick={() => setPaq(guardado)} style={boton()}>Descartar</button>}
          </div>
        </BarraGuardar>
      </div>
      {msg.t && <Aviso mal={msg.mal}>{msg.t}</Aviso>}
    </div>
  );
}
