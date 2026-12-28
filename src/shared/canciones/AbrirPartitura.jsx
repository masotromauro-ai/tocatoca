// partitura-1 (28-dic-2026, Mauro: «empezá con abrir una partitura»; Mariano votó que sí) — «Abrir una partitura» en el editor de una canción nueva: se elige una MusicXML y llena los campos.
// Se lee en el aparato, no se manda a ningún lado. La cuenta está en archivoPartitura.js y partitura.js, que se bajan sólo al usarlas.
import { useState, useRef } from "react";
import { rangoDelTeclado } from "./tocable.js";

const chico = { fontSize: 12.5, color: "#b8b8be", lineHeight: 1.5 };
const MANOS = { dos: "Las dos manos", R: "Mano derecha", L: "Mano izquierda" };
const OCTAVAS = { "-2": "Dos octavas más grave", "-1": "Una octava más grave", 0: "Como está escrita", 1: "Una octava más aguda", 2: "Dos octavas más aguda" };

export function AbrirPartitura({ campo, etq, boton, onAbrir }) {
  const [p, setP] = useState(null), [r, setR] = useState(null), [fallo, setFallo] = useState(""), [leyendo, setLeyendo] = useState(false);
  const input = useRef(null), logica = useRef(null);
  const aplicar = (m, part, o) => { const x = m.abrirEntera(part, { ...o, rango: rangoDelTeclado() }); setR(x); onAbrir(x.f); };
  const abrir = async (e) => {
    const a = e.target.files && e.target.files[0]; e.target.value = ""; if (!a) return;
    setFallo(""); setLeyendo(true);
    try {
      const [A, M] = await Promise.all([import("./archivoPartitura.js"), import("./partitura.js")]); logica.current = M;
      try { const part = M.leerPartitura(await A.textoDePartitura(new Uint8Array(await a.arrayBuffer()), a.name)); part.fuentes = M.fuentes(part); if (!part.titulo) part.titulo = a.name.replace(/\.[^.]+$/, "").replace(/[_]+/g, " "); setP(part); aplicar(M, part, {}); }
      catch (x) { setFallo(x instanceof A.NoSeAbre ? x.message : "No se pudo leer esta partitura. Probá exportarla de nuevo como «MusicXML»."); }
    } catch { setFallo("No se pudo abrir. Fijate si hay internet y probá de nuevo."); }
    setLeyendo(false);
  };
  // Cambiar algo de acá vuelve a escribir las notas. La octava se vuelve a elegir sola sólo si cambia de dónde salen.
  const con = (o, solaOctava) => aplicar(logica.current, p, { fuente: r.fuente, manos: r.manos, octava: solaOctava ? null : r.octava, desde: r.desde, hasta: r.hasta, repeticiones: r.repeticiones, ...o });
  const lista = (id, nombre, valor, ops, cambia) => <div><label style={etq} htmlFor={id}>{nombre}</label><select id={id} style={campo} value={valor} onChange={(e) => cambia(e.target.value)}>{ops.map(([v, t, propio]) => <option key={v} value={v} {...(propio ? { "data-no-traducir": "" } : {})}>{t}</option>)}</select></div>;
  const n = p ? p.compases.length : 0, nums = Array.from({ length: n }, (_, i) => i + 1);
  return (
    <div data-partitura style={{ border: "1px solid #2a2a2e", borderRadius: 10, padding: 12, margin: "10px 0 4px" }}>
      <button type="button" disabled={leyendo} onClick={() => input.current.click()} style={{ ...boton(!p), width: "100%" }}>{leyendo ? "Leyendo…" : p ? "Abrir otra partitura" : "Abrir una partitura"}</button>
      <input ref={input} type="file" aria-label="Elegir la partitura" onChange={abrir} style={{ display: "none" }} />
      {!p && !fallo && <p style={{ ...chico, margin: "8px 0 0" }}>En formato MusicXML. En MuseScore: Archivo → Exportar → MusicXML. También podés escribir las notas abajo.</p>}
      {fallo && <p role="alert" style={{ ...chico, color: "#e08a84", margin: "8px 0 0" }}>{fallo}</p>}
      {p && r && <>
        <p role="status" style={{ ...chico, color: "#9fd8b4", margin: "8px 0 0" }}>{`✓ ${r.compases} compases, ${r.cuantas.R + r.cuantas.L} notas.`}</p>
        {r.avisos.map((a) => <p key={a} data-aviso-partitura style={{ ...chico, margin: "4px 0 0" }}>• {a}</p>)}
        <div style={{ display: "grid", gap: "0 10px", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))" }}>
          {p.fuentes.length > 1 && lista("ap-ins", "Instrumento", r.fuente, p.fuentes.map((x) => [x.id, x.nombre, true]), (v) => con({ fuente: v, manos: null }, true))}
          {r.posibles.length > 1 && lista("ap-manos", "Qué cargar", r.manos, r.posibles.map((x) => [x, MANOS[x]]), (v) => con({ manos: v }, true))}
          {lista("ap-oct", "Octava", r.octava, [-2, -1, 0, 1, 2].map((x) => [x, OCTAVAS[x]]), (v) => con({ octava: Number(v) }))}
          {n > 1 && lista("ap-desde", "Desde el compás", r.desde, nums.map((x) => [x, x]), (v) => con({ desde: Number(v), hasta: Math.max(Number(v), r.hasta) }))}
          {n > 1 && lista("ap-hasta", "Hasta el compás", r.hasta, nums.filter((x) => x >= r.desde).map((x) => [x, x]), (v) => con({ hasta: Number(v) }))}
        </div>
        {p.repite && <label style={{ display: "flex", gap: 8, alignItems: "center", minHeight: 40, marginTop: 6, fontSize: 13.5, cursor: "pointer" }}><input type="checkbox" checked={r.repeticiones} onChange={(e) => con({ repeticiones: e.target.checked })} style={{ width: 20, height: 20, margin: 0 }} /><span>Con las repeticiones</span></label>}
        <p style={{ ...chico, margin: "6px 0 0" }}>Si cambiás algo de acá, las notas de abajo se escriben de nuevo. Lo que corrijas a mano, dejalo para el final.</p>
      </>}
    </div>
  );
}
