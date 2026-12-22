// @motor
// Escucha por micrófono: estima la nota.

// ─── Escucha por micrófono: detector de varias notas por espectro, acotado a las notas que el teclado puede producir ───
// calib-4 (14-dic-2026, Mauro: «la escucha interpreta el sonido de una tecla tocada cuando no hay nada, por el sonido del ambiente… que busque solamente la frecuencia»): `piso` es el
// nivel mínimo (en la escala del AnalyserNode: un seno de amplitud 1 da 0,21) que tiene que alcanzar la nota para contar, y `prom` cuántas veces tiene que sobresalir del ruido de fondo
// (la mediana del espectro): el ruido de ambiente es parejo, una lengüeta es un pico. Sin ellos (1e-3 y 0) es el detector de siempre.
export function micNivel(mag,sr,N){ const binHz=sr/N, nb=mag.length; let m=0; for(let i=Math.floor(40/binHz);i<Math.min(nb,Math.floor(3000/binHz));i++) if(mag[i]>m) m=mag[i]; return m; }
/** El pico más fuerte del espectro (40–3000 Hz): {f en Hz, v}. Para decirle a la persona qué está oyendo el micrófono cuando no reconoce ninguna nota. */
export function micPico(mag,sr,N){ const binHz=sr/N, nb=mag.length; let m=0,k=0; for(let i=Math.max(1,Math.floor(40/binHz));i<Math.min(nb-1,Math.floor(3000/binHz));i++) if(mag[i]>m){m=mag[i];k=i;} if(!k) return {f:0,v:0}; const a=mag[k-1],b=mag[k],c=mag[k+1],d=a-2*b+c, delta=d<0?0.5*(a-c)/d:0; return {f:(k+delta)*binHz,v:m}; }
// calib-5 (14-dic-2026, Mauro: Do2 cerrando «no llega a reconocer»): una nota GRAVE por el micrófono de un teléfono llega con la fundamental casi sin energía y los armónicos 2 a 5 fuertes («fundamental
// ausente»), y micEstimar —que mira todas las notas posibles y ve que una octava arriba explica casi igual— no devuelve nada. Cuando se SABE qué nota se espera (la calibración), se pregunta de otra manera:
// ¿tiene el espectro el peine de armónicos de esa nota (o de su octava, que es la que de verdad suena)? Hace falta que al menos 3 de sus primeros 5 armónicos sobresalgan, que el pico más fuerte de todo el
// espectro sea uno de ellos y que se pase el piso y la prominencia. Devuelve la altura que coincide (la octava real o la escrita) o null.
export function micEsperada(mag,sr,N,midi,piso,prom,ref){
  const la=ref>0?ref:440;   // afinacion-2: el La4 del bandoneón (440 si no se dice)
  const binHz=sr/N, nb=mag.length, pisoAbs=piso>0?piso:1e-3;
  const pk=(g)=>{ const k=g/binHz; let m=0; for(let i=Math.max(1,Math.floor(k*0.985-0.5));i<=Math.min(nb-2,Math.ceil(k*1.015+0.5));i++) if(mag[i]>m) m=mag[i]; return m; };
  let nivel=0; for(let i=Math.floor(40/binHz);i<Math.min(nb,Math.floor(3000/binHz));i++) if(mag[i]>nivel) nivel=mag[i];
  if(nivel<pisoAbs) return null;
  let med=0; if(prom>0){ const v=[]; for(let i=Math.max(1,Math.floor(100/binHz));i<Math.min(nb,Math.floor(3000/binHz));i++) v.push(mag[i]); v.sort((a,b)=>a-b); med=v.length?v[v.length>>1]:0; }
  for(const m of [midi+12,midi]){
    const f=la*Math.pow(2,(m-69)/12), p=[1,2,3,4,5].map((h)=>f*h>4000?0:pk(f*h)), pm=Math.max(...p);
    if(pm>=0.6*nivel && pm>=pisoAbs && (!(prom>0)||pm>=prom*med) && p.filter((x)=>x>=0.3*pm).length>=3) return m;
  }
  return null;
}
export function micEstimar(mag,sr,N,cands,maxN,piso,prom,ref){
  const binHz=sr/N, nb=mag.length, la=ref>0?ref:440;   // afinacion-2: el La4 del bandoneón (440 si no se dice)
  const res=Float32Array.from(mag);
  const win=(f)=>{ const k=f/binHz; return [Math.max(1,Math.floor(k*0.985-0.5)),Math.min(nb-2,Math.ceil(k*1.015+0.5))]; };
  const peak=(f)=>{ const [a,b]=win(f); let m=0; for(let i=a;i<=b;i++) if(res[i]>m) m=res[i]; return m; };
  let maxAll=0; for(let i=Math.floor(40/binHz);i<Math.min(nb,Math.floor(3000/binHz));i++) if(res[i]>maxAll) maxAll=res[i];
  const pisoAbs=piso>0?piso:1e-3, promMin=prom>0?prom:0;
  if(maxAll<pisoAbs) return [];
  let med=0; if(promMin>0){ const v=[]; for(let i=Math.max(1,Math.floor(100/binHz));i<Math.min(nb,Math.floor(3000/binHz));i++) v.push(res[i]); v.sort((a,b)=>a-b); med=v.length?v[v.length>>1]:0; }
  const W=[1,.7,.5,.35,.25,.18], salida=[]; let primero=0;
  const puntaje=new Map();
  const score=(m)=>{ const f=la*Math.pow(2,(m-69)/12); if(f<55||f>2400) return 0;   // 2400 Hz (calib-3): la octava de la tecla más aguda (Si5 ≈ 988 Hz → 1976 Hz) a veces suena más que la fundamental, sobre todo por el micrófono de un teléfono
    const p=[]; for(let h=1;h<=6;h++){ p.push(f*h>4000?0:peak(f*h)); }
    let s=0; for(let h=0;h<6;h++) s+=W[h]*p[h];
    s*=Math.min(1,0.15+2.5*p[0]/Math.max(p[0],p[1],p[2],1e-9));   // la fundamental pesa, pero puede ser débil
    return s; };
  for(let it=0;it<maxN;it++){
    let best=null,bs=0; const sc=new Map();
    for(const m of cands){ if(salida.includes(m)) continue; const s=score(m); sc.set(m,s); if(s>bs){bs=s;best=m;} }
    if(best===null) break;
    // si la octava de abajo explica casi igual de bien, es esa (las lengüetas duplican la octava de arriba)
    const baja=best-12; if(cands.has(baja)){ const sb=sc.has(baja)?sc.get(baja):score(baja); if(sb>=0.8*bs){ best=baja; bs=sb; } }
    { const fb=la*Math.pow(2,(best-69)/12), pk=Math.max(peak(fb),peak(2*fb),peak(3*fb)); if(pk<pisoAbs||(promMin>0&&pk<promMin*med)) break; }   // calib-4: ni muy bajito ni parejo como el ruido
    if(it===0){ if(bs<0.6*maxAll) break; primero=bs; } else if(bs<0.4*primero) break;
    salida.push(best);
    const f=la*Math.pow(2,(best-69)/12);
    for(let h=1;h<=8;h++){ if(f*h>4000) break; const [a,b]=win(f*h); for(let i=a;i<=b;i++) res[i]*=0.03; }
  }
  return salida.sort((a,b)=>a-b);
}

// Cuánto se aparta una nota del afinado exacto (en centésimas de semitono; +: más aguda). Mira el pico de la fundamental y de sus primeros armónicos cerca de donde
// tendrían que estar (±55 centésimas), lo afina con una parábola sobre el logaritmo de la magnitud y promedia pesando por la fuerza de cada pico. null si no hay pico claro.
export function micCents(mag,sr,N,midi,ref){
  const binHz=sr/N, f0=(ref>0?ref:440)*Math.pow(2,(midi-69)/12); let num=0, den=0;
  for(let h=1;h<=4;h++){
    const f=f0*h; if(f>4000) break;
    const k0=f/binHz, a=Math.max(2,Math.floor(k0*Math.pow(2,-60/1200))), b=Math.min(mag.length-2,Math.ceil(k0*Math.pow(2,60/1200)));
    let km=-1, mm=0; for(let i=a;i<=b;i++) if(mag[i]>mm){ mm=mag[i]; km=i; }
    if(km<2||mm<=1e-7) continue;
    const y0=Math.log(mag[km-1]+1e-12), y1=Math.log(mag[km]+1e-12), y2=Math.log(mag[km+1]+1e-12), d=y0-2*y1+y2;
    const delta=d<0?0.5*(y0-y2)/d:0, c=1200*Math.log2(((km+delta)*binHz)/f);
    if(Math.abs(c)>58) continue;
    num+=mm*c; den+=mm;
  }
  return den>0?num/den:null;
}

// ─── La escucha en su propio hilo (fase 7 de ARQUITECTURA.md, 17-nov-2026) ───────────────────────────────
// Hasta la fase 7 el espectro lo calculaba un AnalyserNode y la estimación corría en la pantalla, una vez por
// cuadro (requestAnimationFrame): si React estaba dibujando, la escucha esperaba. Ahora todo corre en un
// AudioWorklet, el hilo del audio. El espectro es EL MISMO que da el AnalyserNode (ventana de Blackman,
// |X|/N y el suavizado entre cuadros de la especificación de Web Audio), así que micEstimar recibe los mismos
// números y detecta igual. Las funciones de abajo no usan nada de afuera: se copian tal cual al worklet.

// FFT de base 2 en el lugar (re, im de largo N, potencia de 2).
export function fftEnLugar(re, im) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) {
    let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= N; len <<= 1) {
    const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang), mitad = len >> 1;
    for (let i = 0; i < N; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < mitad; k++) {
        const a = i + k, b = a + mitad;
        const tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
        const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
      }
    }
  }
}

// El espectro de un AnalyserNode: ventana de Blackman, |X[k]|/N y X̂ = τ·X̂anterior + (1−τ)·|X|/N.
// Devuelve las magnitudes lineales (lo que micEstimar recibía de 10^(dB/20)).
export function espectroComoAnalizador(x, anterior, tau) {
  const N = x.length, re = new Float32Array(N), im = new Float32Array(N), a0 = 0.42, a1 = 0.5, a2 = 0.08;
  for (let n = 0; n < N; n++) re[n] = x[n] * (a0 - a1 * Math.cos(2 * Math.PI * n / N) + a2 * Math.cos(4 * Math.PI * n / N));
  fftEnLugar(re, im);
  const mag = new Float32Array(N / 2);
  for (let k = 0; k < N / 2; k++) {
    const m = Math.hypot(re[k], im[k]) / N;
    mag[k] = anterior ? tau * anterior[k] + (1 - tau) * m : m;
  }
  return mag;
}

// El procesador del worklet: junta las últimas N muestras y, cada `cada` segundos, manda lo que estimó.
// Recibe por su puerto las notas candidatas y cuántas buscar ({cands:[…], maxN}).
function procesadorEscucha() {
  class EscuchaBandoMaps extends AudioWorkletProcessor {
    constructor() {
      super();
      this.N = 16384; this.buf = new Float32Array(this.N); this.pos = 0; this.lleno = 0;
      this.cada = Math.round(sampleRate * 0.07); this.desde = 0; this.anterior = null;
      this.cands = new Set(); this.maxN = 1; this.conCents = false; this.piso = 0; this.prom = 0; this.ref = 440; this.esperada = null; this.amplias = null;
      // escucha-2 (10-dic-2026): la escucha RÁPIDA. Con {rapido:true}, además del cuadro largo (16384 muestras, ~0,34 s: preciso pero lento), cada ~11 ms mira
      // sólo las últimas 4096 (~85 ms) sin suavizar y manda {r: notas}. Con las muestras reales del bandoneón (pruebas/escucha.mjs) reconoce una nota nueva en
      // ~60 ms en vez de ~370, sin confundir la mano derecha; la pantalla la usa sólo para ACEPTAR la nota que espera (los errores los sigue diciendo el cuadro largo).
      this.rapido = false; this.Nr = sampleRate > 60000 ? 8192 : 4096; this.cadaR = this.Nr / 8; this.desdeR = 0;
      this.port.onmessage = (e) => { const d = e.data || {}; if (Array.isArray(d.cands)) this.cands = new Set(d.cands); if (d.maxN) this.maxN = d.maxN; if (d.ref > 0) this.ref = d.ref; if (d.esperada !== undefined) this.esperada = d.esperada; if (d.amplias !== undefined) this.amplias = Array.isArray(d.amplias) ? new Set(d.amplias) : null; if (d.piso !== undefined) this.piso = d.piso; if (d.prom !== undefined) this.prom = d.prom; if (d.cents !== undefined) this.conCents = !!d.cents; if (d.rapido !== undefined) this.rapido = !!d.rapido; };
    }
    process(inputs) {
      const ch = inputs[0] && inputs[0][0];
      if (!ch) return true;
      for (let i = 0; i < ch.length; i++) { this.buf[this.pos] = ch[i]; this.pos = (this.pos + 1) % this.N; }
      this.lleno = Math.min(this.N, this.lleno + ch.length); this.desde += ch.length; this.desdeR += ch.length;
      if (this.rapido && this.lleno >= this.Nr && this.desdeR >= this.cadaR) {
        this.desdeR = 0;
        const xr = new Float32Array(this.Nr);
        for (let i = 0, j = (this.pos - this.Nr + this.N) % this.N; i < this.Nr; i++, j = (j + 1) % this.N) xr[i] = this.buf[j];
        this.port.postMessage({ r: micEstimar(espectroComoAnalizador(xr, null, 0), sampleRate, this.Nr, this.cands, this.maxN, this.piso, this.prom, this.ref) });
      }
      if (this.lleno >= this.N && this.desde >= this.cada) {
        this.desde = 0;
        const x = new Float32Array(this.N);
        x.set(this.buf.subarray(this.pos)); x.set(this.buf.subarray(0, this.pos), this.N - this.pos);
        this.anterior = espectroComoAnalizador(x, this.anterior, 0.3);
        let est = micEstimar(this.anterior, sampleRate, this.N, this.cands, this.maxN, this.piso, this.prom, this.ref);
        if (!est.length && this.esperada !== null) { const e = micEsperada(this.anterior, sampleRate, this.N, this.esperada, this.piso, this.prom, this.ref); if (e !== null) est = [e]; }   // calib-5: la nota esperada sin fundamental
        if (!est.length && this.amplias) est = micEstimar(this.anterior, sampleRate, this.N, this.amplias, 1, this.piso, this.prom, this.ref);   // calib-5: si suena algo sostenido y no es nada de lo esperado, se oye con todas las notas posibles
        if (this.conCents) {   // con {cents:true}: además de las notas, cuánto se aparta cada una del afinado (la calibración del bandoneón)
          const c = {}; for (const m of est) c[m] = micCents(this.anterior, sampleRate, this.N, m, this.ref);
          this.port.postMessage({ notas: est, cents: c, nivel: micNivel(this.anterior, sampleRate, this.N), pico: micPico(this.anterior, sampleRate, this.N) });
        } else this.port.postMessage(est);
      }
      return true;
    }
  }
  registerProcessor("escucha-bandomaps", EscuchaBandoMaps);
}

// El código del worklet, armado con las MISMAS funciones de este archivo (una sola copia de la lógica).
export function fuenteWorklet() {
  return [fftEnLugar, espectroComoAnalizador, micNivel, micPico, micEsperada, micEstimar, micCents].map(String).join("\n") + "\n(" + String(procesadorEscucha) + ")();\n";
}
