// FormEjercicio-1 (23-dic-2026): el formulario de un ejercicio de una clase. Primero lo que siempre se elige; los dedos y las tensiones de un acorde, plegados.
import { useMemo, useState } from "react";
import { DEDO_OPC, EJ_NUEVO, FUELLE_CANCION, OPT_DIR, OPT_FUELLE, OPT_MANO, Sel, idn, rutaDeEjercicio } from "./org.jsx";
import { TONO, inpS, uiPill } from "../../shared/ui/tema.js";
import { CHROMATIC, nombreLat } from "../../shared/teoria/notas.js";
import { nc } from "../../shared/teoria/color.js";
import { playBand } from "../../shared/audio/audio.js";
import { loadBtns } from "../../shared/bandoneon/almacen.js";
import { ESC_ENT } from "../../shared/bandoneon/camino.js";
import { ACORDE_BASES, ACORDE_NOV, ACORDE_RAICES, ACORDE_SEPT, ACORDE_TRE, ACORDE_UND } from "../../shared/bandoneon/acordes-base.js";

const TIPOS = [["escala", "Escala"], ["acorde", "Acorde"], ["cancion", "Canción"], ["texto", "Consigna escrita"]];
const MODOS = [["espera", "Esperando cada nota"], ["ritmo", "A tiempo"], ["ver", "Para escuchar"]];
const notas = ACORDE_RAICES.map((x) => [x, nombreLat(x)]), fila = { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 };
const plegado = { cursor: "pointer", fontSize: 13.5, fontWeight: 600, color: TONO.suave, padding: "8px 0" };
export const grande = (on, extra = {}) => uiPill(on, { fontSize: 13.5, padding: "10px 14px", minHeight: 42, ...extra });

export function FormEjercicio({ inicial, canciones, faltaCompartir, onGuardar, onCancelar }) {
  const btns = useMemo(() => loadBtns(), []);
  const [ej, setEj] = useState(() => (inicial ? { ...EJ_NUEVO, ...inicial, dedos: inicial.ruta ? inicial.ruta.map((p) => p.d || "") : [] } : EJ_NUEVO));
  const [falta, setFalta] = useState("");
  const pon = (p) => { setFalta(""); setEj((e) => ({ ...e, ...p })); };
  const camino = (p) => pon({ inicio: -1, dedos: [], ...p }), acorde = (p) => pon({ ac: { ...ej.ac, ...p } });
  const ruta = useMemo(() => (ej.tipo === "escala" ? rutaDeEjercicio(ej, btns) : null), [ej, btns]);

  const guardar = () => {
    const n = { ...ej, id: ej.id || idn() };
    if (n.tipo === "texto" && !n.texto.trim()) return setFalta("Escribí la consigna.");
    if (n.tipo === "cancion") {
      const c = canciones.find((x) => x.id === n.cancion); if (!c) return setFalta("Elegí la canción.");
      n.cancionTitulo = c.titulo;
    }
    if (n.tipo === "escala") {
      if (!ruta.pasos.length) return setFalta("Esa escala no se puede tocar así. Probá con el otro fuelle o con la otra mano.");
      n.ruta = ruta.pasos.map((p, i) => ({ ...p, d: ej.dedos[i] || "" }));
    }
    onGuardar(n);
  };

  return (
    <div data-form-ejercicio style={{ marginTop: 12, padding: 14, border: `1px solid ${TONO.linea}`, borderRadius: 12, background: TONO.fondo }}>
      <div style={fila}>{TIPOS.map(([id, t]) => <button key={id} aria-pressed={ej.tipo === id} onClick={() => pon({ tipo: id })} style={grande(ej.tipo === id)}>{t}</button>)}</div>

      {ej.tipo === "escala" && <>
        <div style={fila}>
          <Sel et="Nota" v={ej.root} set={(v) => camino({ root: v })} opts={notas} />
          <Sel et="Escala" v={ej.escala} set={(v) => camino({ escala: v })} opts={ESC_ENT.map((x) => [x.id, x.nombre])} />
          <Sel et="Mano" v={ej.mano} set={(v) => camino({ mano: v })} opts={OPT_MANO} />
          <Sel et="Fuelle" v={ej.fuelle} set={(v) => camino({ fuelle: v })} opts={OPT_FUELLE} />
          <Sel et="Sentido" v={ej.dir} set={(v) => camino({ dir: v })} opts={OPT_DIR} />
          {ruta.inicios.length > 1 && <Sel et="Empieza en" v={String(ruta.usado)} set={(v) => camino({ inicio: Number(v) })} opts={ruta.inicios.map((n, i) => [String(i), n])} />}
        </div>
        {ruta.pasos.length === 0 ? <p style={{ fontSize: 13.5, color: TONO.aviso, margin: "0 0 12px" }}>Esa escala no se puede tocar así. Probá con el otro fuelle o con la otra mano.</p> : (
          <details data-dedos open={ej.dedos.some(Boolean) || undefined} style={{ marginBottom: 8 }}>
            <summary style={plegado}>Sugerir los dedos (opcional)</summary>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(92px,1fr))", gap: 8, margin: "6px 0" }}>
              {ruta.pasos.map((p, i) => (
                <div key={i} style={{ border: `1px solid ${TONO.linea}`, borderTop: `4px solid ${nc(CHROMATIC[p.pc])}`, borderRadius: 10, padding: 7, textAlign: "center" }}>
                  <button aria-label={"Escuchar " + p.n} onClick={() => playBand(CHROMATIC[p.pc], parseInt(p.n.slice(-1), 10))} style={{ background: "none", border: 0, color: TONO.texto, fontWeight: 700, fontSize: 14, padding: "4px 0 7px", cursor: "pointer", width: "100%" }}>{p.n}</button>
                  <Sel et={"Dedo de " + p.n} v={ej.dedos[i] || ""} set={(v) => pon({ dedos: ruta.pasos.map((_, k) => (k === i ? v : ej.dedos[k] || "")) })} opts={DEDO_OPC} w="100%" />
                </div>
              ))}
            </div>
            <p style={{ fontSize: 12.5, color: TONO.tenue, margin: 0 }}>1 índice · 2 medio · 3 anular · 4 meñique</p>
          </details>
        )}
        {ruta.pasos.length > 0 && ruta.faltan.length > 0 && <p style={{ fontSize: 13, color: TONO.aviso, margin: "0 0 10px" }}>A este camino le falta: <span>{ruta.faltan.join(", ")}</span></p>}
      </>}

      {ej.tipo === "acorde" && <>
        <div style={fila}>
          <Sel et="Nota" v={ej.ac.root} set={(v) => acorde({ root: v })} opts={notas} />
          <Sel et="Acorde" v={ej.ac.base} set={(v) => acorde({ base: v })} opts={ACORDE_BASES.map((x) => [x.id, x.label])} />
          <Sel et="Séptima" v={ej.ac.sept} set={(v) => acorde({ sept: v })} opts={ACORDE_SEPT.map((x) => [x.id, x.label])} />
          <Sel et="Fuelle" v={ej.fuelle} set={(v) => pon({ fuelle: v })} opts={OPT_FUELLE} />
        </div>
        <details style={{ marginBottom: 8 }}>
          <summary style={plegado}>Más notas del acorde (opcional)</summary>
          <div style={{ ...fila, marginTop: 6 }}>
            <Sel et="Novena" v={ej.ac.nov} set={(v) => acorde({ nov: v })} opts={ACORDE_NOV.map((x) => [x.id, "Novena " + x.label])} />
            <Sel et="Oncena" v={ej.ac.und} set={(v) => acorde({ und: v })} opts={ACORDE_UND.map((x) => [x.id, "Oncena " + x.label])} />
            <Sel et="Trecena" v={ej.ac.tre} set={(v) => acorde({ tre: v })} opts={ACORDE_TRE.map((x) => [x.id, "Trecena " + x.label])} />
            <button aria-pressed={ej.ac.seis} style={grande(ej.ac.seis)} onClick={() => acorde({ seis: !ej.ac.seis })}>Sexta</button>
            <button aria-pressed={ej.ac.sin5} style={grande(ej.ac.sin5)} onClick={() => acorde({ sin5: !ej.ac.sin5 })}>Sin quinta</button>
          </div>
        </details>
      </>}

      {ej.tipo === "cancion" && <div style={fila}>
        <Sel et="Canción" v={ej.cancion || ""} set={(v) => pon({ cancion: v })} opts={[["", "Elegí la canción"], ...canciones.map((c) => [c.id, c.titulo])]} />
        <Sel et="Cómo se toca" v={ej.modo} set={(v) => pon({ modo: v })} opts={MODOS} />
        <Sel et="Fuelle" v={ej.fuelleCancion} set={(v) => pon({ fuelleCancion: v })} opts={FUELLE_CANCION} />
      </div>}
      {ej.tipo === "cancion" && faltaCompartir && <p style={{ fontSize: 13, color: TONO.tenue, margin: "0 0 10px", lineHeight: 1.45 }}>¿Falta una? Aparecen las que todos los alumnos de esta clase pueden abrir. Con quién se comparte lo elige un administrador.</p>}

      {ej.tipo === "texto"
        ? <textarea aria-label="Consigna" rows={3} style={{ ...inpS, width: "100%", fontSize: 16, marginBottom: 10 }} placeholder="Ej.: tocar la escala con metrónomo a 60, dos veces" value={ej.texto} onChange={(e) => pon({ texto: e.target.value })} />
        : <textarea aria-label="Indicaciones" rows={2} style={{ ...inpS, width: "100%", fontSize: 16, marginBottom: 10 }} placeholder="Indicaciones para el alumno (opcional)" value={ej.indic || ""} onChange={(e) => pon({ indic: e.target.value })} />}
      {falta && <p role="alert" style={{ fontSize: 13.5, color: TONO.mal, margin: "0 0 10px" }}>{falta}</p>}
      <div style={{ display: "flex", gap: 8 }}>
        <button data-guardar-ejercicio onClick={guardar} style={grande(true)}>{ej.id ? "Guardar" : "Agregar"}</button>
        <button onClick={onCancelar} style={grande(false)}>Cancelar</button>
      </div>
    </div>
  );
}
