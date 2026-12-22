// afinacion-3 (22-dic-2026): el micrófono para el afinador de lengüetas. A diferencia de la escucha de las canciones (cuadro de 16384 muestras, ~0,34 s, para saber QUÉ nota suena), acá se mide la altura exacta de
// cada lengüeta: se junta una ventana larga (VENTANA = 65536 muestras ≈ 1,4 s), se le saca el espectro con una ventana de Hann y se lo pasa a shared/bandoneon/lenguetas.js, que también decide qué se
// muestra y cuándo está listo. Lo medido queda en pantalla al soltar la nota. Nada se graba ni sale del aparato.
import { useCallback, useEffect, useRef, useState } from "react";
import { fftEnLugar, micEstimar } from "../../shared/audio/mic.js";
import { SIN_MEDIR, VENTANA, analizarLenguetas, notaDeAbajo, seguir, soltar } from "../../shared/bandoneon/lenguetas.js";
import { leerRef } from "../../shared/audio/referencia.js";
import { leerUmbral, pisoDe } from "../../shared/audio/escucha.js";

const NOTAS = new Set(Array.from({ length: 61 }, (_, i) => 36 + i));   // Do2 a Do7: todo lo que da un bandoneón (una octava arriba de lo escrito)
const PCM = `class PcmBandoMaps extends AudioWorkletProcessor { constructor(){ super(); this.b = new Float32Array(2048); this.n = 0; } process(i){ const c = i[0] && i[0][0]; if (!c) return true; for (let k = 0; k < c.length; k++){ this.b[this.n++] = c[k]; if (this.n === 2048){ this.port.postMessage(this.b.slice(0)); this.n = 0; } } return true; } } registerProcessor("pcm-bandomaps", PcmBandoMaps);`;

/** Un espectro de |X|/N·4 con ventana de Hann sobre las últimas VENTANA muestras del anillo. */
export function espectroLargo(anillo, pos) {
  const N = VENTANA, re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0, j = pos; i < N; i++, j = (j + 1) % N) re[i] = anillo[j] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1)));
  fftEnLugar(re, im);
  const mag = new Float32Array(N / 2);
  for (let k = 0; k < N / 2; k++) { mag[k] = Math.hypot(re[k], im[k]) / N * 4; }
  return mag;
}

/** `activo`: si se escucha; `midiFijo`: la nota (midi) que se afina, o null = la que suene; `una`: suena una sola lengüeta.
 *  → {estado: {listo, fase: "espera"|"juntando"|"midiendo"|"lista", lleno, muestra (queda aunque se suelte la nota)}|null, error, olvidar()}. */
export function useAfinador({ activo, midiFijo, una }) {
  const [estado, setEstado] = useState(null), [error, setError] = useState("");
  const pide = useRef({}); pide.current = { midiFijo, una };
  const med = useRef(SIN_MEDIR);
  const olvidar = useCallback(() => { med.current = SIN_MEDIR; setEstado((e) => (e ? { ...e, muestra: null } : e)); }, []);
  useEffect(() => { olvidar(); }, [midiFijo, una, olvidar]);
  useEffect(() => {
    if (!activo) { setEstado((e) => (e && e.muestra ? { ...e, listo: false, fase: "espera" } : null)); return; }
    setError(""); let vivo = true, ctx = null, stream = null, nodo = null, timer = 0; const anillo = new Float32Array(VENTANA); let pos = 0, lleno = 0, tope = 0, callado = 0, arranco = false;
    const publicar = (fase) => setEstado({ listo: true, fase, lleno: lleno / VENTANA, muestra: med.current.muestra });
    // Una nota por ventana: al arrancar una nota y al soltarla se vacía lo juntado, así no se mezclan dos notas (ni la misma abriendo y cerrando, que son otras lengüetas)
    const meter = (c) => {
      let s = 0; for (let i = 0; i < c.length; i++) s += c[i] * c[i];
      const fuerza = Math.sqrt(s / c.length);
      if (tope && fuerza > 4 * tope && fuerza > 0.0015) { lleno = 0; arranco = true; med.current = soltar(med.current); }
      tope = Math.max(tope, fuerza); callado = fuerza < 0.25 * tope ? callado + c.length : 0;
      if (callado > ctx.sampleRate * 0.13) { lleno = 0; tope = fuerza; callado = 0; arranco = false; med.current = soltar(med.current); }
      for (let i = 0; i < c.length; i++) { anillo[pos] = c[i]; pos = (pos + 1) % VENTANA; } lleno = Math.min(VENTANA, lleno + c.length);
    };
    const mirar = () => {
      if (!vivo || !ctx) return;
      if (lleno < VENTANA) { publicar(arranco ? "juntando" : "espera"); return; }
      const mag = espectroLargo(anillo, pos), sr = ctx.sampleRate, ref = leerRef(), bin = sr / VENTANA, { midiFijo: fijo, una: sola } = pide.current;
      let nivel = 0; for (let i = Math.floor(80 / bin); i < Math.min(mag.length, Math.floor(3000 / bin)); i++) if (mag[i] > nivel) nivel = mag[i];
      const oida = nivel < pisoDe(leerUmbral()) ? null : fijo || (micEstimar(mag, sr, VENTANA, NOTAS, 1, 0, 0, ref)[0] ?? null), midi = oida && !fijo ? notaDeAbajo(mag, sr, VENTANA, oida, ref) : oida;
      med.current = seguir(med.current, { nivel, an: midi ? analizarLenguetas(mag, sr, VENTANA, midi, ref, { una: sola }) : null });
      publicar(!med.current.sonando ? "espera" : med.current.lecturas.length >= 2 && med.current.muestra.lista ? "lista" : "midiendo");
    };
    (async () => {
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Este navegador no deja usar el micrófono");
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
        const AC = window.AudioContext || window.webkitAudioContext; ctx = new AC(); if (ctx.state === "suspended") await ctx.resume();
        if (!vivo) return;
        const src = ctx.createMediaStreamSource(stream), mudo = ctx.createGain(); mudo.gain.value = 0;
        if (ctx.audioWorklet && window.AudioWorkletNode) {
          try {
            const url = URL.createObjectURL(new Blob([PCM], { type: "text/javascript" }));
            try { await ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
            nodo = new AudioWorkletNode(ctx, "pcm-bandomaps", { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
            nodo.port.onmessage = (e) => { if (vivo) meter(e.data); };
          } catch (e) { nodo = null; }
        }
        if (!nodo) { nodo = ctx.createScriptProcessor(4096, 1, 1); nodo.onaudioprocess = (e) => { if (vivo) meter(e.inputBuffer.getChannelData(0)); }; }
        src.connect(nodo); nodo.connect(mudo); mudo.connect(ctx.destination);
        timer = setInterval(() => { try { mirar(); } catch (e) { /* un hilo nunca tira */ } }, 350);
      } catch (e) { if (vivo) setError("No se pudo usar el micrófono: " + ((e && e.message) || "no hay permiso")); }
    })();
    return () => { vivo = false; if (timer) clearInterval(timer); try { if (nodo) { if (nodo.port) nodo.port.onmessage = null; nodo.disconnect(); } } catch (e) {} if (stream) stream.getTracks().forEach((x) => x.stop()); if (ctx && ctx.state !== "closed") ctx.close().catch(() => {}); };
  }, [activo]);
  return { estado, error, olvidar };
}
