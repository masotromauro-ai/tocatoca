// Organizador-2 (23-dic-2026, Mauro: «ya no se precisa el JSON porque todo se trabaja desde la base de datos… priorizando la simplicidad y la intuitividad»): «Clases y tareas».
// Una tarjeta por clase; adentro, su nombre, para quién es (los alumnos de verdad) y sus ejercicios. Todo se guarda solo en la base (public/cuenta/clases-datos.js) y el alumno
// lo ve al abrir «Mis tareas». Salieron el archivo clases.json, la lista de alumnos escrita a mano y el resumen: decían de nuevo lo que ya está en la base.
// `alumnos`: los que esta persona puede asignar. `previa`: «Ver como», no guarda nada. `onProbar(clase, ejercicio, n)` abre el ejercicio como lo ve el alumno.
import { useEffect, useMemo, useState } from "react";
import { FormEjercicio, grande } from "./FormEjercicio.jsx";
import { cargarOrg, descEj, orgPasado } from "./org.jsx";
import { TONO, inpS } from "../../shared/ui/tema.js";
import { useCanciones } from "../../shared/canciones/useCanciones.js";
import { paraLaClase } from "../../shared/canciones/lista.js";
import { useClases } from "../../shared/tareas/useClases.js";
import { motivo } from "../../shared/useHabilitaciones.js";

const carta = { background: TONO.carta, border: `1px solid ${TONO.linea}`, borderRadius: 14, padding: 14, marginBottom: 10 };
const rotulo = { fontSize: 13, fontWeight: 650, color: TONO.suave, margin: "16px 0 8px" }, texto = { fontSize: 14, color: TONO.suave, lineHeight: 1.5 };
const chico = (color = "#cfcfd4") => ({ background: "transparent", border: `1px solid ${TONO.linea}`, borderRadius: 9, color, fontSize: 13, fontWeight: 600, padding: "8px 11px", minHeight: 38, cursor: "pointer" });
const nombreDe = (p) => p.nombre || (p.mail || "").split("@")[0] || "—";
let ultima = null;   // la clase que estaba abierta: al volver de «Probar» sigue abierta

export function OrganizadorTab({ alumnos = [], previa = false, onProbar }) {
  const { clases, error, api, poner, recargar } = useClases();
  const C = typeof window !== "undefined" && window.__CLA ? window.__CLA.C : null;
  const { canciones: todas } = useCanciones();
  const [abierta, setAbiertaX] = useState(ultima), [mal, setMal] = useState("");
  const [viejas, setViejas] = useState(() => cargarOrg());
  const setAbierta = (id) => { ultima = id; setAbiertaX(id); };
  const cuidar = (p) => Promise.resolve(p).catch((e) => { setMal(motivo(e)); recargar(); });   // la pantalla no espera a la red; si la base dice que no, vuelve a lo guardado

  if (!clases) return <p style={texto}>Cargando…</p>;
  const cambiar = (c, parche) => { const n = { ...c, ...parche }; setMal(""); poner(clases.map((x) => (x.id === c.id ? n : x)), !previa); if (!previa) cuidar(api.guardar(n)); };
  const crear = () => { setMal(""); const r = api.nueva({ nombre: `Clase ${clases.length + 1}`, ejercicios: [], alumnos: [] }); poner([r.clase, ...clases]); setAbierta(r.clase.id); cuidar(r.listo); };
  const borrar = (c) => { setAbierta(null); poner(clases.filter((x) => x.id !== c.id), !previa); if (!previa) cuidar(api.borrar(c)); };
  const traer = () => { const rs = C.deAntes(viejas, alumnos).map((c) => api.nueva(c)); poner([...rs.map((r) => r.clase), ...clases]); setViejas(null); cuidar(Promise.all(rs.map((r) => r.listo)).then(orgPasado)); };

  return (
    <div data-clases>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 14 }}>
        <p style={{ ...texto, margin: 0, flex: "1 1 220px" }}>Armá una clase y elegí para quién es. El alumno la encuentra en «Mis tareas».</p>
        {!previa && api && <button data-nueva-clase onClick={crear} style={grande(true)}>＋ Nueva clase</button>}
      </div>
      {(mal || error) && <p role="alert" style={{ ...texto, color: TONO.mal }}>{mal || "No se pudieron traer las clases. Revisá la conexión."} <button onClick={() => { setMal(""); recargar(); }} style={chico()}>Reintentar</button></p>}
      {!previa && api && C && viejas && (
        <div data-de-antes style={{ ...carta, borderColor: TONO.aviso + "66" }}>
          <p style={{ ...texto, margin: "0 0 10px", color: TONO.texto }}>En este aparato quedaron clases de antes: <span>{viejas.clases.length}</span></p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button onClick={traer} style={grande(true)}>Traerlas</button><button onClick={() => { orgPasado(); setViejas(null); }} style={grande(false)}>No hacen falta</button></div>
        </div>
      )}
      {!clases.length && !error && <p style={{ ...texto, color: TONO.tenue }}>Todavía no hay clases.</p>}
      {clases.map((c) => <Clase key={c.id} c={c} abierta={abierta === c.id} abrir={() => setAbierta(abierta === c.id ? null : c.id)} {...{ C, api, alumnos, todas, previa, cambiar, borrar, onProbar }} />)}
    </div>
  );
}

function Clase({ c, abierta, abrir, C, api, alumnos, todas, previa, cambiar, borrar, onProbar }) {
  const [form, setForm] = useState(null);   // null | "nuevo" | el ejercicio que se corrige
  const [nombre, setNombre] = useState(c.nombre), [seguro, setSeguro] = useState(false), [hechas, setHechas] = useState({});
  const suyos = alumnos.filter((a) => c.alumnos.includes(a.id)), clave = suyos.map((a) => a.id).join(), todos = alumnos.length > 0 && suyos.length === alumnos.length;
  useEffect(() => {   // cómo va cada uno: una lectura por alumno, sólo con la clase abierta
    if (!abierta || !clave || !api) return undefined;
    let vivo = true;
    Promise.all(clave.split(",").map((id) => api.hechas(id).then((h) => [id, h]).catch(() => null))).then((l) => { if (vivo) setHechas(Object.fromEntries(l.filter(Boolean))); });
    return () => { vivo = false; };
  }, [abierta, clave, api]);
  const n = c.ejercicios.length, canciones = useMemo(() => paraLaClase(todas, c.alumnos), [todas, c.alumnos]), faltaCompartir = todas.length > canciones.length;
  const guardarEj = (e) => { cambiar(c, { ejercicios: c.ejercicios.some((x) => x.id === e.id) ? c.ejercicios.map((x) => (x.id === e.id ? e : x)) : [...c.ejercicios, e] }); setForm(null); };
  // sólo se cambian los alumnos que esta persona ve: si la clase tiene otros, quedan
  const asignar = (ids) => cambiar(c, { alumnos: [...c.alumnos.filter((u) => !alumnos.some((a) => a.id === u)), ...ids] });
  const elegir = (id) => asignar(c.alumnos.includes(id) ? suyos.map((a) => a.id).filter((x) => x !== id) : [...suyos.map((a) => a.id), id]);

  return (
    <section data-clase={c.id} style={carta}>
      <button aria-expanded={abierta} onClick={abrir} style={{ display: "flex", gap: 10, alignItems: "center", width: "100%", minHeight: 42, background: "none", border: 0, padding: 0, color: TONO.texto, textAlign: "left", cursor: "pointer" }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <b data-nombre style={{ display: "block", fontSize: 16 }}>{c.nombre}</b>
          <span style={{ fontSize: 13, color: TONO.suave }}><span>{n === 1 ? "1 ejercicio" : `${n} ejercicios`}</span> · {suyos.length ? <span data-nombre>{suyos.map(nombreDe).join(", ")}</span> : <span style={{ color: TONO.aviso }}>Sin alumnos</span>}</span>
        </span>
        <span aria-hidden style={{ color: TONO.tenue }}>{abierta ? "▾" : "▸"}</span>
      </button>
      {abierta && <>
        <label style={{ ...rotulo, display: "block" }}>Nombre
          <input value={nombre} maxLength={120} onChange={(e) => setNombre(e.target.value)} onBlur={() => { const t = nombre.trim(); if (!t) setNombre(c.nombre); else if (t !== c.nombre) cambiar(c, { nombre: t }); }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} style={{ ...inpS, display: "block", width: "100%", fontSize: 16, marginTop: 6 }} /></label>
        <p style={rotulo}>Para quién</p>
        {!alumnos.length ? <p style={{ ...texto, margin: 0 }}>Todavía no hay alumnos.</p> : (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {alumnos.length > 1 && <button aria-pressed={todos} onClick={() => asignar(todos ? [] : alumnos.map((a) => a.id))} style={grande(todos)}>Todos</button>}
            {alumnos.map((a) => { const si = c.alumnos.includes(a.id), h = hechas[a.id]; return (
              <button key={a.id} data-para={a.id} aria-pressed={si} onClick={() => elegir(a.id)} style={grande(si)}><span data-nombre>{nombreDe(a)}</span>{si && h && n > 0 && C && <span data-hechas title="Ejercicios hechos" style={{ opacity: .65 }}> · {C.cuantasHechas(c, h)}/{n}</span>}</button>); })}
          </div>
        )}
        <p style={rotulo}>Ejercicios</p>
        {c.ejercicios.map((e, k) => (form && form.id === e.id ? <FormEjercicio key={e.id} inicial={e} {...{ canciones, faltaCompartir }} onGuardar={guardarEj} onCancelar={() => setForm(null)} /> : (
          <div key={e.id} data-ejercicio={e.id} style={{ padding: "10px 0", borderTop: `1px solid ${TONO.linea}` }}>
            <p style={{ margin: "0 0 8px", fontSize: 14.5, lineHeight: 1.45 }}>{k + 1}. <span data-nombre={e.tipo === "texto" ? "" : undefined}>{descEj(e)}</span></p>
            <div style={{ display: "flex", gap: 8 }}>
              {e.tipo !== "texto" && <button onClick={() => onProbar(c, e, k)} style={chico(TONO.acento)}>▶ Probar</button>}
              <button onClick={() => setForm(e)} style={chico()}>Cambiar</button>
              <button onClick={() => cambiar(c, { ejercicios: c.ejercicios.filter((x) => x.id !== e.id) })} style={chico()}>Sacar</button>
            </div>
          </div>)))}
        {form === "nuevo" ? <FormEjercicio {...{ canciones, faltaCompartir }} onGuardar={guardarEj} onCancelar={() => setForm(null)} /> : <button data-agregar-ejercicio onClick={() => setForm("nuevo")} style={{ ...grande(!n), marginTop: 6 }}>＋ Agregar ejercicio</button>}
        <div style={{ marginTop: 18, textAlign: "right" }}><button onClick={() => (seguro ? borrar(c) : setSeguro(true))} onBlur={() => setSeguro(false)} style={{ ...chico(seguro ? TONO.mal : TONO.tenue), border: 0 }}>{seguro ? "¿Borrar esta clase?" : "Borrar la clase"}</button></div>
      </>}
    </section>
  );
}
