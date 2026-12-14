// @motor
// latencia-1 (14-dic-2026, Mauro: «¿es posible aumentar de forma significativa la velocidad de reacción de la escucha del micrófono… en una APK nativa?»): antes de
// decidir, MEDIR en cada aparato cuánto tarda de verdad. Dos partes, en el mismo reloj del audio (el `currentFrame` del worklet):
//   1. Ida y vuelta: el parlante hace un pitido en un instante conocido y el worklet anota la primera muestra en que el micrófono lo oye. Eso es salida + entrada
//      del aparato (lo que una APK con la entrada de baja latencia de Android podría achicar). La salida la informa el navegador (`outputLatency`), si la informa.
//   2. Reconocer la nota: suena una muestra real del bandoneón y el worklet corre EL MISMO cuadro corto que la escucha de Canciones (escucha-2: 4096 muestras, cada
//      ~11 ms, 2 cuadros seguidos); se mide desde que el micrófono la oye hasta que la reconoce. Es la parte del algoritmo, en este procesador.
// Nada se graba ni sale del aparato. La lógica pura (mediana, resumen, texto) y el procesador viven acá; la pantalla es features/bandoneon/MedirMicrofono.jsx.
import { fftEnLugar, espectroComoAnalizador, micEstimar } from "./mic.js";

export const MEDIR = { pitidos: 6, sepPitido: 0.7, notas: 4, sepNota: 1.5, objetivo: 69, muestra: "muestras/bando-der-abre-69.wav", espera: 0.35 };
export const CANDS_MEDIR = Array.from({ length: 37 }, (_, i) => 57 + i);   // la mano derecha entera: más difícil que una canción, que busca sólo sus notas

export function mediana(xs) {
  const v = xs.filter(Number.isFinite).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** {ida:[ms], reconocer:[ms], salidaMs, informadaMs} → los números redondos que se muestran. Sin 3 medidas de una parte, esa parte es null (no alcanza). */
export function resumen({ ida = [], reconocer = [], salidaMs = null, informadaMs = null }) {
  const r = (x) => (x === null || !Number.isFinite(x) ? null : Math.round(x));
  const idaMs = ida.filter(Number.isFinite).length >= 3 ? r(mediana(ida)) : null;
  const recMs = reconocer.filter(Number.isFinite).length >= 3 ? r(mediana(reconocer)) : null;
  const sal = Number.isFinite(salidaMs) && salidaMs > 0 ? r(salidaMs) : null;
  const entradaMs = idaMs !== null && sal !== null && idaMs > sal ? idaMs - sal : null;
  const total = recMs === null ? null : entradaMs !== null ? entradaMs + recMs : idaMs !== null ? idaMs + recMs : null;
  return { idaMs, reconocerMs: recMs, salidaMs: sal, entradaMs, informadaMs: r(informadaMs), totalMs: total, totalEsTope: total !== null && entradaMs === null,
    oyo: { pitidos: ida.filter(Number.isFinite).length, notas: reconocer.filter(Number.isFinite).length } };
}

/** El texto para copiar y mandar (sin nada de la persona: el aparato es el navegador que se describe a sí mismo). */
export function textoResumen(s, aparato = "") {
  const ms = (x) => (x === null ? "—" : `${x} ms`);
  return [
    "BandoMaps · retraso del micrófono" + (aparato ? ` · ${aparato}` : ""),
    `Ida y vuelta (parlante → micrófono): ${ms(s.idaMs)} (${s.oyo.pitidos} pitidos oídos)`,
    `Salida informada por el navegador: ${ms(s.salidaMs)}`,
    `Entrada estimada: ${ms(s.entradaMs)}` + (s.informadaMs !== null ? ` (el micrófono dice ${s.informadaMs} ms)` : ""),
    `Reconocer la nota (escucha rápida): ${ms(s.reconocerMs)} (${s.oyo.notas} notas)`,
    `Total con el bandoneón: ${s.totalMs === null ? "—" : (s.totalEsTope ? "como mucho " : "") + s.totalMs + " ms"}`,
  ].join("\n");
}

// El procesador: anota la PRIMERA muestra que supera el ruido después de {armar}, y si {armar} trae `objetivo`, corre el cuadro corto de la escucha (el mismo
// cálculo y la misma cadencia que procesadorEscucha de mic.js) hasta que 2 cuadros seguidos traen esa nota. Manda {onset} y {reconoce, onset} en muestras.
function procesadorMedicion() {
  class MedicionBandoMaps extends AudioWorkletProcessor {
    constructor() {
      super();
      this.Nr = sampleRate > 60000 ? 8192 : 4096; this.cadaR = this.Nr / 8; this.desdeR = 0;
      this.buf = new Float32Array(this.Nr); this.pos = 0; this.lleno = 0;
      this.ruido = 0.002; this.armado = false; this.onset = -1; this.objetivo = null; this.cands = new Set(); this.maxN = 2; this.hist = [];
      this.port.onmessage = (e) => { const d = e.data || {};
        if (d.armar) { this.armado = true; this.onset = -1; this.hist = []; this.objetivo = Number.isFinite(d.armar.objetivo) ? d.armar.objetivo : null;
          if (Array.isArray(d.armar.cands)) this.cands = new Set(d.armar.cands); if (d.armar.maxN) this.maxN = d.armar.maxN; }
        if (d.desarmar) { this.armado = false; this.objetivo = null; } };
    }
    process(inputs) {
      const ch = inputs[0] && inputs[0][0];
      if (!ch) return true;
      const f0 = currentFrame;
      let pico = 0;
      const umbral = Math.max(0.01, this.ruido * 6);
      for (let i = 0; i < ch.length; i++) {
        const x = ch[i], a = x < 0 ? -x : x; if (a > pico) pico = a;
        this.buf[this.pos] = x; this.pos = (this.pos + 1) % this.Nr;
        if (this.armado && this.onset < 0 && a > umbral) { this.onset = f0 + i; this.port.postMessage({ onset: this.onset }); if (this.objetivo === null) this.armado = false; }
      }
      if (!this.armado || this.onset < 0) this.ruido = this.ruido * 0.95 + pico * 0.05;   // el ruido de fondo se sigue mientras no suena nada
      this.lleno = Math.min(this.Nr, this.lleno + ch.length); this.desdeR += ch.length;
      if (this.lleno >= this.Nr && this.desdeR >= this.cadaR) {
        this.desdeR = 0;
        if (this.armado && this.objetivo !== null && this.onset >= 0) {
          const xr = new Float32Array(this.Nr);
          for (let i = 0, j = this.pos; i < this.Nr; i++, j = (j + 1) % this.Nr) xr[i] = this.buf[j];
          const est = micEstimar(espectroComoAnalizador(xr, null, 0), sampleRate, this.Nr, this.cands, this.maxN);
          this.hist.push(est.includes(this.objetivo)); if (this.hist.length > 2) this.hist.shift();
          if (this.hist.length === 2 && this.hist[0] && this.hist[1]) { this.port.postMessage({ reconoce: f0 + ch.length, onset: this.onset }); this.armado = false; }
        }
      }
      return true;
    }
  }
  registerProcessor("medicion-bandomaps", MedicionBandoMaps);
}

/** El código del worklet de la medición, con las MISMAS funciones de mic.js que la escucha. */
export function fuenteMedicion() {
  return [fftEnLugar, espectroComoAnalizador, micEstimar].map(String).join("\n") + "\n(" + String(procesadorMedicion) + ")();\n";
}

const esperar = (s) => new Promise((r) => setTimeout(r, s * 1000));

/** La medición entera en el navegador (unos 12 s). `alAvance(texto)` cuenta por dónde va. Devuelve {ida, reconocer, salidaMs, informadaMs}. */
export async function medirLatencia({ alAvance = () => {}, cancelado = () => false } = {}) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Este navegador no deja usar el micrófono");
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || !(AC.prototype && "audioWorklet" in AC.prototype) || !window.AudioWorkletNode) throw new Error("Este navegador no tiene AudioWorklet: no se puede medir");
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
  const ctx = new AC({ latencyHint: "interactive" });
  let nodo = null;
  try {
    if (ctx.state === "suspended") await ctx.resume();
    const url = URL.createObjectURL(new Blob([fuenteMedicion()], { type: "text/javascript" }));
    try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    nodo = new AudioWorkletNode(ctx, "medicion-bandomaps", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
    const mudo = ctx.createGain(); mudo.gain.value = 0;
    ctx.createMediaStreamSource(stream).connect(nodo); nodo.connect(mudo); mudo.connect(ctx.destination);
    let espera = null;
    nodo.port.onmessage = (e) => { if (espera) espera(e.data || {}); };
    const hasta = (cond, seg) => new Promise((ok) => { const t = setTimeout(() => { espera = null; ok(null); }, seg * 1000); espera = (d) => { if (cond(d)) { clearTimeout(t); espera = null; ok(d); } }; });
    const sr = ctx.sampleRate, ida = [], reconocer = [];
    await esperar(0.6);   // el micrófono recién abierto trae un golpe; y el ruido de fondo se aprende

    for (let k = 0; k < MEDIR.pitidos && !cancelado(); k++) {
      alAvance(`Pitido ${k + 1} de ${MEDIR.pitidos}…`);
      nodo.port.postMessage({ armar: {} });
      const t0 = ctx.currentTime + MEDIR.espera, o = ctx.createOscillator(), gn = ctx.createGain();
      o.frequency.value = 1500; gn.gain.setValueAtTime(0, t0); gn.gain.linearRampToValueAtTime(0.9, t0 + 0.001); gn.gain.setValueAtTime(0.9, t0 + 0.03); gn.gain.linearRampToValueAtTime(0, t0 + 0.05);
      o.connect(gn); gn.connect(ctx.destination); o.start(t0); o.stop(t0 + 0.06);
      const d = await hasta((x) => Number.isFinite(x.onset), MEDIR.espera + MEDIR.sepPitido);
      if (d && d.onset / sr > t0) ida.push((d.onset / sr - t0) * 1000);
      nodo.port.postMessage({ desarmar: true }); await esperar(Math.max(0.15, t0 + 0.4 - ctx.currentTime));
    }

    let buf = null;
    try { const r = await fetch(new URL(MEDIR.muestra, document.baseURI)); buf = await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) { buf = null; }
    for (let k = 0; buf && k < MEDIR.notas && !cancelado(); k++) {
      alAvance(`Nota ${k + 1} de ${MEDIR.notas}…`);
      nodo.port.postMessage({ armar: { objetivo: MEDIR.objetivo, cands: CANDS_MEDIR, maxN: 2 } });
      const t0 = ctx.currentTime + MEDIR.espera, s = ctx.createBufferSource(), gn = ctx.createGain();
      s.buffer = buf; gn.gain.value = 1; s.connect(gn); gn.connect(ctx.destination); s.start(t0); s.stop(t0 + 0.8);
      const d = await hasta((x) => Number.isFinite(x.reconoce), MEDIR.espera + MEDIR.sepNota);
      if (d && d.reconoce > d.onset && d.onset / sr >= t0) reconocer.push((d.reconoce - d.onset) / sr * 1000);
      nodo.port.postMessage({ desarmar: true }); await esperar(Math.max(0.3, t0 + 1.3 - ctx.currentTime));   // que la nota anterior termine de sonar
    }
    const pista = stream.getAudioTracks()[0], ajustes = pista && pista.getSettings ? pista.getSettings() : {};
    return { ida, reconocer, salidaMs: Number.isFinite(ctx.outputLatency) ? ctx.outputLatency * 1000 : null,
      informadaMs: Number.isFinite(ajustes.latency) && ajustes.latency > 0 ? ajustes.latency * 1000 : null, sinMuestra: !buf };
  } finally {
    if (nodo) { nodo.port.onmessage = null; try { nodo.disconnect(); } catch (e) {} }
    stream.getTracks().forEach((x) => x.stop());
    if (ctx.state !== "closed") ctx.close().catch(() => {});
  }
}
