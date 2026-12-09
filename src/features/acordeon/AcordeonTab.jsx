// AcordeonTab.jsx (acordeon-6, 8-dic-2026: canciones y ejercicios de la derecha se practican con la CASCADA, como en Canciones del bandoneón — Escenario.jsx · acordeon-3: por partes) — la pestaña «Acordeón» (experimental): el acordeón a piano chico, con las mismas herramientas del
// bandoneón llevadas a ese instrumento (Mauro, 7-dic-2026). Tres modos:
//   · Ejercicios: por NIVELES que se abren según cómo le va (se ilumina lo que hay que tocar y se espera el toque, como la Práctica guiada);
//   · Canciones: las mismas canciones del sitio y de la base, corridas de octava para que entren en el teclado, para escuchar y tocar;
//   · Libre: el instrumento para tocar y escuchar, con el color de cada nota.
// Se habilita a quien lo usa (Habilitaciones → «Acordeón»); el profesor y el administrador la ven siempre. La lógica: shared/acordeon/acordeon.js.
// El avance se mide con `medir` (el mismo resumen por día que el resto: Estadísticas lo muestra). Desde acordeon-2 (Mauro, 8-dic: «objetivo de tiempo de práctica…
// seguimiento del progreso en los ejercicios… y en alguna canción que eligió») la META de minutos, los ejercicios y «mi canción» se guardan en la CUENTA
// (useAvanceAcordeon.js → progreso/{uid}.acordeon) y se ven arriba (Seguimiento.jsx). En «Ver como» no se guarda nada.
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { UI_FONT, uiPill, uiPlay, uiVista, uiLabel } from "../../shared/ui/tema.js";
import { playTone } from "../../shared/audio/audio.js";
import { medir } from "../../shared/medicion.js";
import { useCanciones } from "../../shared/canciones/useCanciones.js";
import { MODELOS, modeloDe, NIVELES, DOMINADO, ejerciciosPara, juzgar, pcDePaso, anotarVuelta, nivelAbierto, siguiente,
  cancionEnAcordeon, bajos, ingles, nombreConOctava, nombreBajo, precision, elegirCancion, anotarCancion, partesEnAcordeon, prepAcordeon, prepEjercicio, pcDe } from "../../shared/acordeon/acordeon.js";
import { Teclado, Bajos } from "./Instrumento.jsx";
import { Seguimiento } from "./Seguimiento.jsx";
import { Escenario } from "./Escenario.jsx";
import { useAvanceAcordeon, hoyLocal } from "./useAvanceAcordeon.js";
import { ESTILO_TOQUE, useToqueLimpio } from "../../shared/ui/toqueLimpio.js";
import { anotarCancion as anotarEnClase } from "../../shared/clase.js";
import { crearVoces } from "./voces.js";
const caja = { background: "#141416", border: "1px solid #26262b", borderRadius: 14, padding: 14 };

function sonar(paso, modelo) {
  if (paso.mano === "R") return playTone(ingles(paso.midi % 12), Math.floor(paso.midi / 12) - 1, 0.6);
  const b = bajos(modelo).botones.find((x) => x.id === paso.bajo); if (!b) return;
  if (b.fila === "bajo") playTone(ingles(b.raiz), 2, 0.7); else b.pcs.forEach((pc, i) => setTimeout(() => playTone(ingles(pc), 3, 0.6), i * 12));
}

// `pedido` (acordeon-4): {cancion, parte, nonce} desde la pestaña Canciones: abre esa canción (o esa parte) lista para tocar; `onBandoneon` vuelve.
export function AcordeonTab({ previa = false, pedido = null, onBandoneon = null }) {
  const { prefs, setPref, av, cambiar, enCuenta, dias } = useAvanceAcordeon(previa);
  const modelo = modeloDe(prefs.modelo);
  const ejercicios = useMemo(() => ejerciciosPara(modelo), [modelo]);
  const abierto = nivelAbierto(ejercicios, av.hechos), sugerido = siguiente(ejercicios, av.hechos);
  const dominados = ejercicios.filter((e) => (av.hechos[e.id] || {}).limpias >= DOMINADO).length;
  const { canciones } = useCanciones();
  const [act, setAct] = useState(null);   // { id, titulo, texto, pasos, medirId, i, errores, fin }
  const [mal, setMal] = useState(null);
  const [esc, setEsc] = useState(null);   // la cascada: { prep, medirId, cancion?, partes?, k?, cancionId?, ejercicio? }
  const malRef = useRef(null), sonandoRef = useRef([]), raizRef = useRef(null);
  useToqueLimpio(raizRef);
  const voces = useRef(null); if (!voces.current) voces.current = crearVoces();   // acordeon-7: una tecla de la derecha suena mientras el dedo la apoya
  useEffect(() => () => { clearTimeout(malRef.current); sonandoRef.current.forEach(clearTimeout); voces.current.cerrarTodas(); }, []);

  // Un ejercicio de la derecha va a la cascada (en Espera, con su dedo); uno con bajos, como antes (se ilumina el botón y se espera).
  const empezar = (e, medirId) => { const p = e.ejercicio ? prepEjercicio(e) : null; if (p) { setAct(null); setEsc({ prep: p, medirId, ejercicio: e.id }); } else setAct({ ...e, medirId, i: 0, errores: 0, fin: false }); };
  const finCascada = (r) => {
    if (!esc || r.modo === "ver") return;
    const p = r.modo === "ritmo" ? Math.round(r.pct * 100) : precision(r.total, r.errores);
    if (esc.ejercicio) cambiar((x) => ({ ...x, hechos: anotarVuelta(x.hechos, esc.ejercicio, r.modo === "ritmo" ? r.perdidas + r.errores : r.errores) }));
    if (esc.cancionId) cambiar((x) => anotarCancion(x, esc.cancionId, p, hoyLocal()));
  };
  const paso = act && !act.fin ? act.pasos[act.i] : null;
  const toque = useCallback((t) => {
    if (t.mano === "R") voces.current.abrir(t.midi); else sonar(t, modelo);
    if (!paso) return;
    const bien = juzgar(paso, t);
    medir(act.medirId, bien, pcDePaso(paso));
    if (!bien) { setMal(t.mano === "R" ? t.midi : t.bajo); clearTimeout(malRef.current); malRef.current = setTimeout(() => setMal(null), 400); setAct((a) => ({ ...a, errores: a.errores + 1 })); return; }
    const i = act.i + 1;   // fuera del actualizador de estado: lo que se anota, se anota una sola vez
    if (i < act.pasos.length) { setAct((a) => ({ ...a, i })); return; }
    if (act.ejercicio) cambiar((x) => ({ ...x, hechos: anotarVuelta(x.hechos, act.id, act.errores) }));
    if (act.cancionId) cambiar((x) => anotarCancion(x, act.cancionId, precision(act.pasos.length, act.errores), hoyLocal()));
    setAct((a) => ({ ...a, i, fin: true }));
  }, [paso, act, modelo, cambiar]);

  const escuchar = (c) => {
    sonandoRef.current.forEach(clearTimeout); sonandoRef.current = [];
    const r = cancionEnAcordeon(c, modelo), seg = 60 / (c.tempo || 90);
    r.pasos.forEach((p) => sonandoRef.current.push(setTimeout(() => playTone(ingles(p.midi % 12), Math.floor(p.midi / 12) - 1, Math.max(0.2, p.d * seg)), p.t * seg * 1000)));
  };

  const miCancion = av.cancion && canciones.find((c) => String(c.id) === av.cancion.id);
  // Por partes (acordeon-3): «Por una cabeza» y las demás se aprenden de a una parte; «mi canción» sólo anota las vueltas ENTERAS.
  // acordeon-6: las canciones se tocan en la cascada (Escenario.jsx), enteras o por partes.
  const tocarParte = (c, partes, k) => { const p = prepAcordeon(c, modelo, partes[k].nombre); if (p) { anotarEnClase(c.titulo); setAct(null); setEsc({ prep: p, medirId: "acordeon-cancion", cancion: c, partes, k, dbId: c.dbId || "" }); } };
  const tocar = (c) => { const p = prepAcordeon(c, modelo); if (p) { anotarEnClase(c.titulo); setAct(null); setEsc({ prep: p, medirId: "acordeon-cancion", dbId: c.dbId || "", cancionId: av.cancion && av.cancion.id === String(c.id) ? String(c.id) : null }); } };
  // El pedido de Canciones se atiende una vez por nonce, cuando ya llegaron las canciones (las de la base tardan un momento).
  const atendido = useRef(null);
  useEffect(() => {
    if (!pedido || atendido.current === pedido.nonce) return;
    const c = canciones.find((x) => String(x.id) === String(pedido.cancion)); if (!c) return;
    atendido.current = pedido.nonce;
    if (prefs.modo !== "canciones") setPref("modo", "canciones");
    const ps = partesEnAcordeon(c, modelo), k = pedido.parte ? ps.findIndex((p) => p.nombre === pedido.parte) : -1;
    if (k >= 0) tocarParte(c, ps, k); else tocar(c);
  }, [pedido, canciones]);   // eslint-disable-line react-hooks/exhaustive-deps
  const luzR = paso && paso.mano === "R" ? paso.midi : null, luzL = paso && paso.mano === "L" ? paso.bajo : null;
  return (
    <div ref={raizRef} data-toque-limpio="" style={{ fontFamily: UI_FONT, color: "#ececec", display: "flex", flexDirection: "column", gap: 14 }}>
      <style>{ESTILO_TOQUE}</style>
      {esc && <Escenario key={esc.prep.id + esc.prep.titulo} prep={esc.prep} modelo={modelo} nombres={prefs.nombres} prefs={prefs} setPref={setPref} dbId={esc.dbId || ""} onSalir={() => setEsc(null)} onFin={finCascada}
        onToque={(t) => medir(esc.medirId, t.bien, pcDe(t.midi))}
        siguiente={esc.partes && esc.k + 1 < esc.partes.length ? { nombre: esc.partes[esc.k + 1].nombre, ir: () => tocarParte(esc.cancion, esc.partes, esc.k + 1) } : null} />}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Acordeón a piano</h2>
        <span style={{ ...uiLabel, color: "#f2d77a" }}>experimental</span>
        {onBandoneon && <button type="button" style={uiPlay(false)} onClick={onBandoneon}>⟵ Volver al bandoneón</button>}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {[["ejercicios", "Ejercicios"], ["canciones", "Canciones"], ["libre", "Libre"]].map(([k, t]) => <button key={k} type="button" style={uiPill(prefs.modo === k)} onClick={() => { setAct(null); setPref("modo", k); }}>{t}</button>)}
        <select aria-label="Modelo del acordeón" value={prefs.modelo} onChange={(e) => { setAct(null); setPref("modelo", e.target.value); }} style={{ ...uiVista(false), background: "#0e0e10", color: "#ececec" }}>
          {Object.entries(MODELOS).map(([k, m]) => <option key={k} value={k}>{m.etiqueta}</option>)}
        </select>
        <button type="button" style={uiVista(prefs.nombres)} onClick={() => setPref("nombres", !prefs.nombres)}>{prefs.nombres ? "Con nombres" : "Sólo colores"}</button>
      </div>

      {!act && <Seguimiento av={av} dias={dias} ejercicios={ejercicios.length} nivel={abierto} niveles={NIVELES.length} dominados={dominados} enCuenta={enCuenta}
        cambiarMeta={(m) => cambiar((x) => ({ ...x, meta: m }))} escucharCancion={() => miCancion && escuchar(miCancion)} tocarCancion={() => miCancion && tocar(miCancion)}
        partes={miCancion ? partesEnAcordeon(miCancion, modelo).map((p, k, ps) => ({ nombre: p.nombre, tocar: () => tocarParte(miCancion, ps, k) })) : []} />}

      {act && (
        <div style={{ ...caja, borderColor: act.fin ? "#2dd4bf" : "#26262b" }} aria-live="polite">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8 }}>
            <b style={{ fontSize: 17 }}>{act.titulo}</b>
            <span style={{ color: "#9a9aa2" }}>{Math.min(act.i, act.pasos.length)} de {act.pasos.length} · {act.errores} {act.errores === 1 ? "error" : "errores"}</span>
          </div>
          {act.texto && <p style={{ margin: "6px 0 0", color: "#c9c9cf" }}>{act.texto}</p>}
          {paso && <p style={{ margin: "8px 0 0", fontSize: 18, fontWeight: 800 }}>{paso.mano === "R" ? "Derecha: " + nombreConOctava(paso.midi) + (paso.dedo ? " · dedo " + paso.dedo : "") : "Izquierda: " + nombreBajo(paso.bajo)}</p>}
          {act.fin && <p style={{ margin: "8px 0 0", fontSize: 18, fontWeight: 800, color: "#2dd4bf" }}>{act.errores <= 1 ? "¡Muy bien! Te salió limpio." : "¡Terminado! Probá otra vez para que salga más limpio."}</p>}
          <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
            <button type="button" style={uiPlay(true)} onClick={() => empezar(act, act.medirId)}>Otra vez</button>
            {act.fin && act.partes && act.k + 1 < act.partes.length && <button type="button" style={uiPlay(true)} onClick={() => tocarParte(act.cancion, act.partes, act.k + 1)}>Siguiente: {act.partes[act.k + 1].nombre}</button>}
            <button type="button" style={uiPlay(false)} onClick={() => setAct(null)}>Salir</button>
          </div>
        </div>
      )}

      <div style={caja} data-escena=""><div style={{ ...uiLabel, marginBottom: 8 }}>Mano derecha</div>
        <Teclado modelo={modelo} luz={luzR} mal={typeof mal === "number" ? mal : null} dedo={paso && paso.dedo} nombres={prefs.nombres} onToque={toque} onSuelta={(t) => voces.current.cerrar(t.midi)} /></div>
      <div style={caja} data-escena=""><div style={{ ...uiLabel, marginBottom: 8 }}>Mano izquierda · bajos</div>
        <Bajos modelo={modelo} luz={luzL} mal={typeof mal === "string" ? mal : null} nombres={prefs.nombres} onToque={toque} /></div>

      {!act && prefs.modo === "ejercicios" && (
        <div style={caja}>
          {sugerido && <p style={{ marginTop: 0 }}>Para hoy: <button type="button" style={uiPlay(true)} onClick={() => empezar({ ...sugerido, ejercicio: true }, "acordeon-" + sugerido.id)}>▶ {sugerido.titulo}</button></p>}
          {NIVELES.map((nombre, k) => {
            const n = k + 1, del = ejercicios.filter((e) => e.nivel === n); if (!del.length) return null;
            const cerrado = n > abierto;
            return (
              <div key={n} style={{ marginTop: 12, opacity: cerrado ? 0.45 : 1 }}>
                <div style={uiLabel}>Nivel {n} · {nombre}{cerrado ? " · se abre al terminar el anterior" : ""}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                  {del.map((e) => { const h = av.hechos[e.id] || {}; const est = "★".repeat(Math.min(DOMINADO, h.limpias || 0)) + "☆".repeat(Math.max(0, DOMINADO - (h.limpias || 0)));
                    return <button key={e.id} type="button" disabled={cerrado} style={uiPill(false, { minHeight: 44 })} onClick={() => empezar({ ...e, ejercicio: true }, "acordeon-" + e.id)}>{e.titulo} <span aria-label={(h.limpias || 0) + " vueltas limpias"} style={{ color: "#f2d77a" }}>{est}</span></button>; })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!act && prefs.modo === "canciones" && (
        <div style={caja}>
          <p style={{ marginTop: 0, color: "#c9c9cf" }}>Las mismas canciones de la pestaña Canciones, llevadas al teclado del acordeón (si hace falta, una octava más arriba o más abajo). Con ★ elegís la que querés aprender: se sigue cómo te va.</p>
          {canciones.map((c) => { const r = cancionEnAcordeon(c, modelo), mia = av.cancion && av.cancion.id === String(c.id);
            return (
              <div key={c.id} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, padding: "8px 0", borderTop: "1px solid #26262b" }}>
                <button type="button" aria-pressed={!!mia} aria-label={mia ? "Es mi canción" : "Elegir como mi canción"} title={mia ? "Es mi canción" : "Elegir como mi canción"} disabled={mia || !r.pasos.length}
                  onClick={() => cambiar((x) => elegirCancion(x, c))} style={{ background: "none", border: "none", color: "#f2d77a", fontSize: 22, minWidth: 44, minHeight: 44, cursor: mia ? "default" : "pointer" }}>{mia ? "★" : "☆"}</button>
                <b style={{ flex: "1 1 160px" }}>{c.titulo}</b>
                <span style={{ color: "#9a9aa2", fontSize: 12 }}>{r.corrimiento ? (r.corrimiento > 0 ? "+" : "") + r.corrimiento / 12 + " octava" : ""}{r.faltan ? " · " + r.faltan + " notas no entran" : ""}</span>
                <button type="button" style={uiPlay(false)} onClick={() => escuchar(c)}>Escuchar</button>
                <button type="button" style={uiPlay(true)} disabled={!r.pasos.length} onClick={() => tocar(c)}>Tocar</button>
                {partesEnAcordeon(c, modelo).map((p, k, ps) => <button key={k} type="button" style={uiPill(false, { minHeight: 36, fontSize: 12 })} onClick={() => tocarParte(c, ps, k)}>{p.nombre}</button>)}
              </div>
            ); })}
        </div>
      )}
      {!act && prefs.modo === "libre" && <p style={{ color: "#9a9aa2", margin: 0 }}>Tocá cualquier tecla o bajo: cada nota tiene su color, el mismo del bandoneón y del manual.</p>}
    </div>
  );
}
