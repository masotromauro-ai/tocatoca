// capas-1 (29-dic-2026): el motor de las capas de Ejecución. Graba una vuelta, la suma y la repite; la cuenta vive en shared/bandoneon/capas.js.
// El reloj es el del audio: cada nota se deja programada un poco antes de que toque, así la ronda no se atrasa aunque la pantalla esté ocupada.
// Todo queda en este aparato (CLAVES.capas): no usa la base.
import { useCallback, useEffect, useRef, useState } from "react";
import { CLAVES } from "../../shared/claves.js";
import { sufijo } from "../../shared/integrante.js";
import { getCtx, playBandDur, playClick } from "../../shared/audio/audio.js";
import { MAX_CAPAS, anotar, anotarAire, cerrar, largo, limpiar, nuevaToma, ocurrencias, segundos, soltar } from "../../shared/bandoneon/capas.js";
import { corteDePresion, crearFuelle, gananciaDePresion } from "./sonidoEjecucion.js";

const ADELANTO = 0.2, CADA_MS = 40;
const clave = () => CLAVES.capas + sufijo();
const leer = () => { try { return limpiar(JSON.parse(localStorage.getItem(clave()) || "{}")); } catch (e) { return limpiar(null); } };
// Lo que tarda el aparato en hacer oír lo que ya mandó a sonar: quien toca sigue lo que OYE, así que se descuenta al anotar.
const tardanza = (ctx) => Math.min(0.3, Math.max(0, ctx.outputLatency || ctx.baseLatency || 0));

/** `notaDe(boton, fuelle)` → { lat, oct } de ese botón. `presion`: la del fuelle ahora. */
export function useCapas({ notaDe, presion }) {
  const [obra, setObra] = useState(leer), [fase, setFase] = useState("quieto"), [grabando, setGrabando] = useState(""), [tiempo, setTiempo] = useState(null), [quitada, setQuitada] = useState(null);
  const O = useRef(obra), M = useRef(null), P = useRef(presion), N = useRef(notaDe);
  P.current = presion; N.current = notaDe;
  const cambiar = useCallback((f) => { const o = f(O.current); O.current = o; setObra(o); try { localStorage.setItem(clave(), JSON.stringify(o)); } catch (e) {} }, []);

  const aTiempo = (m, seg) => (seg - m.t0) / segundos(O.current);
  const quitarBus = (m, id) => { const b = m.buses.get(id); if (!b) return; m.buses.delete(id); try { b.vol.gain.setTargetAtTime(0, m.ctx.currentTime, 0.02); } catch (e) {} setTimeout(() => { try { b.vol.disconnect(); b.limitador.disconnect(); } catch (e) {} }, 150); };
  const busDe = (m, k) => {
    let b = m.buses.get(k.id);
    if (!b) { const vol = m.ctx.createGain(); vol.gain.value = k.muda ? 0 : k.vol; vol.connect(m.salida); b = { ...crearFuelle(m.ctx, k.aire[0].v, vol), vol }; m.buses.set(k.id, b); }
    return b;
  };

  const parar = useCallback(() => {
    const m = M.current; if (!m) return;
    M.current = null; clearInterval(m.reloj);
    [...m.buses.keys()].forEach((id) => quitarBus(m, id));
    try { m.salida.gain.setTargetAtTime(0, m.ctx.currentTime, 0.02); } catch (e) {}
    setTimeout(() => { try { m.salida.disconnect(); m.tope.disconnect(); } catch (e) {} }, 200);
    setFase("quieto"); setGrabando(""); setTiempo(null);
  }, []);

  const paso = useCallback(() => {
    const m = M.current; if (!m) return;
    const o = O.current, L = largo(o), s = segundos(o), ahora = m.ctx.currentTime, hasta = Math.max(m.cursor, aTiempo(m, ahora + ADELANTO));
    const dentroDe = (en) => Math.max(0, m.t0 + en * s - ahora);
    for (let k = Math.ceil(m.cursor - 1e-9); k < hasta - 1e-9; k++) if (k < 0 || o.metro) playClick(dentroDe(k), (((k % o.pulsos) + o.pulsos) % o.pulsos) === 0, m.salida);
    const toma = m.toma, suenan = toma ? [...o.capas, { ...toma, vol: 0.8, muda: false, corr: 0 }] : o.capas;
    for (const k of suenan) {
      const desde = toma && k.id === toma.id ? toma.desde + L : 0, corr = k.corr / 1000 / s;
      if (hasta <= desde) continue;
      const b = busDe(m, k);
      for (const { n, en } of ocurrencias(k.aire, L, m.cursor, hasta, desde, corr)) {
        const T = ahora + dentroDe(en);
        b.entrada.gain.setTargetAtTime(gananciaDePresion(n.v), T, 0.03); b.filtro.frequency.setTargetAtTime(corteDePresion(n.v), T, 0.03);
      }
      for (const { n, en } of ocurrencias(k.notas, L, m.cursor, hasta, desde, corr)) {
        const q = N.current(n.b, n.f);
        if (q) playBandDur(q.lat, q.oct, (n.d ?? L - n.t) * s, dentroDe(en), b.entrada, { mano: n.b[0] === "L" ? "izq" : "der", fuelle: n.f, boton: n.b });
      }
    }
    m.cursor = hasta;
    const en = aTiempo(m, ahora - tardanza(m.ctx));
    if (toma && en >= toma.desde + L) {   // la vuelta terminó: si se tocó algo, ya es una capa; si no, se sigue esperando
      const capa = cerrar(toma, o);
      if (capa) { m.toma = null; setGrabando(""); setQuitada(null); cambiar((x) => ({ ...x, capas: [...x.capas, capa] })); }
      else m.toma = nuevaToma(toma.id, toma.desde + L, P.current);
    } else if (toma) setGrabando(en >= toma.desde ? "va" : "espera");
    setTiempo(Math.floor(en));
  }, [cambiar]);

  const arrancar = useCallback((conCuenta) => {
    const ctx = getCtx(); if (!ctx) return null;
    if (ctx.state === "suspended") ctx.resume();
    const o = O.current, salida = ctx.createGain(), tope = ctx.createDynamicsCompressor(), previos = conCuenta ? o.pulsos : 0;
    tope.threshold.value = -8; tope.knee.value = 6; tope.ratio.value = 8; tope.attack.value = 0.003; tope.release.value = 0.15;
    salida.connect(tope); tope.connect(ctx.destination);
    const m = { ctx, salida, tope, buses: new Map(), cursor: -previos, t0: ctx.currentTime + 0.12 + previos * segundos(o), toma: null };
    M.current = m; setFase("va"); m.reloj = setInterval(paso, CADA_MS);
    return m;
  }, [paso]);

  const tocar = useCallback(() => { if (M.current) parar(); else if (O.current.capas.length) { arrancar(false); paso(); } }, [arrancar, parar, paso]);
  const grabar = useCallback(() => {
    let m = M.current; const o = O.current;
    if (m && m.toma) { quitarBus(m, m.toma.id); m.toma = null; setGrabando(""); if (!o.capas.length) parar(); return; }   // tocarlo de nuevo la descarta
    if (o.capas.length >= MAX_CAPAS) return;
    const L = largo(o), nueva = !m;
    if (nueva) m = arrancar(true);
    if (!m) return;
    const en = aTiempo(m, m.ctx.currentTime);
    m.toma = nuevaToma(Math.max(0, ...o.capas.map((k) => k.id), quitada ? quitada.capa.id : 0) + 1, nueva ? 0 : (Math.floor(en / L) + 1) * L, P.current);
    setGrabando("espera"); if (nueva) paso();
  }, [arrancar, parar, paso, quitada]);

  // Lo que se toca, mientras se graba
  const ahora = (e) => { const m = M.current, atras = e && e.timeStamp > 0 ? Math.min(0.2, Math.max(0, (performance.now() - e.timeStamp) / 1000)) : 0; return aTiempo(m, m.ctx.currentTime - tardanza(m.ctx) - atras); };
  const toma = () => (M.current && M.current.toma) || null;
  const alTocar = useCallback((boton, fuelle, e) => { const t = toma(); if (t) anotar(t, O.current, boton, fuelle, ahora(e)); }, []);
  const alSoltar = useCallback((boton) => { const t = toma(); if (t) soltar(t, O.current, boton, ahora()); }, []);
  const alSoltarTodo = useCallback(() => { const t = toma(); if (t) Object.keys(t.abiertas).forEach((b) => soltar(t, O.current, b, ahora())); }, []);
  const alGirar = useCallback((fuelle) => { const t = toma(); if (t) { const en = ahora(); Object.keys(t.abiertas).forEach((b) => { soltar(t, O.current, b, en); anotar(t, O.current, b, fuelle, en); }); } }, []);
  useEffect(() => { const t = toma(); if (t) anotarAire(t, O.current, presion, ahora()); }, [presion]);

  // Las capas ya hechas
  const editar = useCallback((id, cambio) => {
    cambiar((o) => ({ ...o, capas: o.capas.map((k) => (k.id === id ? { ...k, ...cambio } : k)) }));
    const m = M.current, b = m && m.buses.get(id), k = O.current.capas.find((x) => x.id === id);
    if (b && k) b.vol.gain.setTargetAtTime(k.muda ? 0 : k.vol, m.ctx.currentTime, 0.02);
  }, [cambiar]);
  const quitar = useCallback((id) => {
    const i = O.current.capas.findIndex((k) => k.id === id); if (i < 0) return;
    setQuitada({ capa: O.current.capas[i], i }); cambiar((o) => ({ ...o, capas: o.capas.filter((k) => k.id !== id) }));
    const m = M.current; if (m) { quitarBus(m, id); if (!O.current.capas.length && !m.toma) parar(); }
  }, [cambiar, parar]);
  const recuperar = useCallback(() => { if (!quitada || O.current.capas.length >= MAX_CAPAS) return; cambiar((o) => { const k = [...o.capas]; k.splice(quitada.i, 0, quitada.capa); return { ...o, capas: k }; }); setQuitada(null); }, [cambiar, quitada]);
  const ajustar = useCallback((cambio) => {   // compás, compases, velocidad, metrónomo
    const m = M.current, antes = O.current;
    if (m && m.toma && !("metro" in cambio)) return;
    if (antes.capas.length && ("pulsos" in cambio || "compases" in cambio)) return;   // con capas hechas, la ronda ya tiene su largo
    if (("pulsos" in cambio || "compases" in cambio)) setQuitada(null);
    cambiar((o) => limpiar({ ...o, ...cambio }));
    if (m) m.t0 += m.cursor * (segundos(antes) - segundos(O.current));   // sigue desde donde estaba, a la velocidad nueva
  }, [cambiar]);

  // Al esconder la app o salir de la pestaña, se para
  useEffect(() => { const v = () => { if (document.hidden) parar(); }; document.addEventListener("visibilitychange", v); return () => { document.removeEventListener("visibilitychange", v); parar(); }; }, [parar]);

  return { obra, fase, grabando, tiempo, quitada, tocar, grabar, editar, quitar, recuperar, ajustar, alTocar, alSoltar, alSoltarTodo, alGirar };
}
