// afinacion-2 (22-dic-2026): el micrófono para el afinador de lengüetas. A diferencia de la escucha de las canciones (cuadro de 16384 muestras, ~0,34 s, para saber QUÉ nota suena), acá hace falta separar
// las dos lengüetas de la misma nota, que se llevan unos pocos hercios: se junta una ventana larga (VENTANA = 65536 muestras ≈ 1,4 s), se le saca el espectro con una ventana de Hann y se lo pasa a
// shared/bandoneon/lenguetas.js. Se mira cada medio segundo; se promedian los últimos tres resultados de la misma nota para que el número no baile. Nada se graba ni sale del aparato.
import { useEffect, useRef, useState } from "react";
import { fftEnLugar, micEstimar } from "../../shared/audio/mic.js";
import { analizarLenguetas, VENTANA } from "../../shared/bandoneon/lenguetas.js";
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

/** `activo`: si se escucha; `midiFijo`: la nota (midi) que se afina, o null = la que suene. → {estado: {nivel, midi, an, llena}|null, error}. */
export function useAfinador({ activo, midiFijo }) {
  const [estado, setEstado] = useState(null), [error, setError] = useState("");
  const fijo = useRef(midiFijo); fijo.current = midiFijo;
  useEffect(() => {
    if (!activo) { setEstado(null); return; }
    setError(""); let vivo = true, ctx = null, stream = null, nodo = null, timer = 0; const anillo = new Float32Array(VENTANA); let pos = 0, lleno = 0; const ultimas = [];
    const meter = (c) => { for (let i = 0; i < c.length; i++) { anillo[pos] = c[i]; pos = (pos + 1) % VENTANA; } lleno = Math.min(VENTANA, lleno + c.length); };
    const mirar = () => {
      if (!vivo || !ctx) return;
      if (lleno < VENTANA) { setEstado({ nivel: 0, midi: null, an: null, llena: false, lleno: lleno / VENTANA }); return; }
      const mag = espectroLargo(anillo, pos), sr = ctx.sampleRate, ref = leerRef(), bin = sr / VENTANA;
      let nivel = 0; for (let i = Math.floor(80 / bin); i < Math.min(mag.length, Math.floor(3000 / bin)); i++) if (mag[i] > nivel) nivel = mag[i];
      if (nivel < pisoDe(leerUmbral())) { ultimas.length = 0; setEstado({ nivel, midi: null, an: null, llena: true }); return; }
      const midi = fijo.current || (micEstimar(mag, sr, VENTANA, NOTAS, 1, 0, 0, ref)[0] ?? null);
      const an = midi ? analizarLenguetas(mag, sr, VENTANA, midi, ref) : null;
      if (an) { ultimas.push(an); if (ultimas.length > 3) ultimas.shift(); } else ultimas.length = 0;
      // lo mismo de los últimos cuadros (misma nota y las dos lengüetas separadas): la mediana de cada una, para que no baile
      const mismos = ultimas.filter((x) => x.midi === (an && an.midi) && x.resueltas === (an && an.resueltas));
      let mostrar = an;
      if (an && mismos.length >= 2) { const med = (k, g) => { const v = mismos.map((x) => x.lenguetas[k][g]).sort((a, b) => a - b); return v[v.length >> 1]; }; mostrar = { ...an, lenguetas: an.lenguetas.map((l, k) => ({ hz: med(k, "hz"), cents: med(k, "cents") })), batido: an.resueltas ? med(1, "hz") - med(0, "hz") : 0 }; }
      setEstado({ nivel, midi, an: mostrar, llena: true });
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
        timer = setInterval(() => { try { mirar(); } catch (e) { /* un hilo nunca tira */ } }, 500);
      } catch (e) { if (vivo) setError("No se pudo usar el micrófono: " + ((e && e.message) || "no hay permiso")); }
    })();
    return () => { vivo = false; if (timer) clearInterval(timer); try { if (nodo) { if (nodo.port) nodo.port.onmessage = null; nodo.disconnect(); } } catch (e) {} if (stream) stream.getTracks().forEach((x) => x.stop()); if (ctx && ctx.state !== "closed") ctx.close().catch(() => {}); };
  }, [activo]);
  return { estado, error };
}
