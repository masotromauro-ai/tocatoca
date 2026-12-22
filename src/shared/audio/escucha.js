// @motor
// escucha-1 (10-dic-2026): el micrófono como entrada del bandoneón — «qué notas suenan ahora y cuánto se apartan del afinado» — para las Canciones y la calibración.
// Sin React: crearEscucha() abre el micrófono (sin control automático de ganancia, ni supresión de ruido, ni cancelación de eco: alteran el sonido sostenido), corre el detector de
// mic.js en un AudioWorklet (o, si el navegador no lo tiene, en un AnalyserNode) y llama a `alOir([{midi, cents}])` unas 14 veces por segundo con las notas CONFIRMADAS
// (presentes en 3 de los últimos 5 cuadros, igual que la escucha de la pestaña Bandoneón). Nada se graba ni sale del aparato: el audio sólo se analiza.
import { micEstimar, micEsperada, micCents, micNivel, micPico, fuenteWorklet } from "./mic.js";
import { CLAVES } from "../claves.js";
import { leerRef } from "./referencia.js";

// calib-4 (14-dic-2026, Mauro: «la escucha interpreta el sonido de una tecla tocada cuando no hay nada, por el sonido del ambiente… una regulación de la capacidad de escucha del micrófono para
// que busque solamente la frecuencia… para estar seguros de que es la tecla lo que activa la sensibilidad»): el UMBRAL (0–100, por aparato) fija el nivel mínimo que tiene que alcanzar una nota
// (`pisoDe`, de 1e-3 a 3e-2 en la escala del AnalyserNode) y, mientras no sea 0, que sobresalga 200 veces del ruido de fondo (`promDe`). 0 = el detector de antes; el inicial es 35.
export const UMBRAL_INICIAL = 35, PROMINENCIA = 200;
const entre = (u) => Math.max(0, Math.min(100, Number.isFinite(u) ? u : UMBRAL_INICIAL));
export const pisoDe = (u) => 1e-3 * Math.pow(30, entre(u) / 100);
export const promDe = (u) => (entre(u) > 0 ? PROMINENCIA : 0);
/** El umbral con que dejar el aparato después de oír el ruido de fondo `ruido` (el nivel más alto que alcanzó en silencio): el piso queda 2,5 veces más arriba. Pura. */
export const umbralParaRuido = (ruido) => Math.round(entre(100 * Math.log(Math.max(1e-3, 2.5 * (ruido || 0)) / 1e-3) / Math.log(30)));
export function leerUmbral() { try { const v = JSON.parse(localStorage.getItem(CLAVES.escucha) || "{}"); return entre(v.umbral === undefined ? UMBRAL_INICIAL : v.umbral); } catch (e) { return UMBRAL_INICIAL; } }
/** Guarda el umbral y avisa a las escuchas abiertas (cambian al instante) y a quien dibuje el medidor. */
export function guardarUmbral(u) { const n = entre(u); try { let v = {}; try { v = JSON.parse(localStorage.getItem(CLAVES.escucha) || "{}") || {}; } catch (e) {} v.umbral = n; localStorage.setItem(CLAVES.escucha, JSON.stringify(v)); } catch (e) {} try { window.dispatchEvent(new CustomEvent("bandomaps-umbral", { detail: n })); } catch (e) {} return n; }
/** El medidor: cada escucha abierta manda el nivel que oye (el pico más alto del espectro) por este evento: `window.addEventListener("bandomaps-nivel", (e) => e.detail)`. */

export const HISTORIA = 5, NECESITO = 3;

/** Junta los últimos cuadros {notas, cents} y devuelve las confirmadas [{midi, cents}] (cents promediado). Pura: la prueba la corre sin micrófono. */
export function confirmar(hist) {
  const cuenta = new Map(), suma = new Map();
  for (const f of hist) for (const m of f.notas) { cuenta.set(m, (cuenta.get(m) || 0) + 1); if (Number.isFinite(f.cents && f.cents[m])) { const s = suma.get(m) || [0, 0]; s[0] += f.cents[m]; s[1]++; suma.set(m, s); } }
  const falta = Math.min(NECESITO, Math.ceil(hist.length * 0.6));
  return [...cuenta].filter(([, c]) => c >= falta).map(([m]) => { const s = suma.get(m); return { midi: m, cents: s && s[1] ? Math.round(s[0] / s[1] * 10) / 10 : null }; }).sort((a, b) => a.midi - b.midi);
}

// escucha-2 (10-dic-2026): con `alOirRapido` el worklet manda además el cuadro corto (~85 ms, cada ~11 ms) y se confirma con 2 seguidos (RAPIDA_NECESITO):
// la nota nueva se sabe en ~60 ms en vez de ~370 (lo mide pruebas/escucha.mjs con las muestras reales). Sirve para ACEPTAR la nota que se espera; los errores
// y la afinación siguen saliendo del cuadro largo, que no se confunde. Sin AudioWorklet (navegadores viejos) no hay camino rápido: queda el de siempre.
export const RAPIDA_NECESITO = 2;
/** Los cuadros rápidos [[midi…]…] → las notas presentes en los últimos RAPIDA_NECESITO. Pura. */
export function confirmarRapida(hist) {
  if (hist.length < RAPIDA_NECESITO) return [];
  const u = hist.slice(-RAPIDA_NECESITO);
  return u[0].filter((m) => u.every((f) => f.includes(m))).sort((a, b) => a - b);
}

/** `amplias` (calib-5): todas las notas posibles; sólo se prueban si no se reconoce nada de `cands` (una tecla que suena MUY fuera de lo esperado, p. ej. un Si3 donde va un Do2).
 *  `cands`: las notas (midi) que se buscan; `maxN`: cuántas a la vez (1 = una sola nota). Devuelve {parar(), poner({cands, maxN})}; rechaza si no hay micrófono o no se dio el permiso. */
export async function crearEscucha({ alOir, alOirRapido = null, cands = [], maxN = 1, esperada = null, amplias = null }) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Este navegador no deja usar el micrófono");
  let vivo = true, ctx = null, stream = null, nodo = null, raf = 0, ultimo = 0, cfg = { cands: new Set(cands), maxN, esperada, amplias: amplias ? new Set(amplias) : null }, umbral = leerUmbral(), ref = leerRef();
  const nivelar = (n) => { try { window.dispatchEvent(new CustomEvent("bandomaps-nivel", { detail: n })); } catch (e) {} };
  const picar = (p) => { try { window.dispatchEvent(new CustomEvent("bandomaps-pico", { detail: p })); } catch (e) {} };   // calib-5: el pico más fuerte {f, v}, para decir qué oye el micrófono
  const alUmbral = (e) => { umbral = entre(e.detail); if (nodo) nodo.port.postMessage({ piso: pisoDe(umbral), prom: promDe(umbral) }); };
  const alRef = (e) => { ref = Number(e.detail) > 0 ? Number(e.detail) : ref; if (nodo) nodo.port.postMessage({ ref }); };   // afinacion-2: el La4 cambia al instante
  window.addEventListener("bandomaps-umbral", alUmbral); window.addEventListener("bandomaps-ref", alRef);
  const hist = [], histR = [];
  const recibir = (f) => { if (!vivo) return; hist.push(f); if (hist.length > HISTORIA) hist.shift(); alOir(confirmar(hist)); };
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
  const parar = () => {
    vivo = false; if (raf) cancelAnimationFrame(raf); window.removeEventListener("bandomaps-umbral", alUmbral); window.removeEventListener("bandomaps-ref", alRef);
    if (nodo) { nodo.port.onmessage = null; try { nodo.disconnect(); } catch (e) {} }
    if (stream) stream.getTracks().forEach((x) => x.stop());
    if (ctx && ctx.state !== "closed") ctx.close().catch(() => {});
  };
  try {
    const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
    if (ctx.state === "suspended") await ctx.resume();
    if (!vivo) { parar(); return { parar, poner() {} }; }
    const src = ctx.createMediaStreamSource(stream);
    if (ctx.audioWorklet && window.AudioWorkletNode) {
      try {
        const url = URL.createObjectURL(new Blob([fuenteWorklet()], { type: "text/javascript" }));
        try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
        nodo = new AudioWorkletNode(ctx, "escucha-bandomaps", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
        const mudo = ctx.createGain(); mudo.gain.value = 0;
        src.connect(nodo); nodo.connect(mudo); mudo.connect(ctx.destination);   // conectado para que corra; no suena
        nodo.port.onmessage = (e) => {
          const d = e.data || {};
          if (d.r) { if (!vivo || !alOirRapido) return; histR.push(d.r); if (histR.length > RAPIDA_NECESITO) histR.shift(); alOirRapido(confirmarRapida(histR)); return; }
          if (Number.isFinite(d.nivel)) nivelar(d.nivel);
          if (d.pico) picar(d.pico);
          recibir({ notas: Array.isArray(d.notas) ? d.notas : [], cents: d.cents || {} });
        };
        nodo.port.postMessage({ cands: [...cfg.cands], maxN: cfg.maxN, cents: true, rapido: !!alOirRapido, piso: pisoDe(umbral), prom: promDe(umbral), ref, esperada: cfg.esperada, amplias: cfg.amplias ? [...cfg.amplias] : null });
        return { parar, poner: (n) => { cfg = { cands: new Set(n.cands || cfg.cands), maxN: n.maxN || cfg.maxN, esperada: n.esperada !== undefined ? n.esperada : cfg.esperada, amplias: cfg.amplias }; nodo.port.postMessage({ cands: [...cfg.cands], maxN: cfg.maxN, esperada: cfg.esperada }); } };
      } catch (e) { nodo = null; console.warn("Sin AudioWorklet, la escucha va por el camino de antes:", e); }
    }
    const an = ctx.createAnalyser(); an.fftSize = 16384; an.smoothingTimeConstant = 0.3; an.minDecibels = -110; an.maxDecibels = -5; src.connect(an);
    const N = an.fftSize, db = new Float32Array(N / 2), mag = new Float32Array(N / 2);
    const tick = (t) => {
      if (!vivo) return; raf = requestAnimationFrame(tick);
      if (t - ultimo < 70) return; ultimo = t;
      an.getFloatFrequencyData(db); for (let i = 0; i < db.length; i++) mag[i] = Math.pow(10, db[i] / 20);
      nivelar(micNivel(mag, ctx.sampleRate, N)); picar(micPico(mag, ctx.sampleRate, N));
      let notas = micEstimar(mag, ctx.sampleRate, N, cfg.cands, cfg.maxN, pisoDe(umbral), promDe(umbral), ref); const cents = {};
      if (!notas.length && cfg.esperada !== null) { const e = micEsperada(mag, ctx.sampleRate, N, cfg.esperada, pisoDe(umbral), promDe(umbral), ref); if (e !== null) notas = [e]; }
      if (!notas.length && cfg.amplias) notas = micEstimar(mag, ctx.sampleRate, N, cfg.amplias, 1, pisoDe(umbral), promDe(umbral), ref);
      for (const m of notas) cents[m] = micCents(mag, ctx.sampleRate, N, m, ref);
      recibir({ notas, cents });
    };
    raf = requestAnimationFrame(tick);
    return { parar, poner: (n) => { cfg = { cands: new Set(n.cands || cfg.cands), maxN: n.maxN || cfg.maxN, esperada: n.esperada !== undefined ? n.esperada : cfg.esperada, amplias: cfg.amplias }; } };
  } catch (e) { parar(); throw e; }
}
