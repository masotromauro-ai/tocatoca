// @motor
// escucha-1 (10-dic-2026): el micrófono como entrada del bandoneón — «qué notas suenan ahora y cuánto se apartan del afinado» — para las Canciones y la calibración.
// Sin React: crearEscucha() abre el micrófono (sin control automático de ganancia, ni supresión de ruido, ni cancelación de eco: alteran el sonido sostenido), corre el detector de
// mic.js en un AudioWorklet (o, si el navegador no lo tiene, en un AnalyserNode) y llama a `alOir([{midi, cents}])` unas 14 veces por segundo con las notas CONFIRMADAS
// (presentes en 3 de los últimos 5 cuadros, igual que la escucha de la pestaña Bandoneón). Nada se graba ni sale del aparato: el audio sólo se analiza.
import { micEstimar, micCents, fuenteWorklet } from "./mic.js";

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

/** `cands`: las notas (midi) que se buscan; `maxN`: cuántas a la vez (1 = una sola nota). Devuelve {parar(), poner({cands, maxN})}; rechaza si no hay micrófono o no se dio el permiso. */
export async function crearEscucha({ alOir, alOirRapido = null, cands = [], maxN = 1 }) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Este navegador no deja usar el micrófono");
  let vivo = true, ctx = null, stream = null, nodo = null, raf = 0, ultimo = 0, cfg = { cands: new Set(cands), maxN };
  const hist = [], histR = [];
  const recibir = (f) => { if (!vivo) return; hist.push(f); if (hist.length > HISTORIA) hist.shift(); alOir(confirmar(hist)); };
  stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
  const parar = () => {
    vivo = false; if (raf) cancelAnimationFrame(raf);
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
          recibir({ notas: Array.isArray(d.notas) ? d.notas : [], cents: d.cents || {} });
        };
        nodo.port.postMessage({ cands: [...cfg.cands], maxN: cfg.maxN, cents: true, rapido: !!alOirRapido });
        return { parar, poner: (n) => { cfg = { cands: new Set(n.cands || cfg.cands), maxN: n.maxN || cfg.maxN }; nodo.port.postMessage({ cands: [...cfg.cands], maxN: cfg.maxN }); } };
      } catch (e) { nodo = null; console.warn("Sin AudioWorklet, la escucha va por el camino de antes:", e); }
    }
    const an = ctx.createAnalyser(); an.fftSize = 16384; an.smoothingTimeConstant = 0.3; an.minDecibels = -110; an.maxDecibels = -5; src.connect(an);
    const N = an.fftSize, db = new Float32Array(N / 2), mag = new Float32Array(N / 2);
    const tick = (t) => {
      if (!vivo) return; raf = requestAnimationFrame(tick);
      if (t - ultimo < 70) return; ultimo = t;
      an.getFloatFrequencyData(db); for (let i = 0; i < db.length; i++) mag[i] = Math.pow(10, db[i] / 20);
      const notas = micEstimar(mag, ctx.sampleRate, N, cfg.cands, cfg.maxN), cents = {};
      for (const m of notas) cents[m] = micCents(mag, ctx.sampleRate, N, m);
      recibir({ notas, cents });
    };
    raf = requestAnimationFrame(tick);
    return { parar, poner: (n) => { cfg = { cands: new Set(n.cands || cfg.cands), maxN: n.maxN || cfg.maxN }; } };
  } catch (e) { parar(); throw e; }
}
